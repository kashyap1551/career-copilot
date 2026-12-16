import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HARD_PAIRS, type HardPair } from "@/fixtures/hard-cases/pairs";
import { cvLogicalLines } from "@/lib/v2/cvLines";
import type { Generate } from "@/lib/v2/callModel";
import { handleInterview } from "@/lib/v2/interview/handler";
import { INTERVIEW_INVALID } from "@/lib/v2/interview/wording";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { GAP_INVALID } from "@/lib/v2/afterCheckWording";
import { handleGap } from "@/lib/v2/market/handler";
import { checkRequest, hardMain, pageLines, type HardDeps } from "@/scripts/hard/hardMain";
import { AD_TEXT, CV_LINES, standIn } from "../v2live/standIns";

// CR-105b: why every advice and interview call of the owner's CR-105 run was refused with 400 ("could not read that request"), and the guard that keeps it from happening again.
// THE CAUSE (found by running the route's own check, no AI): line 3 of each of the 8 invented CVs is a contact line (an email and a phone number). The real page removes contact details from the CV text
// before it makes its lines (cvLogicalLines: removeContactDetails, then the line maker); the runner sent the raw lines, and the two doors refuse any line with an email address or a phone number.
// By hand: 8 pairs, 8 refusals at line 3 each (the refusals of the run: 8 advice + 8 interview = 16, which is what the owner saw).

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => vi.unstubAllGlobals());

const env = { OPENROUTER_API_KEY: "invented-key", V2_ENABLED: "true", GAPS_ENABLED: "true", INTERVIEW_ENABLED: "true" };
const gapTarget = { id: "R2", status: "missing", quote: "A requirement", summary: "A summary" };
const askTarget = { id: "R2", group: "must", status: "missing", quote: "A requirement", summary: "A summary" };

// a stand-in for the AI that only counts: reaching it means the door's body check passed
function doors() {
  let reached = 0;
  const generate: Generate = async () => {
    reached += 1;
    throw Object.assign(new Error("stand-in: stop here"), { status: 500 });
  };
  const deps = { env, generate, cap: new DailyCap(), access: () => null, log: () => undefined };
  const post = (body: unknown) => new Request("http://local/x", { method: "POST", body: JSON.stringify(body) });
  const gap = async (lines: string[]) => {
    const before = reached;
    const res = await handleGap(post({ lines, targets: [gapTarget] }), deps);
    return { status: res.status, error: ((await res.json().catch(() => null)) as { error?: string } | null)?.error, reached: reached - before };
  };
  const interview = async (lines: string[]) => {
    const before = reached;
    const res = await handleInterview(post({ title: null, lines, targets: [askTarget] }), deps);
    return { status: res.status, error: ((await res.json().catch(() => null)) as { error?: string } | null)?.error, reached: reached - before };
  };
  return { gap, interview };
}

describe("CR-105b: the cause on record", () => {
  it("Q1: the raw lines of every hard pair, as the first runner sent them, are refused by both doors with their own sentence, and the AI is not reached", async () => {
    const d = doors();
    for (const p of HARD_PAIRS) {
      expect(await d.gap(p.cvLines), `advice ${p.id}`).toEqual({ status: 400, error: GAP_INVALID, reached: 0 });
      expect(await d.interview(p.cvLines), `interview ${p.id}`).toEqual({ status: 400, error: INTERVIEW_INVALID, reached: 0 });
    }
  });

  it("Q1b: in each of the 8 pairs the one raw line the doors refuse is line 3, a contact line (the refusal names the line number and the rule, never the text)", () => {
    const named = HARD_PAIRS.map((p: HardPair) => checkRequest("advice", { lines: p.cvLines, targets: [gapTarget] }));
    expect(named).toEqual(HARD_PAIRS.map(() => "lines[2]: Remove email addresses, phone numbers and links before sending."));
  });
});

describe("CR-105b: the runner builds the request as the page does", () => {
  it("Q2: the lines the runner sends for every pair are the lines the page's own function makes from the pair's CV text", () => {
    for (const p of HARD_PAIRS) expect(pageLines(p), p.id).toEqual(cvLogicalLines(p.cvLines.join("\n")).lines.map((l) => l.text));
  });

  it("Q3: for each of the 8 pairs both doors read the runner's request: no 400, and the AI is reached once", async () => {
    const d = doors();
    for (const p of HARD_PAIRS) {
      const a = await d.gap(pageLines(p));
      expect([a.status === 400, a.reached >= 1], `advice ${p.id}`).toEqual([false, true]);
      const i = await d.interview(pageLines(p));
      expect([i.status === 400, i.reached >= 1], `interview ${p.id}`).toEqual([false, true]);
    }
  });

  it("Q4: the request the REAL page sends passes both doors: its lines come from the CV text of a person who has a contact line", async () => {
    const cvText = ["Jane Sample", "jane.sample@example.com | +49 30 0000000 | Berlin", ...CV_LINES].join("\n");
    const lines = cvLogicalLines(cvText).lines.map((l) => l.text); // the very expression of app/v2/V2Live.tsx
    expect(lines.some((l) => /@|\+49/.test(l))).toBe(false);
    const d = doors();
    expect((await d.gap(lines)).status).not.toBe(400);
    expect((await d.interview(lines)).status).not.toBe(400);
    expect(AD_TEXT.length).toBeGreaterThan(0);
  });

  it("Q5: the runner's own check tells the pair and the line number of a request the route would refuse, and passes the page's lines", () => {
    expect(checkRequest("advice", { lines: HARD_PAIRS[0].cvLines, targets: [gapTarget] })).toContain("lines[2]");
    expect(checkRequest("interview", { title: null, lines: HARD_PAIRS[0].cvLines, targets: [askTarget] })).toContain("lines[2]");
    expect(checkRequest("advice", { lines: pageLines(HARD_PAIRS[0]), targets: [gapTarget] })).toBeNull();
    expect(checkRequest("interview", { title: null, lines: pageLines(HARD_PAIRS[0]), targets: [askTarget] })).toBeNull();
  });
});

// a small world for the whole runner: saved files in memory, a stand-in for the AI
function world(pairs: HardPair[]) {
  const files = new Map<string, string>();
  const calls: string[] = [];
  const stand = standIn();
  const inner: Generate = async (args) => {
    const step = args.step ?? "none";
    calls.push(step);
    if (step === "gapPlan") return { output: { items: [{ requirement: "R2", heading: "German at C1", closest: null, project: null, notYet: "used German at work", plan: "practise German" }] }, usage: { inputTokens: 1000, outputTokens: 500 }, finishReason: "stop" };
    if (step === "interviewPrep") return { output: { items: Array.from({ length: 8 }, (_, i) => ({ slot: `Q${i + 1}`, question: "Tell me about it.", outline: [] })) }, usage: { inputTokens: 2000, outputTokens: 1000 }, finishReason: "stop" };
    return stand.generate(args);
  };
  const out: string[] = [];
  const err: string[] = [];
  const deps = (args: string[], e: Record<string, string | undefined>): HardDeps => ({ args, env: e, loadEnv: () => undefined, read: (p) => files.get(p) ?? null, write: (p, t) => void files.set(p, t), generate: () => inner, out: (t) => void out.push(t), err: (t) => void err.push(t), pairs });
  return { files, calls, deps, out, err, state: () => JSON.parse(files.get("local-data/cr105/state.json") ?? "{}") as { failed: Record<string, unknown> } };
}

describe("CR-105b: the whole runner with a CV that has a contact line", () => {
  const withContact: HardPair = { id: "H3", hard: "stand-in", cvLines: ["Jane Sample", "jane.sample@example.com | +49 30 0000000 | Berlin", ...CV_LINES], adText: AD_TEXT, key: [{ id: "K1", anchor: "Excel and SQL", expect: "met" }] };

  it("Q6: advice and interview prep are asked, and nothing fails with a 400", async () => {
    const w = world([withContact]);
    const code = await hardMain(w.deps([], { CR105_HARD_GO: "yes", OPENROUTER_API_KEY: "invented-key" }));
    expect(w.state().failed).toEqual({});
    expect(w.calls).toEqual(["cv", "cvfacts", "ad", "match", "gapPlan", "interviewPrep"]);
    expect(code).toBe(0);
  });

  it("Q7: --dry checks the request of every pair against the route's check and says so", async () => {
    const w = world(HARD_PAIRS);
    expect(await hardMain(w.deps(["--dry"], {}))).toBe(0);
    expect(w.out.join("")).toContain("Request check: 8 of 8 pairs pass the route's own check for both doors");
  });
});
