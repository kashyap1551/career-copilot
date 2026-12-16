import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HardPair } from "@/fixtures/hard-cases/pairs";
import type { Generate } from "@/lib/v2/callModel";
import { CR105B_RUN, hardMain, type HardDeps, type RunConfig } from "@/scripts/hard/hardMain";
import { AD_TEXT, CV_LINES, standIn } from "../v2live/standIns";

// CR-105b: the cheap rerun (`npm run hard:prep`): only advice and interview prep, from the first run's saved fit checks, cap US$0.25, its own go word, folder, money total and pages. Stand-ins for the AI; no
// network, no settings file. Expected values BY HAND: advice (stand-in) 1,000 in + 500 out = 7,000 microdollars, interview prep 2,000 in + 1,000 out = 14,000 (as in run.test.ts), so one pair is 21,000.

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => vi.unstubAllGlobals());

const H3: HardPair = {
  id: "H3",
  hard: "stand-in",
  cvLines: ["Jane Sample", "jane.sample@example.com | +49 30 0000000 | Berlin", ...CV_LINES],
  adText: AD_TEXT,
  key: [{ id: "K1", anchor: "Excel and SQL", expect: "met" }],
};
const FIRST = { CR105_HARD_GO: "yes", OPENROUTER_API_KEY: "invented-key" };
const SECOND = { CR105B_HARD_GO: "yes", OPENROUTER_API_KEY: "invented-key" };

function world() {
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
  let made = 0;
  let loaded = 0;
  const deps = (args: string[], env: Record<string, string | undefined>, run?: RunConfig, capUsd?: number): HardDeps => ({
    args,
    env,
    loadEnv: () => void (loaded += 1),
    read: (p) => files.get(p) ?? null,
    write: (p, t) => void files.set(p, t),
    generate: () => (made++, inner),
    out: (t) => void out.push(t),
    err: (t) => void err.push(t),
    pairs: [H3],
    run,
    capUsd,
  });
  // the owner's situation: the first run did its fit check (and spent money), and its advice and interview calls were refused
  async function firstRun() {
    await hardMain(deps([], FIRST));
    for (const k of [...files.keys()]) if (k.startsWith("local-data/cr105/advice-") || k.startsWith("local-data/cr105/interview-") || k.includes("/calls/advice-") || k.includes("/calls/interview-")) files.delete(k);
    files.set("local-data/cr105/state.json", JSON.stringify({ spentMicro: 393_342, failed: { "advice-H3": { kind: "status 400", message: "Advice for the gaps could not read that request." } }, stopped: null }));
    calls.length = 0;
  }
  const state = (path: string) => JSON.parse(files.get(path) ?? "{}") as { spentMicro?: number; failed?: Record<string, unknown> };
  return { files, calls, deps, out, err, firstRun, state, made: () => made, loaded: () => loaded };
}

describe("CR-105b: the cheap rerun", () => {
  it("P1: it is advice and interview prep only, cap US$0.25, its own folder, pages and go word", () => {
    expect(CR105B_RUN).toMatchObject({ capUsd: 0.25, skipFit: true, dir: "local-data/cr105b", fitDir: "local-data/cr105", go: "CR105B_HARD_GO", resultPage: "private/cr105b-result.md", ratingSheet: "private/cr105b-rating-sheet.md" });
  });

  it("P2: --dry says so, shows the cap, counts the saved fit checks, calls nothing and writes nothing", async () => {
    const w = world();
    await w.firstRun();
    const before = new Map(w.files);
    const [made, loaded] = [w.made(), w.loaded()]; // the first run, which set the stage, made one AI client and loaded the settings once
    expect(await hardMain(w.deps(["--dry"], {}, CR105B_RUN))).toBe(0);
    const text = w.out.join("");
    expect(text).toContain("CR-105b hard cases");
    expect(text).toContain("advice and interview prep only");
    expect(text).toContain("No fit check is asked");
    expect(text).toContain("(1 of 1 found in local-data/cr105)");
    expect(text).toContain("$0.25 cap");
    expect(text).toContain("Request check: 1 of 1 pairs pass");
    expect([w.calls.length, w.made() - made, w.loaded() - loaded]).toEqual([0, 0, 0]);
    expect(w.files).toEqual(before);
  });

  it("P3: the first run's go word does not start it; its own does", async () => {
    const w = world();
    await w.firstRun();
    const [made, loaded] = [w.made(), w.loaded()];
    expect(await hardMain(w.deps([], FIRST, CR105B_RUN))).toBe(1);
    expect(w.err.join("")).toContain("CR105B_HARD_GO=yes");
    expect([w.calls.length, w.made() - made, w.loaded() - loaded]).toEqual([0, 0, 0]);
    expect(await hardMain(w.deps([], SECOND, CR105B_RUN))).toBe(0);
  });

  it("P4: it asks only advice and interview prep (no fit check), costs 21,000 microdollars for one pair, and the first run's $0.393 does not count against it", async () => {
    const w = world();
    await w.firstRun();
    expect(await hardMain(w.deps([], SECOND, CR105B_RUN))).toBe(0);
    expect(w.calls).toEqual(["gapPlan", "interviewPrep"]);
    expect(w.state("local-data/cr105b/state.json")).toMatchObject({ spentMicro: 21_000, failed: {} });
  });

  it("P5: it writes only in its own folder and pages: nothing of the first run is changed", async () => {
    const w = world();
    await w.firstRun();
    const first = new Map([...w.files].filter(([k]) => k.startsWith("local-data/cr105/") || k === "private/cr105-result.md" || k === "private/cr105-rating-sheet.md"));
    await hardMain(w.deps([], SECOND, CR105B_RUN));
    for (const [k, v] of first) expect(w.files.get(k), k).toBe(v);
    const added = [...w.files.keys()].filter((k) => !first.has(k)).sort();
    expect(added.every((k) => k.startsWith("local-data/cr105b/") || k === "private/cr105b-result.md" || k === "private/cr105b-rating-sheet.md")).toBe(true);
    expect(w.files.get("private/cr105b-rating-sheet.md")).toContain("## H3");
    expect(w.files.get("private/cr105b-result.md")).toContain("# CR-105b result");
    expect(w.files.get("private/cr105b-result.md")).toContain("this run asked for none");
  });

  it("P6: a pair with no saved fit check is not asked, and the page says so", async () => {
    const w = world();
    expect(await hardMain(w.deps([], SECOND, CR105B_RUN))).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.files.get("private/cr105b-result.md")).toContain("Pairs with no fit check: H3.");
  });

  it("P7: the cap holds: with US$0.01 nothing is sent", async () => {
    const w = world();
    await w.firstRun();
    expect(await hardMain(w.deps([], SECOND, CR105B_RUN, 0.01))).toBe(2);
    expect(w.calls).toEqual([]);
  });
});
