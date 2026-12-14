import { describe, expect, it } from "vitest";
import { makeAnthropicGenerate, atMost } from "@/lib/v2/ai/anthropicModel";
import { costMicro, PRICES_PER_M, SONNET, STEP_CONFIG } from "@/lib/v2/ai/steps";
import type { Generate } from "@/lib/v2/callModel";
import { INTERVIEW_DAILY_CAP_DEFAULT, INTERVIEW_MAX_USD_DEFAULT, interviewMaxUsd } from "@/lib/v2/interview/config";
import { mostCallMicro } from "@/lib/v2/interview/cost";
import { handleInterview } from "@/lib/v2/interview/handler";
import { INTERVIEW_INSTRUCTIONS } from "@/lib/v2/interview/plan";
import { INTERVIEW_CUT_OFF, INTERVIEW_TOO_COSTLY } from "@/lib/v2/interview/wording";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { makeLiveGenerate } from "@/lib/v2/live/openrouterModel";
import type { MarketDeps } from "@/lib/v2/market/handler";

// CR-92: room for longer answers. No network: the AI is a stand-in. Invented words only.
// By hand: 6,000 output tokens at $10 a million is $0.060; 2,000 input tokens at $2 a million is $0.004; together 64,000 millionths of a dollar.

const MODEL = "anthropic/claude-sonnet-5.5";
const ON = { V2_ENABLED: "true", MARKET_ENABLED: "true", INTERVIEW_ENABLED: "true", OPENROUTER_API_KEY: "invented" };
const BODY = {
  title: "Reporting Analyst",
  lines: ["INVENTEDLINE wrote SQL queries"],
  targets: [{ id: "R1", group: "must", status: "met", quote: "Good SQL INVENTEDAD", summary: "SQL" }],
};
const ANSWER = { items: [{ slot: "Q1", question: "How do you check an SQL query?", outline: [{ line: "L1", quote: "SQL queries", say: "Describe the SQL queries" }] }] };

function world(env: Record<string, string> = ON, generate?: Generate, cap = new DailyCap()) {
  const asked: Parameters<Generate>[0][] = [];
  const logs: string[] = [];
  const answers: Generate = generate ?? (async () => ({ output: ANSWER, usage: { inputTokens: 1000, outputTokens: 500 } }));
  const deps: MarketDeps = {
    env,
    generate: async (args) => {
      asked.push(args);
      return answers(args);
    },
    cap,
    access: () => null,
    log: (l) => logs.push(l),
    clock: () => 0,
  };
  return { deps, asked, logs };
}
const post = (body: unknown) => new Request("http://test.example/api/v2/interview", { method: "POST", body: JSON.stringify(body) });

// the largest request the server takes: 8,000 characters of CV in 400 short lines, 12,000 characters of requirements over 6 of them (asked about 8 times), a title of 300
const LARGEST = {
  title: "t".repeat(300),
  lines: Array.from({ length: 400 }, () => "x".repeat(20)),
  targets: Array.from({ length: 6 }, (_, i) => ({ id: `R${i + 1}`, group: "must", status: "met", quote: "q".repeat(1000), summary: "s".repeat(1000) })),
};

describe("CR-92: the output limit and what a call can cost", () => {
  it("M1: interview prep asks with 6,000 output tokens; the daily cap is still 40", async () => {
    expect(STEP_CONFIG.interviewPrep.maxTokens).toBe(6000);
    expect(INTERVIEW_DAILY_CAP_DEFAULT).toBe(40);
    const w = world();
    expect((await handleInterview(post(BODY), w.deps)).status).toBe(200);
    expect(w.asked.map((a) => a.maxOutputTokens)).toEqual([6000]);
  });
  it("M2: the price table is per token, so it does not move, and a full answer is counted with it", () => {
    expect(PRICES_PER_M[MODEL]).toEqual({ inPerM: 2, outPerM: 10 });
    expect(PRICES_PER_M[SONNET]).toEqual({ inPerM: 2, outPerM: 10 });
    expect(costMicro(MODEL, 2000, 6000)).toBe(64_000);
  });
  it("M3: one call may cost at most $0.10 unless INTERVIEW_MAX_USD says another amount", () => {
    expect(INTERVIEW_MAX_USD_DEFAULT).toBe(0.1);
    expect([interviewMaxUsd({}), interviewMaxUsd({ INTERVIEW_MAX_USD: "0.25" }), interviewMaxUsd({ INTERVIEW_MAX_USD: "2" })]).toEqual([0.1, 0.25, 2]);
    expect([interviewMaxUsd({ INTERVIEW_MAX_USD: "lots" }), interviewMaxUsd({ INTERVIEW_MAX_USD: "-1" }), interviewMaxUsd({ INTERVIEW_MAX_USD: "" })]).toEqual([0.1, 0.1, 0.1]);
  });
  it("M4: the most a call can cost is the input estimate (3 characters a token, 300, and 1,500 for the answer's shape) and the whole output limit", () => {
    // 3,000 characters: 1,000 + 300 + 1,500 = 2,800 tokens, $0.0056; with 6,000 out, 65,600 millionths
    expect(mostCallMicro(MODEL, "a".repeat(1000), "b".repeat(2000), 6000)).toBe(65_600);
    expect(mostCallMicro("some/other-model", "a", "b", 6000)).toBeNull();
  });
  it("M5: the largest request the server takes is still asked, and stays under the $0.10", async () => {
    const w = world();
    expect((await handleInterview(post(LARGEST), w.deps)).status).toBe(200);
    expect(w.asked).toHaveLength(1);
    const most = mostCallMicro(MODEL, INTERVIEW_INSTRUCTIONS, w.asked[0].prompt, 6000)!;
    expect(most).toBeGreaterThan(70_000);
    expect(most).toBeLessThanOrEqual(100_000);
  });
  it("M6: a request over the cost cap is turned away with its own sentence before anything is spent, and takes no place in the day's count", async () => {
    const cap = new DailyCap();
    const tight = world({ ...ON, INTERVIEW_DAILY_CAP: "1", INTERVIEW_MAX_USD: "0.06" }, undefined, cap);
    const refused = await handleInterview(post(BODY), tight.deps);
    expect(refused.status).toBe(413);
    expect(await refused.json()).toEqual({ error: INTERVIEW_TOO_COSTLY });
    expect(tight.asked).toEqual([]);
    const open = world({ ...ON, INTERVIEW_DAILY_CAP: "1" }, undefined, cap);
    expect((await handleInterview(post(BODY), open.deps)).status).toBe(200);
  });
});

// the two services, each cut off at the limit
const whole = JSON.stringify(ANSWER);
const half = whole.slice(0, 90); // ends inside the question
const throughOpenRouter = (content: string) => {
  let requests = 0;
  const stand = (async () => {
    requests += 1;
    return new Response(JSON.stringify({ id: "gen-1", model: MODEL, choices: [{ index: 0, finish_reason: "length", message: { role: "assistant", content } }], usage: { prompt_tokens: 2000, completion_tokens: 6000, total_tokens: 8000 } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
  return { env: ON, generate: makeLiveGenerate({ env: ON, settings: { fetch: stand } }), requests: () => requests };
};
const throughAnthropic = (content: string) => {
  let requests = 0;
  const env = { ...ON, AI_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "invented" };
  const client = {
    messages: {
      create: async () => {
        requests += 1;
        return { content: [{ type: "text", text: content }], stop_reason: "max_tokens", usage: { input_tokens: 2000, output_tokens: 6000 } };
      },
    },
  };
  return { env, generate: makeAnthropicGenerate({ env, client, cap: new DailyCap(), run: atMost(2) }), requests: () => requests };
};

describe("CR-92: an answer cut off at the limit", () => {
  it.each([
    ["OpenRouter, half an answer", throughOpenRouter, half],
    ["OpenRouter, no text at all", throughOpenRouter, ""],
    ["OpenRouter, an answer that still reads as whole", throughOpenRouter, whole],
    ["Anthropic, half an answer", throughAnthropic, half],
    ["Anthropic, no text at all", throughAnthropic, ""],
    ["Anthropic, an answer that still reads as whole", throughAnthropic, whole],
  ])("M7: %s: one request, the visitor's sentence, a log line, and no question", async (_, service, content) => {
    const s = service(content);
    const w = world(s.env, s.generate);
    const res = await handleInterview(post(BODY), w.deps);
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: INTERVIEW_CUT_OFF });
    expect(s.requests()).toBe(1); // asking again with the same limit would pay twice
    expect(w.logs).toHaveLength(2);
    expect(JSON.parse(w.logs[0])).toMatchObject({ event: "ai-call", step: "interviewPrep", ok: false, inputTokens: 2000, outputTokens: 6000, costUsd: 0.064 });
    expect(w.logs[1]).toBe("interview: the answer was cut off at the output limit");
    expect(w.logs.join(" ")).not.toContain("INVENTED");
  });
});
