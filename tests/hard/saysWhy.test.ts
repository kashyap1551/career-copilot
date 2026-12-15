import { NoObjectGeneratedError } from "ai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Generate } from "@/lib/v2/callModel";
import { handleInterview } from "@/lib/v2/interview/handler";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { handleGap, type MarketDeps } from "@/lib/v2/market/handler";
import { apiError } from "../v2live/standIns";

// CR-105 W1 (b): every refusal and every cut-off of advice and of interview prep says WHY, in a sentence of its own. Each case makes a door refuse or fail in one way and checks that the answer holds a sentence naming that cause.
// The causes and the words to look for were written by hand from the round's list (limit, too long, cut off, busy, credits, not reached, not set up, not in the expected shape, paused). No network; invented words only.

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const KEY = { V2_ENABLED: "true", GAPS_ENABLED: "true", INTERVIEW_ENABLED: "true", OPENROUTER_API_KEY: "invented" };
const LINES = ["Reporting Analyst, Imaginary Logistics Ltd", "Built monthly dashboards in Tableau"];
const GAP = { lines: LINES, targets: [{ id: "R2", status: "missing", quote: "You have built reports in Power BI", summary: "Power BI reports" }] };
const PREP = { title: "Reporting Analyst", lines: LINES, targets: [{ id: "R2", group: "must", status: "missing", quote: "You have built reports in Power BI", summary: "Power BI reports" }] };
const VALID_GAP = { items: [{ requirement: "R2", heading: "Power BI reports", closest: null, project: null, notYet: "built a report in Power BI", plan: "learn Power BI" }] };
const VALID_PREP = { items: Array.from({ length: 8 }, (_, i) => ({ slot: `Q${i + 1}`, question: "Tell me about it.", outline: [] })) };
const cut = () => new NoObjectGeneratedError({ message: "cut", text: '{"items": [', response: { id: "r", timestamp: new Date(), modelId: "m" }, usage: undefined as never, finishReason: "length" });

const deps = (env: Record<string, string>, generate: Generate, cap = new DailyCap()): MarketDeps => ({ env, generate, cap, access: () => null, log: () => undefined, clock: () => 0 });
const ok = (output: unknown): Generate => async () => ({ output, usage: { inputTokens: 100, outputTokens: 50 }, finishReason: "stop" });
const throws = (e: unknown): Generate => async () => {
  throw e;
};
const post = (body: unknown) => new Request("http://local/api", { method: "POST", body: JSON.stringify(body) });

// a sentence that says a cause: not empty, not a bare word, not "something went wrong"
const says = (message: unknown, cause: RegExp) => {
  expect(typeof message).toBe("string");
  const m = message as string;
  expect(m.trim().length).toBeGreaterThan(20);
  expect(m).not.toMatch(/something went wrong|^error$/i);
  expect(m).toMatch(cause);
};

type Door = "advice" | "interview";
const run = (door: Door, d: MarketDeps, body?: unknown) => (door === "advice" ? handleGap(post(body ?? GAP), d) : handleInterview(post(body ?? PREP), d));
const valid = (door: Door) => (door === "advice" ? VALID_GAP : VALID_PREP);

describe.each<Door>(["advice", "interview"])("CR-105 W1: the %s door says why", (door) => {
  it("W1-a: the service is busy (429)", async () => {
    const res = await run(door, deps(KEY, throws(apiError(429))));
    says((await res.json()).error, /busy/i);
  });
  it("W1-b: the credits are used up (402 and 403)", async () => {
    for (const status of [402, 403]) says((await (await run(door, deps(KEY, throws(apiError(status))))).json()).error, /credits/i);
  });
  it("W1-c: another service status names the status", async () => {
    says((await (await run(door, deps(KEY, throws(apiError(500))))).json()).error, /status 500/);
  });
  it("W1-d: the service could not be reached", async () => {
    says((await (await run(door, deps(KEY, throws(new TypeError("fetch failed"))))).json()).error, /could not be reached/i);
  });
  it("W1-e: an answer not in the expected shape says so", async () => {
    says((await (await run(door, deps(KEY, ok({ nonsense: true })))).json()).error, /expected shape/i);
  });
  it("W1-f: no key is set up", async () => {
    const { OPENROUTER_API_KEY: _drop, ...noKey } = KEY;
    void _drop;
    says((await (await run(door, deps(noKey, ok(valid(door))))).json()).error, /not set up/i);
  });
  it("W1-g: the site is paused", async () => {
    vi.stubEnv("AI_ENABLED", "false");
    says((await (await run(door, deps(KEY, ok(valid(door))))).json()).error, /paused/i);
  });
  it("W1-h: the daily limit says so, and names the door", async () => {
    const d = deps({ ...KEY, MARKET_DAILY_CAP: "1", INTERVIEW_DAILY_CAP: "1" }, ok(valid(door)));
    expect((await run(door, d)).status).toBe(200);
    const second = await run(door, d);
    expect(second.status).toBe(429);
    says((await second.json()).error, door === "advice" ? /daily limit of advice/i : /daily limit of interview prep/i);
  });
  it("W1-i: a request the server cannot read says so, before anything is spent", async () => {
    const asked: unknown[] = [];
    const d = deps(KEY, async (a) => (asked.push(a), { output: valid(door), usage: {} }));
    const res = await run(door, d, { lines: LINES, targets: [] });
    expect(res.status).toBe(400);
    says((await res.json()).error, /could not read that request/i);
    expect(asked).toEqual([]);
  });
  it("W1-j: a CV over the limit says it is too long, with both numbers", async () => {
    const res = await run(door, deps(KEY, ok(valid(door))), { ...(door === "advice" ? GAP : PREP), lines: ["x".repeat(8_001)] });
    expect(res.status).toBe(413);
    says((await res.json()).error, /Too long: 8,001 of 8,000 characters/);
  });
});

describe("CR-105 W1: the causes only one door has", () => {
  it("W1-k: interview prep with too many requirement words says so", async () => {
    const targets = Array.from({ length: 8 }, (_, i) => ({ id: `R${i + 1}`, group: "must", status: "met", quote: "x".repeat(1000), summary: "y".repeat(1000) }));
    const res = await handleInterview(post({ ...PREP, targets }), deps(KEY, ok(VALID_PREP)));
    expect(res.status).toBe(413);
    says((await res.json()).error, /too many requirements/i);
  });
  it("W1-l: interview prep that would cost too much is not sent and says it is too long", async () => {
    const asked: unknown[] = [];
    const res = await handleInterview(post(PREP), deps({ ...KEY, INTERVIEW_MAX_USD: "0.001" }, async (a) => (asked.push(a), { output: VALID_PREP, usage: {} })));
    expect(res.status).toBe(413);
    says((await res.json()).error, /too long for interview prep, so nothing was sent/i);
    expect(asked).toEqual([]);
  });
  it("W1-m: an interview answer cut off at its limit says that it was cut off", async () => {
    const res = await handleInterview(post(PREP), deps(KEY, async () => ({ output: VALID_PREP, usage: { inputTokens: 1, outputTokens: 1 }, finishReason: "length" })));
    expect(res.status).toBe(502);
    says((await res.json()).error, /cut off/i);
    const thrown = await handleInterview(post(PREP), deps(KEY, throws(cut())));
    says((await thrown.json()).error, /cut off/i);
  });
  it("W1-n: FINDING: advice has no cut-off sentence of its own; an advice answer cut off at its limit is shown as 'not in the expected shape' (a cause, but not the true one)", async () => {
    const res = await handleGap(post(GAP), deps(KEY, throws(cut())));
    expect(res.status).toBe(502);
    const message = (await res.json()).error as string;
    says(message, /expected shape/i);
    expect(message).not.toMatch(/cut off/i); // written down so that a change shows: the day advice gets its own sentence, this test is changed WITH the owner's approval of the words
  });
});
