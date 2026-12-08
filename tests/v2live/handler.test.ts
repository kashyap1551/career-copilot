import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkAccess } from "@/lib/ai/accessCode";
import { ACCESS_HEADER } from "@/lib/ai/accessMessages";
import { CREDITS_USED_UP } from "@/lib/v2/live/config";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { handleCheck, type HandlerDeps } from "@/lib/v2/live/handler";
import { makeLiveGenerate } from "@/lib/v2/live/openrouterModel";
import { AD_TEXT, apiError, CV_LINES, standIn, USAGE } from "./standIns";

// CR-54 part C: the route's logic, with stand-ins (no network). The doors in the order of the other routes: the switch, the kill switch, the access code, the settings, the body, the daily cap, then the calls.
// CR-60: four calls a check (cv, cvfacts, ad, match), so by hand 4,300 tokens in and 1,800 out = $0.027. Besides the one summary line a check, the log gets one JSON line per call (tests/v2live/callLog.test.ts);
// `summary()` is the lines that are not those.

const CODE = "invented-access-code-123";
const envOn = { V2_ENABLED: "true", AI_ENABLED: undefined, ACCESS_CODE: CODE, OPENROUTER_API_KEY: "test-key-not-real", NODE_ENV: "production" } as Record<string, string | undefined>;
const post = (body: unknown, code: string | null = CODE) =>
  new Request("http://localhost/api/v2/check", { method: "POST", headers: { "content-type": "application/json", ...(code === null ? {} : { [ACCESS_HEADER]: code }) }, body: typeof body === "string" ? body : JSON.stringify(body) });
const good = { lines: CV_LINES, adText: AD_TEXT };

let logged: string[];
const summary = () => logged.filter((l) => !l.startsWith("{"));
function deps(over: Partial<HandlerDeps> & { generate?: HandlerDeps["generate"] } = {}): HandlerDeps & { calls: ReturnType<typeof standIn>["calls"] } {
  const s = standIn();
  return { env: envOn, generate: s.generate, cap: new DailyCap(() => Date.UTC(2026, 11, 8)), access: checkAccess, log: (line) => logged.push(line), now: () => new Date("2026-12-08T10:00:00Z"), ...over, calls: s.calls };
}
const withEnv = (env: Record<string, string | undefined>) => {
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) vi.stubEnv(k, "");
    else vi.stubEnv(k, v);
  }
};

beforeEach(() => {
  logged = [];
  withEnv({ ACCESS_CODE: CODE, AI_ENABLED: "", NODE_ENV: "production" });
});
afterEach(() => vi.unstubAllEnvs());

describe("CR-54 C: the doors", () => {
  it("LH1: with the switch off the route answers 404 and nothing is called or counted, even with the right code", async () => {
    const cap = new DailyCap(() => 0);
    const d = deps({ env: { ...envOn, V2_ENABLED: undefined }, cap });
    const res = await handleCheck(post(good), d);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not available." });
    expect(d.calls).toHaveLength(0);
    expect(cap.take(1)).toEqual({ ok: true, used: 1 });
  });
  it("LH2: the kill switch (AI_ENABLED=false) pauses it: 503, nothing called", async () => {
    const d = deps({ env: { ...envOn, AI_ENABLED: "false" } });
    withEnv({ AI_ENABLED: "false" });
    const res = await handleCheck(post(good), d);
    expect(res.status).toBe(503);
    expect(d.calls).toHaveLength(0);
  });
  it("LH3: no code, or a wrong code, is 401 and nothing is called or counted", async () => {
    const cap = new DailyCap(() => 0);
    const d = deps({ cap });
    expect((await handleCheck(post(good, null), d)).status).toBe(401);
    expect((await handleCheck(post(good, "wrong-code-wrong-code"), d)).status).toBe(401);
    expect(d.calls).toHaveLength(0);
    expect(cap.take(1).used).toBe(1);
  });
  it("LH4: a missing OPENROUTER_API_KEY is 500 with a plain message and nothing is called or counted", async () => {
    const cap = new DailyCap(() => 0);
    const d = deps({ env: { ...envOn, OPENROUTER_API_KEY: undefined }, cap });
    const res = await handleCheck(post(good), d);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe("This site is not set up to read yet. Please try again later."); // CR-63: the owner's approved replacement
    expect(d.calls).toHaveLength(0);
    expect(cap.take(1).used).toBe(1);
  });
  it("LH5: a bad body is 400 and is not counted against the cap: no lines, no ad, a line with an email address, not JSON", async () => {
    const cap = new DailyCap(() => 0);
    const d = deps({ cap });
    for (const body of [{ lines: [], adText: AD_TEXT }, { lines: CV_LINES, adText: "   " }, { lines: ["write to jane.sample@example.com"], adText: AD_TEXT }, "not json", { lines: CV_LINES }]) {
      const res = await handleCheck(post(body), d);
      expect(res.status, JSON.stringify(body).slice(0, 40)).toBe(400);
    }
    expect(d.calls).toHaveLength(0);
    expect(cap.take(1).used).toBe(1);
  });
});

describe("CR-54 C: the check, the cap and the stops", () => {
  it("LH6: a good request answers 200 with the report, no-store, and four calls were made", async () => {
    const d = deps();
    const res = await handleCheck(post(good), d);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body.report.verdict.level).toBe("Long shot");
    expect(body.report.rows).toHaveLength(5);
    expect(Object.keys(body).sort()).toEqual(["report"]); // no usage, no cost, no raw reading
    expect(d.calls.map((c) => c.kind)).toEqual(["cv", "cvfacts", "ad", "match"]);
  });
  it("LH7: the daily cap: with a cap of 2 the third check is 429 with the cap's words, and no call is made for it", async () => {
    const d = deps({ env: { ...envOn, V2_DAILY_CHECK_CAP: "2" } });
    expect((await handleCheck(post(good), d)).status).toBe(200);
    expect((await handleCheck(post(good), d)).status).toBe(200);
    expect(d.calls).toHaveLength(8);
    const third = await handleCheck(post(good), d);
    expect(third.status).toBe(429);
    expect((await third.json()).error).toBe("The daily limit of checks for this site is reached. Try again tomorrow.");
    expect(d.calls).toHaveLength(8);
  });
  it("LH8: the default cap is 20: the 21st check of a day is refused", async () => {
    const d = deps();
    for (let i = 0; i < 20; i++) expect((await handleCheck(post(good), d)).status, `check ${i + 1}`).toBe(200);
    expect((await handleCheck(post(good), d)).status).toBe(429);
  });
  it("LH9: 402 on the ad call is a clean stop with the owner's words and status 503; the matching call is never asked", async () => {
    const s = standIn({ fail: { ad: apiError(402) } });
    const d = deps({ generate: s.generate });
    const res = await handleCheck(post(good), d);
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe(CREDITS_USED_UP);
    expect(s.calls.map((c) => c.kind)).toEqual(["cv", "cvfacts", "ad"]);
  });
  it("LH10: 403 is the same clean stop", async () => {
    const s = standIn({ fail: { cv: apiError(403) } });
    const res = await handleCheck(post(good), deps({ generate: s.generate }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe(CREDITS_USED_UP);
    expect(s.calls.map((c) => c.kind)).toEqual(["cv"]);
  });
  it("LH11: an error inside a 200 answer is a failed call all the way through (the real package, a stand-in for the network): 402 inside a 200 is the credits stop, an error with no code is 502", async () => {
    const inside = (error: unknown) => makeLiveGenerate({ env: envOn, settings: { fetch: (async () => new Response(JSON.stringify({ error }), { status: 200, headers: { "content-type": "application/json" } })) as typeof fetch } });
    const stopped = await handleCheck(post(good), deps({ generate: inside({ code: 402, message: "Insufficient credits" }) }));
    expect(stopped.status).toBe(503);
    expect((await stopped.json()).error).toBe(CREDITS_USED_UP);
    const other = await handleCheck(post(good), deps({ generate: inside({ message: "provider returned error" }) }));
    expect(other.status).toBe(502);
    expect(summary()).toEqual(["v2 check: AI service error, status 402", "v2 check: AI service error, status 502"]);
  });
  it("LH12: 429 is busy and is not asked again (one call of that kind); an answer in the wrong shape is 502", async () => {
    const s = standIn({ fail: { ad: apiError(429) } });
    const res = await handleCheck(post(good), deps({ generate: s.generate }));
    expect(res.status).toBe(429);
    expect(s.calls.filter((c) => c.kind === "ad")).toHaveLength(1);
    const s2 = standIn({ script: { match: { results: "nope" } } });
    const res2 = await handleCheck(post(good), deps({ generate: s2.generate }));
    expect(res2.status).toBe(502);
  });
  it("LH13: a failed check still counts against the cap (it may have cost money)", async () => {
    const s = standIn({ fail: { cv: apiError(500) } });
    const d = deps({ generate: s.generate, env: { ...envOn, V2_DAILY_CHECK_CAP: "1" } });
    expect((await handleCheck(post(good), d)).status).toBe(502);
    expect((await handleCheck(post(good), d)).status).toBe(429);
  });
});

describe("CR-54 C: what the server writes to its log", () => {
  const WORDS = [...CV_LINES, AD_TEXT, "Jane Sample", "Sample Foods", "Exampleworks", "Excel", "German"];
  it("LH14: one cost line per check: tokens and an estimate in dollars, by hand 4,300 in, 1,800 out = $0.027", async () => {
    await handleCheck(post(good), deps());
    expect(summary()).toEqual(["v2 check: 4 calls, 4300 tokens in, 1800 out, about $0.027"]);
    expect(USAGE.match.outputTokens).toBe(600);
  });
  it("LH15: no CV text and no ad text is in any log line: not on success, not on a refused call, not on a stop", async () => {
    await handleCheck(post(good), deps());
    await handleCheck(post(good), deps({ generate: standIn({ fail: { ad: apiError(402, { error: { message: "Jane Sample used Excel" } }) } }).generate }));
    await handleCheck(post(good), deps({ generate: standIn({ fail: { cv: apiError(500, { error: { message: AD_TEXT } }) } }).generate }));
    await handleCheck(post(good), deps({ generate: standIn({ fail: { match: new Error(`failed on ${CV_LINES[0]}`) } }).generate }));
    expect(logged.length).toBeGreaterThanOrEqual(4);
    for (const line of logged) for (const w of WORDS) expect(line.includes(w), `"${w}" in "${line}"`).toBe(false);
  });
  it("LH16: a failed call is logged with its status only", async () => {
    await handleCheck(post(good), deps({ generate: standIn({ fail: { ad: apiError(402) } }).generate }));
    expect(summary()).toEqual(["v2 check: AI service error, status 402"]);
  });
  it("LH17: nothing is written to the console by the handler itself", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    await handleCheck(post(good), deps());
    await handleCheck(post(good), deps({ generate: standIn({ fail: { ad: apiError(500) } }).generate }));
    for (const s of spies) expect(s).not.toHaveBeenCalled();
    spies.forEach((s) => s.mockRestore());
  });
});
