import { createGroq } from "@ai-sdk/groq";
import { generateText, NoObjectGeneratedError, Output } from "ai";
import type { z } from "zod";
import { pickRateLimitHeaders } from "../ai/usage";
import { dailyLimitNamed, retryAfterMs, serviceError, serviceMessage } from "../ai/serviceError";
import { V2_SETTINGS, type V2Model } from "./models";

// CR-44 part E: ONE call of the Day 0 test, as the app makes its calls: generateText with Output.object and a strict schema, no retry by the SDK
// (maxRetries 0). If the answer is not valid JSON for the schema, ONE repair try (the model is shown its own answer and asked again); both calls count in the
// tokens. A failed call throws an error with only a status and, for a 429 that names a wait, the wait in milliseconds. Never the service's own message.
// SCRIPTS ONLY: this is the one file of lib/v2 that talks to the AI service.

export type Generated = { output: unknown; usage: { inputTokens?: number; outputTokens?: number }; response?: { headers?: Record<string, string> }; finishReason?: string };
// CR-87: `step` is which AI step this is; the Anthropic adapter picks its effort by it (lib/v2/ai/steps.ts). The others do not read it.
export type Generate = (args: { model: V2Model; system: string; prompt: string; schema: z.ZodType; maxOutputTokens: number; step?: "cv" | "cvfacts" | "ad" | "match" | "skillMap" | "skillGroup" | "gapPlan" | "interviewPrep" }) => Promise<Generated>;
export type Answered<T> = { data: T; usage: { inputTokens: number; outputTokens: number }; limits: Record<string, string>; seconds: number; repaired: boolean };
export type FailureWords = { message?: string; provider?: string; providerMessage?: string }; // CR-59: filled only by the scripts (scripts/v2/failureWords.ts)
export type ModelCallError = Error & { status: number | undefined; retryAfterMs?: number; type?: string; code?: string; rejected?: number; limitNamed?: boolean; dailyLimit?: boolean; serviceMessage?: string; failureWords?: FailureWords };

// CR-74: the messages of the two errors this file throws, named once, so that the live check can tell them apart from a mistake of its own
export const SHAPE_MESSAGE = "The answer was not in the expected shape.";
export const SERVICE_MESSAGE = "The AI service call failed.";
export const CUT_MESSAGE = "The answer was cut off at the output limit."; // CR-92: only with failWhenCut

const realGenerate: Generate = async ({ model, system, prompt, schema, maxOutputTokens }) =>
  generateText({
    model: createGroq({ apiKey: process.env.GROQ_API_KEY })(model.id),
    instructions: system,
    output: Output.object({ schema }),
    temperature: V2_SETTINGS.temperature,
    seed: V2_SETTINGS.seed,
    maxRetries: V2_SETTINGS.maxRetries,
    maxOutputTokens,
    ...(model.providerOptions ? { providerOptions: model.providerOptions } : {}),
    prompt,
  });

const REPAIR = (previous: string) =>
  `\n\nYour previous answer was not valid for the required format. Here it is:\n<previous_answer>\n${previous.slice(0, 6000)}\n</previous_answer>\nAnswer again with only the corrected answer in the required format.`;

export function toCallError(raw: unknown): ModelCallError {
  const found = serviceError(raw);
  const wait = retryAfterMs(raw);
  // CR-45b: also the service's error type and code (short plain identifiers), the length of a rejected output, and whether its message named the output limit. Never its words.
  const info = found?.info;
  return Object.assign(new Error(SERVICE_MESSAGE), {
    status: info?.status,
    ...(wait !== null ? { retryAfterMs: wait } : {}),
    ...(info?.type ? { type: info.type } : {}),
    ...(info?.code ? { code: info.code } : {}),
    ...(info?.rejected !== undefined ? { rejected: info.rejected } : {}),
    ...(found?.limitNamed ? { limitNamed: true } : {}),
    ...(dailyLimitNamed(raw) ? { dailyLimit: true } : {}),
  });
}

export async function callModel<T>(opts: { model: V2Model; system: string; prompt: string; schema: z.ZodType<T>; maxOutputTokens: number; generate?: Generate; now?: () => number; failWhenCut?: boolean }): Promise<Answered<T>> {
  const generate = opts.generate ?? realGenerate;
  const now = opts.now ?? Date.now;
  const started = now();
  let inputTokens = 0;
  let outputTokens = 0;
  let repaired = false;
  let prompt = opts.prompt;
  // CR-92: an answer stopped at the output limit is not used, even when it reads as whole, and is not asked for again: the same limit would be paid twice
  const cutOff = () => Object.assign(new Error(CUT_MESSAGE), { status: undefined, usage: { inputTokens, outputTokens } });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await generate({ model: opts.model, system: opts.system, prompt, schema: opts.schema, maxOutputTokens: opts.maxOutputTokens });
      inputTokens += r.usage.inputTokens ?? 0;
      outputTokens += r.usage.outputTokens ?? 0;
      if (opts.failWhenCut && r.finishReason === "length") throw cutOff(); // asked before r.output, which throws when there is no text
      return { data: r.output as T, usage: { inputTokens, outputTokens }, limits: pickRateLimitHeaders(r.response?.headers), seconds: Math.round((now() - started) / 100) / 10, repaired };
    } catch (error) {
      if ((error as { message?: unknown } | null)?.message === CUT_MESSAGE) throw error;
      if (NoObjectGeneratedError.isInstance(error)) {
        inputTokens += error.usage?.inputTokens ?? 0;
        outputTokens += error.usage?.outputTokens ?? 0;
        if (opts.failWhenCut && error.finishReason === "length") throw cutOff();
        if (attempt === 0) {
          repaired = true;
          prompt = opts.prompt + REPAIR(error.text ?? "");
          continue;
        }
        throw Object.assign(new Error(SHAPE_MESSAGE), { status: undefined, usage: { inputTokens, outputTokens } });
      }
      // CR-46: a 429's own words (organisation id removed) go with the error, so the failed record can show what the service said about the limit
      const failed = toCallError(error);
      const said = serviceMessage(error);
      // CR-59: words that the SCRIPTS' generate put on the error are passed on, for their local failed record. The app's generate never sets them.
      const words = (error as { failureWords?: FailureWords } | null | undefined)?.failureWords;
      throw Object.assign(failed, said ? { serviceMessage: said } : {}, words ? { failureWords: words } : {});
    }
  }
  throw new Error("unreachable");
}
