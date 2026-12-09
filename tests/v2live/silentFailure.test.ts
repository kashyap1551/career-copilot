import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkAccess } from "@/lib/ai/accessCode";
import { ACCESS_HEADER } from "@/lib/ai/accessMessages";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { describeFailure, TokenCapStop } from "@/lib/v2/live/errors";
import { handleCheck, type HandlerDeps } from "@/lib/v2/live/handler";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { LIVE_INTERNAL, LIVE_UNREACHED } from "@/lib/v2/live/wording";
import { AD_TEXT, CV_LINES, standIn } from "./standIns";

// CR-74 E: the silent-failure hunt (SILENT-1 in docs/rounds/CR-74-report.md). Before, every failure that carried no status (the AI service not reached, a timeout, a mistake in our own code) was told to the
// visitor as "The AI answered, but not in the expected shape", and written to the log as the same: the real cause was in neither place. By hand: a failed call with no status is "not reached" (502, its own
// words); an answer of the wrong shape keeps its sentence and its log line (502); a mistake in our own code is 500 with its own words and a log line that names the kind of error and where, never its message
// (which could carry a word of the CV).

const CODE = "invented-access-code-123";
const envOn = { V2_ENABLED: "true", AI_ENABLED: undefined, ACCESS_CODE: CODE, OPENROUTER_API_KEY: "test-key-not-real", NODE_ENV: "production" } as Record<string, string | undefined>;
const post = () => new Request("http://localhost/api/v2/check", { method: "POST", headers: { "content-type": "application/json", [ACCESS_HEADER]: CODE }, body: JSON.stringify({ lines: CV_LINES, adText: AD_TEXT }) });
let logged: string[];
const deps = (over: Partial<HandlerDeps> = {}): HandlerDeps => ({ env: envOn, generate: standIn().generate, cap: new DailyCap(() => Date.UTC(2026, 11, 9)), access: checkAccess, log: (l) => logged.push(l), now: () => new Date("2026-12-09T10:00:00Z"), ...over });
const summary = () => logged.filter((l) => !l.startsWith("{"));
const WORDS = [...CV_LINES, AD_TEXT, "Jane Sample", "Exampleworks"];

beforeEach(() => {
  logged = [];
  vi.stubEnv("ACCESS_CODE", CODE);
  vi.stubEnv("AI_ENABLED", "");
  vi.stubEnv("NODE_ENV", "production");
});
afterEach(() => vi.unstubAllEnvs());

describe("CR-74 E: a failure says what it was", () => {
  it("SF1: a call that fails with no status (the service not reached) is 'could not be reached', not 'wrong shape'", async () => {
    const res = await handleCheck(post(), deps({ generate: standIn({ fail: { ad: new Error(`socket closed while sending ${CV_LINES[0]}`) } }).generate }));
    expect(res.status).toBe(502);
    expect((await res.json()).error).toBe(LIVE_UNREACHED);
    expect(summary()).toEqual(["v2 check: the AI service could not be reached"]);
  });
  it("SF2: an answer of the wrong shape keeps its own sentence and its own log line", async () => {
    const res = await handleCheck(post(), deps({ generate: standIn({ script: { match: { results: "nope" } } }).generate }));
    expect(res.status).toBe(502);
    expect((await res.json()).error).toBe("The AI answered, but not in the expected shape. Please try again.");
    expect(summary()).toEqual(["v2 check: the answer was not in the expected shape"]);
  });
  it("SF3: a mistake in our own code is 500 with its own words, and the log names the kind of error and the file, never its message", async () => {
    const res = await handleCheck(post(), deps({ now: () => { throw new TypeError(`cannot read ${CV_LINES[0]} of Jane Sample`); } }));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe(LIVE_INTERNAL);
    expect(summary()).toHaveLength(1);
    expect(summary()[0]).toMatch(/^v2 check: failed inside the app, TypeError at silentFailure\.test\.ts:\d+$/);
  });
  it("SF4: no word of the CV or the ad is in any log line of these failures", async () => {
    await handleCheck(post(), deps({ generate: standIn({ fail: { ad: new Error(`failed on ${CV_LINES[1]}`) } }).generate }));
    await handleCheck(post(), deps({ now: () => { throw new RangeError(`${AD_TEXT} Jane Sample Exampleworks`); } }));
    expect(logged.length).toBeGreaterThanOrEqual(2);
    for (const line of logged) for (const w of WORDS) expect(line.includes(w), `"${w}" in "${line}"`).toBe(false);
  });
  it("SF5: the failures that were named before are named still: 429 busy, 402 and 403 credits, another status, the token cap", () => {
    const failed = (status?: number) => Object.assign(new Error("The AI service call failed."), { status });
    expect([failed(429), failed(402), failed(403), failed(500), new TokenCapStop()].map((e) => describeFailure(e).kind)).toEqual(["busy", "credits", "credits", "service", "cap"]);
    expect(describeFailure(failed(500)).log).toBe("v2 check: AI service error, status 500");
    expect(describeFailure(new TokenCapStop()).log).toBe("v2 check: stopped at the token cap");
  });
  it("SF7: an answer the package handed on but that is not of its shape is refused as a wrong shape, by the check itself, and its call is logged as failed", async () => {
    const calls: { step: string; ok: boolean }[] = [];
    const failed = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate: standIn({ script: { ad: { title: 5 } } }).generate, modelId: "anthropic/claude-sonnet-5.5", onCall: (e) => calls.push({ step: e.step, ok: e.ok }) }).then(() => null, (e: unknown) => e);
    expect(describeFailure(failed)).toMatchObject({ kind: "shape", status: 502 });
    expect(calls).toEqual([{ step: "cv", ok: true }, { step: "cvfacts", ok: true }, { step: "ad", ok: false }]);
  });
  it("SF6: the words are not the words of the other failures", () => {
    expect(new Set([LIVE_UNREACHED, LIVE_INTERNAL, "The AI answered, but not in the expected shape. Please try again."]).size).toBe(3);
  });
});
