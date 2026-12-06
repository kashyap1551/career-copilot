import { APICallError } from "ai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { retryAfterMs } from "@/lib/ai/serviceError";
import { writePackForEval } from "@/lib/ai/writePack";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";
import { demoPackMain, type DemoPackDeps } from "@/scripts/demoPackMain";
import { evalPackMain, type EvalPackDeps } from "@/scripts/evalPackMain";
import type { PackWriterOutcome } from "@/scripts/packScripts";
import { PACK_REQUEST_HASH } from "@/lib/ai/packRequestHash";
import { REQUEST } from "./support/packWorld";

// CR-39 (docs/rounds/CR-39.md part B): the pack eval's pacing, on a fake clock. No AI call: the writer is a stand-in and fetch is a fake. Every call takes
// 4,000 ms on the fake clock; the numbers below are worked out by hand.

const CALL_MS = 4_000;

const full = (request: PackRequest, limits?: Record<string, string>): PackWriterOutcome => {
  const line = request.lines[0];
  const pack: PackAnswer = {
    questions: Array.from({ length: 8 }, () => ({ question: "How would you begin?", requirement: null, points: [{ text: "Say what the line says.", line: line.n, quote: line.text }] })),
    gaps: [],
    ask: ["What comes first?"],
    whyMe: Array.from({ length: 3 }, () => ({ text: "It is on your CV.", line: line.n, quote: line.text })),
  };
  return { pack, answer: pack, dropped: [], usage: { inputTokens: 1000, outputTokens: 2000 }, finish: "stop", ...(limits ? { limits } : {}) };
};

type Step = { limits?: Record<string, string>; error?: Record<string, unknown> };

// The stand-in writer follows a script by call number (1 is the first); a call without a step answers with no rate-limit headers.
function world(steps: Record<number, Step> = {}) {
  let clock = 0;
  const sleeps: number[] = [];
  const calls: { start: number; title: string; tokens: number }[] = [];
  const out: string[] = [];
  const saved: string[] = [];
  const write = vi.fn(async (request: PackRequest) => {
    const step = steps[calls.length + 1] ?? {};
    calls.push({ start: clock, title: request.title, tokens: step.error ? 0 : 3_000 });
    clock += CALL_MS;
    if (step.error) throw Object.assign(new Error("SECRET-WORD"), step.error);
    return full(request, step.limits);
  });
  const env: Record<string, string | undefined> = { AI_ENABLED: "true", PACK_EVAL_GO: "yes", DEMO_PACK_GO: "yes", EXPECT_REQUEST_HASH: "0123456789", EXPECT_INSTRUCTIONS_LEN: "100" };
  const base = {
    env,
    loadEnv: () => {
      env.GROQ_API_KEY = "fake-key";
      env.GROQ_MODEL = "openai/gpt-oss-120b";
    },
    write,
    sleep: async (ms: number) => {
      sleeps.push(ms);
      clock += ms;
    },
    now: () => clock,
    save: (name: string, text: string) => (saved.push(text), `eval-runs/${name}`),
    estimate: () => 2_000,
    out: (t: string) => void out.push(t),
    err: (t: string) => void out.push(t),
  };
  const evalDeps: EvalPackDeps = { ...base, args: [], fingerprint: async () => ({ hash10: "0123456789", instructionsLength: 100, line: "FINGERPRINT: test\n" }) };
  let file: string | null = '{ "ads": [] }';
  const demoDeps: DemoPackDeps = { ...base, args: [], requestHash: async () => PACK_REQUEST_HASH, readFile: () => file, writeFile: (t) => void (file = t) };
  return { evalDeps, demoDeps, write, sleeps, calls, out: () => out.join(""), report: () => saved[0] };
}

const busy = (retry?: number) => ({ error: { status: 429, ...(retry === undefined ? {} : { retryAfterMs: retry }) } });
const times = (n: number, ms: number) => Array<number>(n).fill(ms);

describe("CR-39 eval:pack pacing", () => {
  it("PP1: without rate-limit headers: 65 s from start to start, so no 60 seconds hold more than 7,000 tokens; the total waiting is printed and saved", async () => {
    const w = world();
    expect(await evalPackMain(w.evalDeps)).toBe(0);
    expect(w.sleeps).toEqual(times(7, 61_000));
    const worst = Math.max(...w.calls.map((a) => w.calls.filter((b) => b.start <= a.start && b.start > a.start - 60_000).reduce((n, b) => n + b.tokens, 0)));
    expect(worst).toBe(3_000);
    expect(w.out()).toContain("Total waiting time: 427 s");
    expect(w.report()).toContain("Total waiting time: 427 s");
  });

  it("PP2: headers that say the minute is not refilled in time make the next call wait longer", async () => {
    // needed: 2,000 estimated + 3,500 at most out = 5,500; left 100, so 5,400 missing at 3,000 a minute (50 a second) = 108 s, plus 0.5 s
    const w = world({ 1: { limits: { "x-ratelimit-remaining-tokens": "100", "x-ratelimit-limit-tokens": "3000" } } });
    await evalPackMain(w.evalDeps);
    expect(w.sleeps).toEqual([108_500, ...times(6, 61_000)]);
    expect(w.out()).toContain("Total waiting time: 475 s");
  });

  it("PP3: headers that ask for less than the 65 s gap never shorten it", async () => {
    const w = world({ 1: { limits: { "x-ratelimit-remaining-tokens": "4000", "x-ratelimit-limit-tokens": "8000" } }, 2: { limits: { "x-ratelimit-remaining-tokens": "7000", "x-ratelimit-limit-tokens": "8000" } } });
    await evalPackMain(w.evalDeps);
    expect(w.sleeps).toEqual(times(7, 61_000));
  });

  it("PP4: a 429 that says when: that wait, one more try of the same case, and the run goes on; the call still counts as busy in line 4", async () => {
    const w = world({ 2: busy(12_000) });
    expect(await evalPackMain(w.evalDeps)).toBe(0);
    expect(w.write).toHaveBeenCalledTimes(9);
    expect(w.calls[2].title).toBe(w.calls[1].title);
    expect(new Set(w.calls.map((c) => c.title)).size).toBe(8);
    expect(w.sleeps).toEqual([61_000, 12_000, ...times(6, 61_000)]);
    expect(w.out()).toContain("en-support: busy (429). Waiting 12 s, as the service asks, then one more try.");
    expect(w.out()).toContain("| busy once (429), tried again");
    expect(w.out()).toContain("busy 1 -> NOT MET");
    expect(w.out()).toContain("8 of 8 (bar 6) -> MET");
    expect(w.out()).toContain("Total waiting time: 439 s");
  });

  it("PP5: a second 429 is not retried: the call counts as failed", async () => {
    const w = world({ 1: busy(12_000), 2: busy(12_000) });
    expect(await evalPackMain(w.evalDeps)).toBe(0);
    expect(w.write).toHaveBeenCalledTimes(9);
    expect(w.sleeps).toEqual([12_000, ...times(7, 61_000)]);
    expect(w.out()).toContain("en-stock | en | plain | FAILED: busy (429)");
    expect(w.out()).toContain("busy 1 -> NOT MET");
    expect(w.out()).toContain("7 of 8 (bar 6) -> MET");
    expect(w.out()).not.toContain("SECRET-WORD");
  });

  it("PP6: only a 429 is tried again: another status is not, even with a time in it", async () => {
    const w = world({ 1: { error: { status: 502, retryAfterMs: 12_000 } } });
    await evalPackMain(w.evalDeps);
    expect(w.write).toHaveBeenCalledTimes(8);
    expect(w.sleeps).toEqual(times(7, 61_000));
  });

  it("PP7: demo:pack is as it was: no retry", async () => {
    const w = world({ 1: busy(12_000) });
    expect(await demoPackMain(w.demoDeps)).toBe(1);
    expect(w.write).toHaveBeenCalledTimes(3);
    expect(w.sleeps).toEqual(times(2, 61_000));
  });
});

describe("CR-39 retry-after is read from the service's answer", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const apiError = (headers?: Record<string, string>) => new APICallError({ message: "x", url: "https://example.invalid", requestBodyValues: {}, statusCode: 429, responseHeaders: headers });

  it("PP8: whole or decimal seconds become milliseconds; anything else is not a time", () => {
    expect(retryAfterMs(apiError({ "retry-after": "12" }))).toBe(12_000);
    expect(retryAfterMs(apiError({ "retry-after": "2.5" }))).toBe(2_500);
    const none: (Record<string, string> | undefined)[] = [undefined, {}, { "retry-after": "" }, { "retry-after": "soon" }, { "retry-after": "-3" }];
    for (const headers of none) expect(retryAfterMs(apiError(headers))).toBeNull();
    expect(retryAfterMs(new Error("retry-after: 12"))).toBeNull();
  });

  it("PP9: the eval's writer hands the time on, and the service was asked once", async () => {
    vi.stubEnv("GROQ_MODEL", "openai/gpt-oss-120b");
    vi.stubEnv("GROQ_API_KEY", "fake-key-for-a-test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const answer = vi.fn(async () => new Response(JSON.stringify({ error: { message: "slow down", type: "tokens", code: "rate_limit_exceeded" } }), { status: 429, headers: { "content-type": "application/json", "retry-after": "12" } }));
    vi.stubGlobal("fetch", answer);
    await expect(writePackForEval(REQUEST)).rejects.toMatchObject({ status: 429, retryAfterMs: 12_000 });
    expect(answer).toHaveBeenCalledTimes(1);
  });
});
