import { NoObjectGeneratedError } from "ai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkAccess } from "@/lib/ai/accessCode";
import { ACCESS_HEADER } from "@/lib/ai/accessMessages";
import type { Generate } from "@/lib/v2/callModel";
import { toLogical } from "@/lib/v2/readCvV2";
import { callLine, type CallLog } from "@/lib/v2/live/callLog";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { handleCheck } from "@/lib/v2/live/handler";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { cvPrompt } from "@/lib/v2/prompts";
import { CV_INSTRUCTIONS_F } from "@/lib/v2/promptsF";
import { AD_TEXT, apiError, CV_LINES, standIn } from "./standIns";

// CR-60 part D: one log line for each AI call of the app's check, made only from an allowlist. Written before the code.
//
// HAND-WORKED: the fields, in this order: event, step, model, promptHash, ok, status, ms, tokensIn, tokensOut, repaired, checkTokens. With the stand-in's usage (cv 900 in 400 out, cvfacts 800/100, ad 1,100/700,
// match 1,500/600) the total of the check after each call is 1,300, 2,200, 4,000, 6,100. A "call" is a step (cv, cvfacts, ad, match): a repair belongs to its step (repaired true, both answers' tokens).
// A call that is never made writes no line. `status` is the AI service's status of a failed call, else null.

const MODEL = "anthropic/claude-sonnet-5.5";
const KEYS = ["event", "step", "model", "promptHash", "ok", "status", "ms", "tokensIn", "tokensOut", "repaired", "checkTokens"];
const line = (step: string, tokensIn: number, tokensOut: number, checkTokens: number, over: object = {}) => ({ event: "v2-call", step, model: MODEL, promptHash: "8e039e2f62", ok: true, status: null, ms: 100, tokensIn, tokensOut, repaired: false, checkTokens, ...over });

async function lines(generate: Generate): Promise<CallLog[]> {
  const out: CallLog[] = [];
  let t = 0;
  await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: MODEL, onCall: (e) => out.push(e), clock: () => (t += 100) }).catch(() => undefined);
  return out.map((e) => JSON.parse(callLine(e)) as CallLog);
}
const bad = (usage?: { inputTokens: number; outputTokens: number }) =>
  new NoObjectGeneratedError({ message: "Jane Sample", text: "Jane Sample", response: { id: "r", timestamp: new Date(), modelId: "m" }, usage: usage ? ({ ...usage, totalTokens: usage.inputTokens + usage.outputTokens } as never) : (undefined as never), finishReason: "stop" });
// a stand-in whose nth request (from 1) throws, and which answers as the usual one otherwise
function throwingOn(throws: Record<number, unknown>): Generate {
  const usual = standIn().generate;
  let n = 0;
  return async (args) => {
    n += 1;
    if (n in throws) throw throws[n];
    return usual(args);
  };
}

describe("CR-60 D: exactly one line per call", () => {
  it("CL1: a good check writes four lines, one per call, with exactly the allowed fields", async () => {
    const out = await lines(standIn().generate);
    expect(out).toEqual([line("cv", 900, 400, 1300), line("cvfacts", 800, 100, 2200), line("ad", 1100, 700, 4000), line("match", 1500, 600, 6100)]);
    for (const entry of out) expect(Object.keys(entry)).toEqual(KEYS);
  });
  it("CL2: a repaired call is still one line: repaired, with the tokens of both answers", async () => {
    const out = await lines(throwingOn({ 1: bad({ inputTokens: 1000, outputTokens: 100 }) }));
    expect(out).toHaveLength(4);
    expect(out[0]).toEqual(line("cv", 1900, 500, 2400, { repaired: true }));
  });
  it("CL3: a refused call writes its line with the status and no tokens, and no line for the calls never made", async () => {
    const out = await lines(standIn({ fail: { ad: apiError(402, { error: { message: "Jane Sample used Excel" } }) } }).generate);
    expect(out).toEqual([line("cv", 900, 400, 1300), line("cvfacts", 800, 100, 2200), line("ad", 0, 0, 2200, { ok: false, status: 402 })]);
  });
  it("CL4: an answer in the wrong shape twice: one line, not ok, repaired, no status", async () => {
    const out = await lines(throwingOn({ 1: bad({ inputTokens: 1000, outputTokens: 100 }), 2: bad({ inputTokens: 1200, outputTokens: 100 }) }));
    expect(out).toEqual([line("cv", 2200, 200, 2400, { ok: false, repaired: true })]);
  });
  it("CL5: the cap stops the repair: one line for the call, not ok and not repaired, because the second request was never made", async () => {
    const out = await lines(throwingOn({ 4: bad({ inputTokens: 33_000, outputTokens: 3_000 }) }));
    expect(out[3]).toEqual(line("match", 33_000, 3_000, 40_000, { ok: false })); // CR-61b: 4,000 before it + 36,000 = the cap of 40,000
    expect(out).toHaveLength(4);
  });
  it("CL5b: the cap stops a call before it is made: that call writes no line", async () => {
    const out: CallLog[] = [];
    await runLiveCheck({ lines: CV_LINES, adText: "made-up ".repeat(11_250) }, { generate: standIn().generate, modelId: MODEL, onCall: (e) => out.push(e) }).catch(() => undefined);
    expect(out.map((e) => e.step)).toEqual(["cv", "cvfacts"]);
  });
  it("CL6: an answer that reports no tokens: the line says 0 in and out, and checkTokens counts the worst case", async () => {
    const out = await lines(throwingOn({ 1: bad() }));
    const worst = Math.ceil((CV_INSTRUCTIONS_F.length + cvPrompt(toLogical(CV_LINES)).length) / 3) + 300 + 1500 + 6500;
    expect(out[0]).toEqual(line("cv", 900, 400, worst + 1300, { repaired: true }));
  });
});

describe("CR-60 D: the allowlist", () => {
  const entry: CallLog = { step: "ad", model: MODEL, promptHash: "8e039e2f62", ok: true, status: null, ms: 5, tokensIn: 1, tokensOut: 2, repaired: false, checkTokens: 3 };
  const PERSONAL = ["Jane Sample", "jane.sample@example.com", "recruiter@example.org", "+49 30 0000000", "invented-access-code-123", "Sample Foods", "Excel", "Berlin"];
  const none = (out: string) => {
    for (const w of PERSONAL) expect(out.includes(w), `"${w}" in ${out}`).toBe(false);
  };
  it("CL7: a field that is not on the list never comes out, whatever it holds", () => {
    const extra = { ...entry, cvText: CV_LINES[0], adText: AD_TEXT, name: "Jane Sample", quote: "Excel", accessCode: "invented-access-code-123", ip: "recruiter@example.org", message: "+49 30 0000000" };
    const out = callLine(extra);
    none(out);
    expect(Object.keys(JSON.parse(out))).toEqual(KEYS);
  });
  it("CL8: personal data put INTO the allowed fields comes out as null, in every one of them", () => {
    const poisoned = { step: "Jane Sample", model: "jane.sample@example.com", promptHash: "+49 30 0000000", ok: "recruiter@example.org", status: "Excel", ms: "Berlin", tokensIn: AD_TEXT, tokensOut: CV_LINES[1], repaired: "Jane Sample", checkTokens: { name: "Jane Sample" } };
    const out = callLine(poisoned as unknown as CallLog);
    none(out);
    expect(JSON.parse(out)).toEqual({ event: "v2-call", step: null, model: null, promptHash: null, ok: null, status: null, ms: null, tokensIn: null, tokensOut: null, repaired: null, checkTokens: null });
  });
  it("CL9: a model name that is not a model id (a sentence, an address, a link) is not written", () => {
    for (const model of ["Jane Sample", "Jane/Sample", "https://example.org/jane", "a/b c", `anthropic/${"x".repeat(100)}`]) expect(JSON.parse(callLine({ ...entry, model })).model, model).toBeNull();
    expect(JSON.parse(callLine({ ...entry, model: "anthropic/claude-haiku-5.5" })).model).toBe("anthropic/claude-haiku-5.5");
  });
});

describe("CR-60 D: through the route", () => {
  const CODE = "invented-access-code-123";
  beforeEach(() => {
    vi.stubEnv("ACCESS_CODE", CODE);
    vi.stubEnv("AI_ENABLED", "");
    vi.stubEnv("NODE_ENV", "production");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("CL10: the route's log gets the four lines and then its one summary line, and nothing of the person, the code or the texts", async () => {
    const logged: string[] = [];
    const request = new Request("http://localhost/api/v2/check", { method: "POST", headers: { "content-type": "application/json", [ACCESS_HEADER]: CODE }, body: JSON.stringify({ lines: CV_LINES, adText: AD_TEXT }) });
    await handleCheck(request, { env: { V2_ENABLED: "true", OPENROUTER_API_KEY: "test-key-not-real" }, generate: standIn().generate, cap: new DailyCap(() => 0), access: checkAccess, log: (l) => logged.push(l), now: () => new Date(0) });
    expect(logged).toHaveLength(5);
    expect(logged.slice(0, 4).map((l) => (JSON.parse(l) as CallLog).step)).toEqual(["cv", "cvfacts", "ad", "match"]);
    expect(logged[4].startsWith("v2 check: 4 calls")).toBe(true);
    for (const l of logged) for (const w of [CODE, "test-key-not-real", "Jane", "Sample Foods", "Excel", "German", "Berlin"]) expect(l.includes(w), `"${w}" in ${l}`).toBe(false);
  });
});
