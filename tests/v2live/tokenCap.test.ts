import { NoObjectGeneratedError } from "ai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkAccess } from "@/lib/ai/accessCode";
import { ACCESS_HEADER } from "@/lib/ai/accessMessages";
import type { Generate } from "@/lib/v2/callModel";
import { toLogical } from "@/lib/v2/readCvV2";
import { LIVE_INPUT_ALLOWANCE, LIVE_TOKEN_CAP } from "@/lib/v2/live/config";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { liveFailure, TokenCapStop } from "@/lib/v2/live/errors";
import { handleCheck } from "@/lib/v2/live/handler";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { TOKEN_CAP_REACHED } from "@/lib/v2/live/wording";
import { adPrompt, cvPrompt } from "@/lib/v2/prompts";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F } from "@/lib/v2/promptsF";
import { cvFactsSchemaE, type AdReadE } from "@/lib/v2/schemasE";
import { AD_TEXT, CV_FACTS, CV_FIRST, CV_LINES, MATCH_ANSWER, standIn, USAGE, type Kind } from "./standIns";

// CR-60 part C: a check stops before any call that could take its total past its cap. Written before the code.
// CR-61b: the owner's cap is 40,000 tokens (was 35,000) and the ad step may write 6,500 (was 5,000). The numbers below were worked again by hand before the code changed.
//
// THE RULE, by hand: before EVERY request (cv, cvfacts, ad, match, and a repair) the check asks: total so far + worst case of this request <= 40,000? The worst case is the input estimate
// (about 3 characters a token, plus 300: lib/v2/budget.ts, as SET-2's) plus 1,500 for what the estimate does not see (the answer shape and its framing; SET-2's real calls took up to 1,317 more input
// tokens than the estimate), plus the output limit (cv 6,500, cvfacts 2,500, ad 6,500, match 4,500). The total so far is what the answers report; an answer that reports nothing counts as its worst case.
//
// THE REAL PAIRS: token counts are SET-2's saved usage (docs/v2/SET-2-RESULTS.md has the totals; in and out are the numbers of the saved answers), sizes are the character counts of the real prompts. The
// texts here are MADE UP and only as long. No word of an ad or a CV.
//   S17 (ad s2-09, the longest): cv 3,722 + 2,258 = 5,980; cvfacts 3,671 + 46 = 3,717; ad 5,282 + 4,057 = 9,339; match 4,163 + 2,988 = 7,151. In all 26,187.
//   S07 (the largest total, its matching needed the repair): cv 5,980; cvfacts 3,717; ad 4,265 + 2,187 = 6,452; match, two answers, 8,865 in and 6,433 out = 15,298. In all 31,447.
//     The split between S07's two matching answers was not saved: taken here as a first answer cut at its limit (3,650 in, 3,500 out) and a repair (5,215 in, 2,933 out).

const worst = (system: string, prompt: string, out: number) => Math.ceil((system.length + prompt.length) / 3) + 300 + 1500 + out;
const bad = (usage?: { inputTokens: number; outputTokens: number }) =>
  new NoObjectGeneratedError({ message: "bad", text: '{"ok": ', response: { id: "r", timestamp: new Date(), modelId: "m" }, usage: usage ? ({ ...usage, totalTokens: usage.inputTokens + usage.outputTokens } as never) : (undefined as never), finishReason: "stop" });

type Step = { output: unknown; in: number; out: number } | { throws: unknown };
// a stand-in that gives, for each kind of call, the next of the answers listed for it
function scripted(steps: Partial<Record<Kind, Step[]>>) {
  const asked: { kind: Kind; prompt: string }[] = [];
  const generate: Generate = async ({ system, prompt, schema }) => {
    const kind: Kind = system === CV_INSTRUCTIONS_F ? (schema === cvFactsSchemaE ? "cvfacts" : "cv") : system === AD_INSTRUCTIONS_F ? "ad" : "match";
    asked.push({ kind, prompt });
    const normal: Step = { output: { cv: CV_FIRST, cvfacts: CV_FACTS, ad: { title: null, company: null, requirements: [] }, match: MATCH_ANSWER }[kind], in: USAGE[kind].inputTokens, out: USAGE[kind].outputTokens };
    const step = steps[kind]?.shift() ?? normal;
    if ("throws" in step) throw step.throws;
    return { output: step.output, usage: { inputTokens: step.in, outputTokens: step.out }, finishReason: "stop" };
  };
  return { generate, asked, kinds: () => asked.map((a) => a.kind) };
}
const stopped = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => e);
const check = (generate: Generate, lines = CV_LINES, adText = AD_TEXT) => runLiveCheck({ lines, adText }, { generate, modelId: "m" });

const cvLinesOf = (chars: number) => {
  const lines: string[] = [];
  while (cvPrompt(toLogical(lines)).length < chars) lines.push(`Made-up line ${lines.length + 1}: ${"kept the made-up records in order ".repeat(3).trim()}.`);
  return lines;
};
const madeUpAd = (promptChars: number, requirements: number): { text: string; read: AdReadE } => {
  const quotes = Array.from({ length: requirements }, (_, i) => `Made-up requirement number ${i + 1} ${"of the invented ad ".repeat(5).trim()}`);
  const text = `${quotes.join(". ")}. ${"filler ".repeat(1500)}`.slice(0, promptChars - adPrompt("").length);
  return { text, read: { title: null, company: null, requirements: quotes.map((q) => ({ group: "must" as const, type: "tool" as const, quote: q, summary: "made up", logistics: null })) } };
};

describe("CR-60 C: the numbers", () => {
  it("TC1: the cap is 40,000 tokens a check, and 1,500 are added to the input estimate of each request", () => {
    expect(LIVE_TOKEN_CAP).toBe(40_000);
    expect(LIVE_INPUT_ALLOWANCE).toBe(1_500);
  });
  it("TC2: a request whose worst case ends exactly at 40,000 is asked; one token more and it is not", async () => {
    const prompt = cvPrompt(toLogical(CV_LINES));
    const left = 40_000 - worst(CV_INSTRUCTIONS_F, prompt, 2500); // the most the first call may have used for the second still to be asked
    const exact = scripted({ cv: [{ output: CV_FIRST, in: left, out: 0 }] });
    expect(await stopped(check(exact.generate))).toBeInstanceOf(TokenCapStop); // cvfacts is asked; the ad after it is not
    expect(exact.kinds()).toEqual(["cv", "cvfacts"]);
    const over = scripted({ cv: [{ output: CV_FIRST, in: left + 1, out: 0 }] });
    expect(await stopped(check(over.generate))).toBeInstanceOf(TokenCapStop);
    expect(over.kinds()).toEqual(["cv"]);
  });
});

describe("CR-60 C: SET-2's real pairs do not hit the cap", () => {
  const lines = cvLinesOf(3798); // the owner's CV prompt of SET-2 is 3,798 characters
  const cv: Step = { output: CV_FIRST, in: 3722, out: 2258 };
  const facts: Step = { output: CV_FACTS, in: 3671, out: 46 };
  it("TC3: S17, on the longest ad (s2-09): all four calls are asked", async () => {
    const ad = madeUpAd(6702, 28);
    const s = scripted({ cv: [cv], cvfacts: [facts], ad: [{ output: ad.read, in: 5282, out: 4057 }], match: [{ output: { results: [] }, in: 4163, out: 2988 }] });
    const out = await check(s.generate, lines, ad.text);
    expect(s.kinds()).toEqual(["cv", "cvfacts", "ad", "match"]);
    expect(s.asked[3].prompt.length).toBeGreaterThanOrEqual(6756); // at least as long as S17's real matching prompt
    expect(out.usage.inputTokens + out.usage.outputTokens).toBe(26_187);
  });
  it("TC4: S07, the largest, whose matching needed its repair: the repair is asked too", async () => {
    const ad = madeUpAd(3500, 16);
    const s = scripted({ cv: [cv], cvfacts: [facts], ad: [{ output: ad.read, in: 4265, out: 2187 }], match: [{ throws: bad({ inputTokens: 3650, outputTokens: 3500 }) }, { output: { results: [] }, in: 5215, out: 2933 }] });
    const out = await check(s.generate, lines, ad.text);
    expect(s.kinds()).toEqual(["cv", "cvfacts", "ad", "match", "match"]);
    expect(s.asked[4].prompt.length).toBeGreaterThanOrEqual(5519);
    expect(out.usage.inputTokens + out.usage.outputTokens).toBe(31_447);
  });
});

describe("CR-60 C: the stops, always before the call", () => {
  it("TC5: a made-up oversized ad: its reading is never asked (90,000 characters are at least 30,000 tokens; with 2,200 used before, 2,200 + 30,000 + 300 + 1,500 + 6,500 is over the cap)", async () => {
    const s = standIn();
    expect(await stopped(check(s.generate, CV_LINES, "made-up ".repeat(11_250)))).toBeInstanceOf(TokenCapStop);
    expect(s.calls.map((c) => c.kind)).toEqual(["cv", "cvfacts"]);
  });
  it("TC6: a large ad reading leaves no room for the matching: it is never asked", async () => {
    const s = scripted({ ad: [{ output: { title: null, company: null, requirements: [] }, in: 30_000, out: 5_000 }] }); // 37,200 used; a matching could take at least 6,300 more
    expect(await stopped(check(s.generate))).toBeInstanceOf(TokenCapStop);
    expect(s.kinds()).toEqual(["cv", "cvfacts", "ad"]);
  });
  it("TC7: the cap is checked again before a repair: the matching is asked once, and the stop is the cap's, not 'wrong shape'", async () => {
    const s = scripted({ match: [{ throws: bad({ inputTokens: 30_000, outputTokens: 3_500 }) }] }); // 4,000 used before it; 37,500 after; a repair could take at least 6,300 more
    const failed = await stopped(check(s.generate));
    expect(failed).toBeInstanceOf(TokenCapStop);
    expect(liveFailure(failed)).toEqual({ status: 413, message: TOKEN_CAP_REACHED, credits: false });
    expect(s.kinds()).toEqual(["cv", "cvfacts", "ad", "match"]);
  });
  it("TC8: a wrong-shaped answer that reports no tokens counts as its worst case, so the next request is judged with it", async () => {
    const first = worst(CV_INSTRUCTIONS_F, cvPrompt(toLogical(CV_LINES)), 2500);
    // the repaired answer reports 40,000 less one call's worst case: without the first answer's worst case, cvfacts would end exactly at the cap and be asked; with it, it is not
    const s = scripted({ cv: [{ throws: bad() }, { output: CV_FIRST, in: 40_000 - first, out: 0 }] });
    expect(await stopped(check(s.generate))).toBeInstanceOf(TokenCapStop);
    expect(s.kinds()).toEqual(["cv", "cv"]);
  });
});

describe("CR-60 C: what the person and the log get", () => {
  const CODE = "invented-access-code-123";
  beforeEach(() => {
    vi.stubEnv("ACCESS_CODE", CODE);
    vi.stubEnv("AI_ENABLED", "");
    vi.stubEnv("NODE_ENV", "production");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("TC9: the words (DRAFT) are exactly these", () => {
    expect(TOKEN_CAP_REACHED).toBe("This check stopped before it finished, to keep its cost down. Trying again may work."); // CR-61b
  });
  it("TC10: the route answers 413 with those words and no report, logs one summary line, and the check still counts against the day", async () => {
    const logged: string[] = [];
    const cap = new DailyCap(() => 0);
    const s = scripted({ ad: [{ output: { title: null, company: null, requirements: [] }, in: 30_000, out: 5_000 }] });
    const request = new Request("http://localhost/api/v2/check", { method: "POST", headers: { "content-type": "application/json", [ACCESS_HEADER]: CODE }, body: JSON.stringify({ lines: CV_LINES, adText: AD_TEXT }) });
    const res = await handleCheck(request, { env: { V2_ENABLED: "true", OPENROUTER_API_KEY: "test-key-not-real" }, generate: s.generate, cap, access: checkAccess, log: (l) => logged.push(l), now: () => new Date(0) });
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: TOKEN_CAP_REACHED });
    expect(logged.filter((l) => !l.startsWith("{"))).toEqual(["v2 check: stopped at the token cap"]);
    expect(cap.take(2).used).toBe(2);
  });
});
