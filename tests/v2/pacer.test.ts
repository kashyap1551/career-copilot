import { APICallError } from "ai";
import { describe, expect, it } from "vitest";
import { dailyLimitNamed } from "@/lib/ai/serviceError";
import { toCallError } from "@/lib/v2/callModel";
import { DailyLimitStop, Pacer, pacedCall, MAX_WAIT_MS } from "@/lib/v2/pacer";

// CR-45c part D.2: the pacing of the two live scripts (Day 0B and CV-2), with a stand-in clock and stand-in headers: no AI call, no network, no real waiting.
//
// The rule: before each call, wait until this model's tokens of the last 60 seconds plus this call's worst case are at most 90% of its per-minute limit. The limit comes
// from the header x-ratelimit-limit-tokens; until the first header is seen it is 6,000, so the share is 5,400.
//
// HAND-WORKED (limit 6,000, share 5,400; times in milliseconds):
//  A call of 3,000 tokens started at 0, the clock at 10,000: a call of worst 2,000 -> 3,000 + 2,000 = 5,000 <= 5,400: no wait. Worst 3,000 -> 6,000 > 5,400: the 3,000 leave the
//  window at 60,000, so the wait is 50,000.
//  Calls of 2,000 started at 0 and at 20,000, the clock at 30,000, worst 2,000: 2,000 + 2,000 + 2,000 = 6,000 > 5,400. At 60,000 the first has left: 2,000 + 2,000 = 4,000: wait 30,000.
//  Header limit 8,000 seen: the share is 7,200: 3,000 + 3,000 = 6,000 fits, no wait.
//  An empty window never waits, even when the worst case alone is over the share (nothing could help).

function clock(start = 0) {
  let t = start;
  const sleeps: number[] = [];
  return { now: () => t, sleep: async (ms: number) => void (sleeps.push(ms), (t += ms)), sleeps, set: (v: number) => void (t = v) };
}

describe("CR-45c Pacer", () => {
  it("Z1: nothing before the first call; a call that fits the share goes at once", async () => {
    const c = clock();
    const p = new Pacer(c);
    await p.before(5000);
    p.record(0, 3000);
    c.set(10_000);
    await p.before(2000);
    expect(c.sleeps).toEqual([]);
  });

  it("Z2: a call that would pass the share waits until enough of the minute has gone", async () => {
    const c = clock();
    const p = new Pacer(c);
    p.record(0, 3000);
    c.set(10_000);
    await p.before(3000);
    expect(c.sleeps).toEqual([50_000]);
    expect(c.now()).toBe(60_000);
  });

  it("Z3: several calls in the window: it waits only until the first has left", async () => {
    const c = clock();
    const p = new Pacer(c);
    p.record(0, 2000);
    p.record(20_000, 2000);
    c.set(30_000);
    await p.before(2000);
    expect(c.sleeps).toEqual([30_000]);
  });

  it("Z4: the limit is taken from the headers; 6,000 until then", async () => {
    const c = clock();
    const p = new Pacer(c);
    expect(p.limit()).toBe(6000);
    p.observe({ "x-ratelimit-limit-tokens": "8000", "x-ratelimit-remaining-tokens": "7000" });
    expect(p.limit()).toBe(8000);
    p.observe({ "x-ratelimit-limit-tokens": "not a number" });
    p.observe({});
    expect(p.limit()).toBe(8000);
    p.record(0, 3000);
    c.set(1000);
    await p.before(3000);
    expect(c.sleeps).toEqual([]);
  });

  it("Z5: an empty window never waits, even for a call whose worst case is over the share", async () => {
    const c = clock();
    const p = new Pacer(c);
    await p.before(9000);
    expect(c.sleeps).toEqual([]);
  });

  it("Z6: each model has its own pacer: the other model's tokens do not count", async () => {
    const c = clock();
    const a = new Pacer(c);
    const b = new Pacer(c);
    a.record(0, 5000);
    c.set(1000);
    await b.before(5000);
    expect(c.sleeps).toEqual([]);
  });
});

type R = { usage: { inputTokens: number; outputTokens: number }; limits: Record<string, string> };
const answer = (inputTokens = 1000, outputTokens = 500): R => ({ usage: { inputTokens, outputTokens }, limits: {} });
const e429 = (retryAfterMs?: number, extra: object = {}) => Object.assign(new Error("x"), { status: 429, ...(retryAfterMs !== undefined ? { retryAfterMs } : {}), ...extra });

// HAND-WORKED: a 429 that names a wait: that wait and another ask, up to 3 waits for one call (4 asks); the 4th 429 is a failed call (returned, not thrown).
// A 429 without a wait, or any other status: failed at once. A 429 that names the daily limit, or a wait over 5 minutes (a minute's allowance never takes that long): the run stops.
describe("CR-45c pacedCall", () => {
  const run = (c: ReturnType<typeof clock>, replies: (R | Error)[], over: { maxWaits?: number } = {}) => {
    const p = new Pacer(c);
    const asked: number[] = [];
    const log: string[] = [];
    const call = async () => {
      asked.push(c.now());
      const r = replies[asked.length - 1];
      if (r instanceof Error) throw r;
      return r;
    };
    return { p, asked, log, go: () => pacedCall({ pacer: p, model: "m/x", worst: 1000, call, now: c.now, sleep: c.sleep, log: (s) => void log.push(s), ...over }) };
  };

  it("Z7: one 429 with a wait: waits that long and asks again", async () => {
    const c = clock();
    const w = run(c, [e429(12_000), answer()]);
    const out = await w.go();
    expect(out.ok).toBe(true);
    expect(c.sleeps).toContain(12_000);
    expect(w.asked).toHaveLength(2);
  });

  it("Z8: up to three waits for one call, then it is a failed call", async () => {
    const c = clock();
    const w = run(c, [e429(5000), e429(5000), e429(5000), answer()]);
    expect((await w.go()).ok).toBe(true);
    expect(c.sleeps.filter((s) => s === 5000)).toHaveLength(3);
    expect(w.asked).toHaveLength(4);

    const c2 = clock();
    const w2 = run(c2, [e429(5000), e429(5000), e429(5000), e429(5000), answer()]);
    const out = await w2.go();
    expect(out.ok).toBe(false);
    expect(w2.asked).toHaveLength(4); // never a fifth ask
    expect(c2.sleeps.filter((s) => s === 5000)).toHaveLength(3);
    expect(w2.log.length).toBeGreaterThanOrEqual(3); // each wait is said out loud
  });

  it("Z9: a 429 without a wait, and any other status, are not retried", async () => {
    for (const reply of [e429(undefined), Object.assign(new Error("x"), { status: 503 }), Object.assign(new Error("x"), { status: 400 }), Object.assign(new Error("x"), { status: undefined })]) {
      const c = clock();
      const w = run(c, [reply, answer()]);
      const out = await w.go();
      expect(out.ok).toBe(false);
      expect(w.asked).toHaveLength(1);
      expect(c.sleeps).toEqual([]);
    }
  });

  it("Z10: a 429 that names the daily limit stops the run, naming the model; nothing waits", async () => {
    const c = clock();
    const w = run(c, [e429(30_000, { dailyLimit: true }), answer()]);
    await expect(w.go()).rejects.toBeInstanceOf(DailyLimitStop);
    await expect(run(clock(), [e429(30_000, { dailyLimit: true })]).go()).rejects.toMatchObject({ model: "m/x" });
    expect(c.sleeps).toEqual([]);
    expect(w.asked).toHaveLength(1);
  });

  it("Z11: a wait over five minutes is not a minute's allowance: the run stops instead of waiting for it", async () => {
    expect(MAX_WAIT_MS).toBe(300_000);
    const c = clock();
    const w = run(c, [e429(600_000), answer()]);
    await expect(w.go()).rejects.toBeInstanceOf(DailyLimitStop);
    expect(c.sleeps).toEqual([]);
    const c2 = clock();
    const w2 = run(c2, [e429(300_000), answer()]);
    expect((await w2.go()).ok).toBe(true); // exactly five minutes is still a wait
    expect(c2.sleeps).toContain(300_000);
  });

  it("Z12: the pacing is applied before every ask, the retry too, and the answers' tokens and headers feed it", async () => {
    const c = clock();
    const p = new Pacer(c);
    const r1: R = { usage: { inputTokens: 3000, outputTokens: 1500 }, limits: { "x-ratelimit-limit-tokens": "6000" } };
    await pacedCall({ pacer: p, model: "m/x", worst: 1000, call: async () => r1, now: c.now, sleep: c.sleep, log: () => undefined });
    expect(p.limit()).toBe(6000);
    c.set(5000);
    await pacedCall({ pacer: p, model: "m/x", worst: 1500, call: async () => answer(), now: c.now, sleep: c.sleep, log: () => undefined });
    // 4,500 in the window + 1,500 = 6,000 > 5,400: it waited until the first call left, at 60,000
    expect(c.sleeps).toEqual([55_000]);
  });
});

describe("CR-45c the daily limit is read from the service's words, which are never kept", () => {
  const api = (message: string, headers: Record<string, string> = {}) =>
    new APICallError({ message: "m", url: "https://example.org", requestBodyValues: {}, statusCode: 429, responseHeaders: headers, responseBody: JSON.stringify({ error: { message, type: "tokens", code: "rate_limit_exceeded" } }) });

  it("Z13: a message about tokens or requests per day is a daily limit; one about a minute is not", () => {
    expect(dailyLimitNamed(api("Rate limit reached ... on tokens per day (TPD): Limit 200000, Used 199000"))).toBe(true);
    expect(dailyLimitNamed(api("Rate limit reached ... on requests per day (RPD): Limit 1000"))).toBe(true);
    expect(dailyLimitNamed(api("Rate limit reached ... on tokens per minute (TPM): Limit 8000, Used 7000"))).toBe(false);
    expect(dailyLimitNamed(new Error("x"))).toBe(false);
    expect(dailyLimitNamed(new APICallError({ message: "m", url: "u", requestBodyValues: {}, statusCode: 429, responseBody: "not json" }))).toBe(false);
  });

  it("Z14: the call error carries the flag and the wait, and never the words", () => {
    const e = toCallError(api("on tokens per day (TPD): Limit 1", { "retry-after": "620" }));
    expect(e).toMatchObject({ status: 429, retryAfterMs: 620_000, dailyLimit: true });
    expect(JSON.stringify(e)).not.toMatch(/TPD|per day|Used|example\.org/); // the flag is kept, the message's words are not
    expect(toCallError(api("on tokens per minute (TPM)", { "retry-after": "12" }))).not.toHaveProperty("dailyLimit");
  });
});
