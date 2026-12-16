import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HardPair } from "@/fixtures/hard-cases/pairs";
import type { Generate } from "@/lib/v2/callModel";
import { hardMain, queue, RUN_CAP_USD, type HardDeps } from "@/scripts/hard/hardMain";
import { AD_TEXT, apiError, CV_LINES, standIn } from "../v2live/standIns";

// CR-105: the runner, with stand-ins for the AI service. No network, no settings file. Expected values worked BY HAND:
//   the four fit calls use 900+800+1100+1500 = 4,300 tokens in and 400+100+700+600 = 1,800 out: 4,300*2 + 1,800*10 = 26,600 microdollars (the stand-in's usage, standIns.ts).
//   advice (stand-in): 1,000 in and 500 out = 2,000 + 5,000 = 7,000. Interview prep (stand-in): 2,000 in and 1,000 out = 4,000 + 10,000 = 14,000. One pair, everything: 47,600 microdollars.
//   For the stand-in ad and CV: R1 met, R2 (German C1, the CV has B1) missing, R3 partly, R4 can't tell, R5 met by code: so advice is asked about R2 and R3, and interview prep about R1, R2, R3.

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => vi.unstubAllGlobals());

const pair = (id: string): HardPair => ({
  id,
  hard: "stand-in",
  cvLines: CV_LINES,
  adText: AD_TEXT,
  key: [
    { id: "K1", anchor: "Excel and SQL", expect: "met" },
    { id: "K2", anchor: "Fluent German (C1)", expect: "missing" },
    { id: "K3", anchor: "Experience leading a team of ten", expect: "partly" },
    { id: "K4", anchor: "A team player", expect: "cant_tell" },
  ],
});

const GAP_ANSWER = { items: [{ requirement: "R2", heading: "German at C1", closest: null, project: null, notYet: "used German at work", plan: "practise German" }] };
const prepAnswer = { items: Array.from({ length: 8 }, (_, i) => ({ slot: `Q${i + 1}`, question: "Tell me about it.", outline: [] })) };

function world(opts: { fail?: Partial<Record<string, unknown>>; bad?: Partial<Record<string, number>> } = {}) {
  const files = new Map<string, string>();
  const calls: string[] = [];
  const stand = standIn();
  const bad = { ...opts.bad };
  const inner: Generate = async (args) => {
    const step = args.step ?? "none";
    calls.push(step);
    if (opts.fail?.[step] !== undefined) throw opts.fail[step];
    if ((bad[step] ?? 0) > 0) {
      bad[step]! -= 1;
      return { output: { nonsense: true }, usage: { inputTokens: 10, outputTokens: 10 } };
    }
    if (step === "gapPlan") return { output: GAP_ANSWER, usage: { inputTokens: 1000, outputTokens: 500 }, finishReason: "stop" };
    if (step === "interviewPrep") return { output: prepAnswer, usage: { inputTokens: 2000, outputTokens: 1000 }, finishReason: "stop" };
    return stand.generate(args);
  };
  let loaded = 0;
  let made = 0;
  const out: string[] = [];
  const err: string[] = [];
  const deps = (args: string[], env: Record<string, string | undefined>, pairs: HardPair[] = [pair("H3")], capUsd?: number): HardDeps => ({
    args,
    env,
    loadEnv: () => void (loaded += 1),
    read: (p) => files.get(p) ?? null,
    write: (p, t) => void files.set(p, t),
    generate: () => (made++, inner),
    out: (t) => void out.push(t),
    err: (t) => void err.push(t),
    pairs,
    capUsd,
  });
  return { files, calls, deps, out, err, loaded: () => loaded, made: () => made, state: () => JSON.parse(files.get("local-data/cr105/state.json") ?? "{}") as { spentMicro: number; failed: Record<string, { kind: string; message: string }>; stopped: string | null } };
}
const GO = { CR105_HARD_GO: "yes", OPENROUTER_API_KEY: "invented-key" };

describe("CR-105: the runner", () => {
  it("R1: --dry shows the queue and the most it can cost; no call, no settings read, nothing written", async () => {
    const w = world();
    expect(await hardMain(w.deps(["--dry"], {}))).toBe(0);
    expect(w.out.join("")).toContain("Dry run: no AI call, no settings file read, no network.");
    expect(w.out.join("")).toContain("H3");
    expect([w.made(), w.loaded(), w.calls.length, w.files.size]).toEqual([0, 0, 0, 0]);
  });

  it("R2: a real run needs the owner's word; without it nothing is read, made or sent", async () => {
    const w = world();
    expect(await hardMain(w.deps([], { OPENROUTER_API_KEY: "invented-key" }))).toBe(1);
    expect(w.err.join("")).toContain("CR105_HARD_GO=yes");
    expect([w.made(), w.loaded(), w.calls.length, w.files.size]).toEqual([0, 0, 0, 0]);
  });

  it("R3: with the word but no key, or another model, nothing is sent", async () => {
    const a = world();
    expect(await hardMain(a.deps([], { CR105_HARD_GO: "yes" }))).toBe(1);
    expect(a.err.join("")).toContain("OPENROUTER_API_KEY is not set");
    const b = world();
    expect(await hardMain(b.deps([], { ...GO, V2_MODEL: "some/other-model" }))).toBe(1);
    const c = world();
    expect(await hardMain(c.deps([], { ...GO, AI_PROVIDER: "anthropic" }))).toBe(1);
    expect([a.calls.length, b.calls.length, c.calls.length]).toEqual([0, 0, 0]);
  });

  it("R4: one pair, everything: 6 requests (4 fit, 1 advice, 1 interview prep), 47,600 microdollars, the result page and the blind sheet are written", async () => {
    const w = world();
    expect(await hardMain(w.deps([], GO))).toBe(0);
    expect(w.loaded()).toBe(1);
    expect(w.calls).toEqual(["cv", "cvfacts", "ad", "match", "gapPlan", "interviewPrep"]);
    expect(w.state().spentMicro).toBe(47_600);
    const page = w.files.get("private/cr105-result.md")!;
    expect(page).toContain("Pairs whose fit check ran: 1 of 1");
    expect(page).toContain("Advice ran for 1 pairs");
    expect(page).toContain("waiting for the reviewer");
    expect(page).toContain("- none");
    const sheet = w.files.get("private/cr105-rating-sheet.md")!;
    expect(sheet).toContain("## H3");
    expect(sheet).toContain("A. Does a sentence claim more than its CV line says?");
    expect(sheet).toContain("A. Does a point claim more than its CV line says?");
    expect(sheet).not.toMatch(/anthropic|model|\$\d|microdollar|rejected|dropped/i); // blind: no model, no money, no counts of what was left out
  });

  it("R5: the same command again uses the saved answers: no new request, the same total", async () => {
    const w = world();
    await hardMain(w.deps([], GO));
    const calls = w.calls.length;
    expect(await hardMain(w.deps([], GO))).toBe(0);
    expect(w.calls.length).toBe(calls);
    expect(w.state().spentMicro).toBe(47_600);
  });

  it("R6: the cap: a request that could pass it is not sent; the total never passes the cap; the run says where it stopped", async () => {
    const w = world();
    expect(await hardMain(w.deps([], GO, [pair("H3")], 0.03))).toBe(2); // the first request alone could cost $0.065
    expect(w.calls).toEqual([]);
    expect(w.state().spentMicro).toBe(0);
    expect(w.state().stopped).toContain("cap");
    const m = world();
    expect(await hardMain(m.deps([], GO, [pair("H3"), pair("H7")], 0.08))).toBe(2);
    expect(m.state().spentMicro).toBeLessThanOrEqual(80_000);
    expect(m.calls.length).toBeLessThan(12);
    expect(m.files.get("private/cr105-result.md")).toContain("The run stopped:");
  });

  it("R7: the cap is $0.50 and the queue is the fit checks first, then advice and prep, each in the order the round names", () => {
    expect(RUN_CAP_USD).toBe(0.5);
    const ids = ["H1", "H2", "H3", "H4", "H5", "H6", "H7", "H8"];
    expect(queue(ids.map(pair)).map((u) => `${u.kind}-${u.pair}`)).toEqual([
      ...["H3", "H7", "H1", "H6", "H8", "H4", "H5", "H2"].map((i) => `fit-${i}`),
      ...["H3", "H7", "H1", "H4", "H6", "H8", "H2", "H5"].flatMap((i) => [`advice-${i}`, `interview-${i}`]),
    ]);
  });

  it("R8: a busy service stops the run at once, is written down with the app's own sentence, and is not asked again by itself", async () => {
    const w = world({ fail: { ad: apiError(429) } });
    expect(await hardMain(w.deps([], GO, [pair("H3"), pair("H7")]))).toBe(2);
    expect(w.calls.filter((c) => c === "ad")).toHaveLength(1);
    expect(w.calls.filter((c) => c === "cv")).toHaveLength(1); // the second pair was never started
    expect(w.state().failed["fit-H3"].message).toBe("The AI service is busy right now. Please try again in a minute.");
    expect(w.files.get("private/cr105-result.md")).toContain("fit-H3: The AI service is busy right now.");
    // the same command again: H3 is not asked again (only --retry-failed does that); the run goes on to H7, which was never asked, and stops there the same way: 3 more requests (cv, cvfacts, ad)
    const before = w.calls.length;
    await hardMain(w.deps([], GO, [pair("H3"), pair("H7")]));
    expect(w.calls.length).toBe(before + 3);
    expect(Object.keys(w.state().failed).sort()).toEqual(["fit-H3", "fit-H7"]);
    // and a third time with nothing left to ask: nothing is sent
    await hardMain(w.deps([], GO, [pair("H3"), pair("H7")]));
    expect(w.calls.length).toBe(before + 3);
  });

  it("R9: --retry-failed asks again for the failed piece only (the CV readings are reused)", async () => {
    const w = world({ fail: { ad: apiError(429) } });
    await hardMain(w.deps([], GO));
    const first = w.calls.length; // cv, cvfacts, ad
    const again = world();
    again.files.clear();
    for (const [k, v] of w.files) again.files.set(k, v);
    expect(await hardMain(again.deps(["--retry-failed"], GO))).toBe(0);
    expect(first).toBe(3);
    expect(again.calls).toEqual(["ad", "match", "gapPlan", "interviewPrep"]);
    expect(again.state().failed).toEqual({});
  });

  it("R10: a wrong shape is one pair's trouble: it is written down, the run goes on to the next pair, and a retry does not replay the bad answer", async () => {
    const w = world({ bad: { ad: 1 } });
    expect(await hardMain(w.deps([], GO, [pair("H3"), pair("H7")]))).toBe(2);
    expect(w.state().failed["fit-H3"].message).toBe("The AI answered, but not in the expected shape. Please try again.");
    expect(w.files.has("local-data/cr105/fit-H7.json")).toBe(true);
    const callsBefore = w.calls.filter((c) => c === "ad").length;
    expect(await hardMain(w.deps(["--retry-failed"], GO, [pair("H3"), pair("H7")]))).toBe(0);
    expect(w.calls.filter((c) => c === "ad").length).toBe(callsBefore + 1); // the bad answer was asked for again, not replayed from the saved file
    expect(w.state().failed).toEqual({});
  });

  it("R11: every piece with no answer is written down with a sentence of cause (never empty, never 'error')", async () => {
    for (const fail of [{ ad: apiError(402) }, { ad: apiError(429) }, { ad: apiError(500) }, { ad: new Error("fetch failed") }]) {
      const w = world({ fail });
      await hardMain(w.deps([], GO));
      const f = w.state().failed["fit-H3"];
      expect(f.message.length).toBeGreaterThan(20);
      expect(f.message).not.toMatch(/^error$|something went wrong/i);
    }
  });
});
