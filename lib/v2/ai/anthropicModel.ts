import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { APICallError, NoObjectGeneratedError } from "ai";
import type { Generate } from "../callModel";
import type { Env } from "../live/config";
import { DailyCap } from "../live/dailyCap";
import { HAIKU, STEP_CONFIG, type AiStep } from "./steps";

// CR-87: the ONE file of app/ and lib/ that imports Anthropic's SDK (tests/market/provider.test.ts). The request is made by the SDK, never by a hand-written network call. SERVER ONLY: it reads
// ANTHROPIC_API_KEY, and is used only when AI_PROVIDER is "anthropic".
//
// Cost safety, all enforced here:
//  - no key: nothing is sent (no other credential is looked for);
//  - max_tokens on every call;
//  - a prompt of 95,000 bytes or more is refused before it is sent: a token is at least one byte, so what is sent is under 100,000 tokens;
//  - at most 2 calls at once in one running copy of the server;
//  - a 429 or a 529 is asked again after a wait, at most 2 more times; nothing else is asked again here (the SDK's own retries are off);
//  - a daily cap of calls (AI_DAILY_CALL_CAP, default 200), counted in memory like lib/v2/live/dailyCap.ts: each running copy has its own count, so it is a brake; the spend limit set on the key is the hard stop.
// The answer's shape is asked for with structured outputs and checked again by us; a wrong or cut-off answer is thrown as the same error the other service throws, so lib/v2/callModel.ts asks once more.
// No prompt caching: one visitor's calls are minutes apart and each has its own answer shape, so a cache would mostly cost its 25% write price and never be read.

export const MAX_PROMPT_BYTES = 95_000;
export const MAX_AT_ONCE = 2;
export const DAILY_CALLS_DEFAULT = 200;
const RETRY_ON = [429, 529];
const BACKOFF_MS = [1_000, 4_000]; // one wait for each time a call is asked again
export const MAX_RETRIES = BACKOFF_MS.length;
const LONGEST_WAIT_MS = 20_000; // a longer wait than this would run out the request's time: the call fails instead

type Message = {
  content: readonly { type: string; text?: string }[];
  stop_reason: string | null;
  usage: { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null };
};
export type AnthropicLike = { messages: { create: (body: Anthropic.MessageCreateParamsNonStreaming) => PromiseLike<unknown> } };

export function dailyCallCap(env: Env): number {
  const raw = env.AI_DAILY_CALL_CAP?.trim();
  return raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : DAILY_CALLS_DEFAULT;
}

// lets at most `most` jobs run at once; the others wait their turn, first come first served
export function atMost(most: number) {
  let running = 0;
  const waiting: (() => void)[] = [];
  return async function run<T>(job: () => Promise<T>): Promise<T> {
    if (running >= most) await new Promise<void>((go) => waiting.push(go));
    else running += 1;
    try {
      return await job();
    } finally {
      const next = waiting.shift();
      if (next) next(); // the place is handed on, so `running` stays
      else running -= 1;
    }
  };
}

const gate = atMost(MAX_AT_ONCE);
const calls = new DailyCap();

// an error with the status only, never the service's words (they could echo the text)
const refused = (status: number) => new APICallError({ message: "The AI service answered with an error.", url: "anthropic", requestBodyValues: {}, statusCode: status });

function statusOf(error: unknown): number | null {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" ? status : null;
}

function waitFor(error: unknown, attempt: number): number {
  const headers = (error as { headers?: { get?: (name: string) => string | null } } | null)?.headers;
  const seconds = Number(headers?.get?.("retry-after"));
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : BACKOFF_MS[attempt];
}

export type AnthropicDeps = { env?: Env; client?: AnthropicLike; sleep?: (ms: number) => Promise<void>; cap?: DailyCap; run?: ReturnType<typeof atMost> };

// The request body of one call, also used for a Message Batch (scripts/market/).
export function requestBody(args: { step: AiStep; model: string; system: string; prompt: string; schema: Parameters<Generate>[0]["schema"]; maxOutputTokens: number }): Anthropic.MessageCreateParamsNonStreaming {
  const format = zodOutputFormat(args.schema as never);
  const bytes = Buffer.byteLength(args.system + args.prompt + JSON.stringify(format.schema), "utf8");
  if (bytes >= MAX_PROMPT_BYTES) throw refused(413);
  return {
    model: args.model,
    max_tokens: args.maxOutputTokens,
    system: args.system,
    messages: [{ role: "user", content: args.prompt }],
    thinking: args.model === HAIKU ? { type: "disabled" } : { type: "between_tools" },
    output_config: { effort: STEP_CONFIG[args.step].anthropic.effort, format: { type: "json_schema", schema: format.schema } },
  };
}

export function makeAnthropicGenerate(deps: AnthropicDeps = {}): Generate {
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const cap = deps.cap ?? calls;
  const run = deps.run ?? gate;
  return async ({ model, system, prompt, schema, maxOutputTokens, step }) => {
    const env = deps.env ?? process.env;
    const apiKey = env.ANTHROPIC_API_KEY?.trim();
    if (!apiKey) throw refused(401); // the routes refuse earlier with their own words; this is the second lock
    if (!step) throw new Error("A call to Anthropic needs its step.");
    const body = requestBody({ step, model: model.id, system, prompt, schema, maxOutputTokens });
    const client: AnthropicLike = deps.client ?? new Anthropic({ apiKey, authToken: null, maxRetries: 0, timeout: 120_000 });

    const message = await run(async () => {
      for (let attempt = 0; ; attempt++) {
        if (!cap.take(dailyCallCap(env)).ok) throw refused(429);
        try {
          return (await client.messages.create(body)) as Message;
        } catch (error) {
          const status = statusOf(error);
          if (status !== null && RETRY_ON.includes(status) && attempt < MAX_RETRIES) {
            const wait = waitFor(error, attempt);
            if (wait <= LONGEST_WAIT_MS) {
              await sleep(wait);
              continue;
            }
          }
          if (status !== null) throw refused(status);
          throw new Error("The AI service could not be reached.");
        }
      }
    });

    return readMessage(message, schema);
  };
}

// a message as lib/v2/callModel.ts wants it; also used for a result of a Message Batch
export function readMessage(raw: unknown, schema: Parameters<Generate>[0]["schema"]): { output: unknown; usage: { inputTokens: number; outputTokens: number }; finishReason: string } {
  const message = raw as Message;
  const usage = {
    inputTokens: message.usage.input_tokens + (message.usage.cache_creation_input_tokens ?? 0) + (message.usage.cache_read_input_tokens ?? 0),
    outputTokens: message.usage.output_tokens,
  };
  if (message.stop_reason === "refusal") throw refused(422);
  const text = message.content.map((b) => (b.type === "text" ? (b.text ?? "") : "")).join("");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = undefined;
  }
  const checked = schema.safeParse(parsed);
  if (message.stop_reason === "max_tokens" || !checked.success) {
    throw new NoObjectGeneratedError({
      message: "The answer was not in the expected shape.",
      text,
      response: { id: "anthropic", timestamp: new Date(0), modelId: "anthropic" },
      usage: usage as never,
      finishReason: message.stop_reason === "max_tokens" ? "length" : "stop",
    });
  }
  return { output: checked.data, usage, finishReason: "stop" };
}
