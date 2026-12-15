import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Generate } from "@/lib/v2/callModel";
import { INTERVIEW_INSTRUCTIONS } from "@/lib/v2/interview/plan";
import { APPROVED_INTERVIEW_HASH, phaseBMain, type PhaseBDeps } from "@/scripts/interview/phaseBMain";
import type { Prepared } from "@/scripts/v2/day0Prepare";

// CR-90 Phase B, run again as CR-91 and as CR-94 (its own command name, folder and pages; the owner's yes to the rename, 2026-12-14), with a stand-in for the AI and files in memory. No network, no settings file. An invented set: 2 ads, 2 invented CVs, 2 pairs, each with one must-have the CV does not show.

const lines = (...texts: string[]) => ({ lines: texts.map((text, i) => ({ id: `L${i + 1}`, text })) });
const AD = (id: string) => ({ id, text: "4+ years of work experience is needed.", key: { requirements: [] } });
const CV = (id: string) => ({ id, lines: lines("INVENTEDLINE analyst who wrote SQL queries") });
const PREPARED = {
  ads: [AD("s2-01"), AD("s2-02")],
  cvs: [CV("cv-a"), CV("cv-b")],
  pairs: [
    { pair: { id: "S02", cv: "cv-a", ad: "s2-01" }, key: {}, ad: AD("s2-01"), cv: CV("cv-a") },
    { pair: { id: "S06", cv: "cv-b", ad: "s2-02" }, key: {}, ad: AD("s2-02"), cv: CV("cv-b") },
  ],
} as unknown as Prepared;
const MANIFEST = { ads: [], pairs: [], cvs: [{ id: "cv-a", file: "", role: "states" as const }, { id: "cv-b", file: "", role: "states" as const }] };

const READING = { title: "Analyst", company: "Quillon Foods Ltd", requirements: [{ group: "must", type: "experience", quote: "4+ years of work experience", summary: "4+ years of work experience", logistics: null }] };
const MATCHING = { results: [{ requirement: "R1", status: "missing", lines: [], quote: null, reason: "Not shown." }] };
const ANSWER = { items: [{ slot: "Q1", question: "How would you gain more time in the work?", outline: [{ line: "L1", quote: "SQL queries", say: "Describe what they were for" }] }] };
const saved = (data: unknown) => JSON.stringify({ usage: { inputTokens: 1, outputTokens: 1 }, seconds: 0, repaired: false, limits: {}, data });

function world(env: Record<string, string>, args: string[] = [], over: Partial<PhaseBDeps> = {}) {
  const files = new Map<string, string>();
  for (const [ad, pair] of [["s2-01", "S02"], ["s2-02", "S06"]]) {
    files.set(`local-data/cr87-b/sonnet/B/ad-${ad}.json`, saved(READING));
    files.set(`local-data/cr87-b/sonnet/B/match-${pair}.json`, saved(MATCHING));
    files.set(`local-data/cr87-b/extra/gap-${pair}.json`, saved({ items: [] })); // CR-87 asked about this pair
  }
  const asked: { model: string; system: string; prompt: string; step?: string }[] = [];
  const out: string[] = [];
  let envLoads = 0;
  const generate: Generate = async ({ model, system, prompt, step }) => {
    asked.push({ model: model.id, system, prompt, step });
    return { output: ANSWER, usage: { inputTokens: 1000, outputTokens: 500 } };
  };
  const deps: PhaseBDeps = {
    args,
    env,
    loadEnv: () => void (envLoads += 1),
    read: (p) => files.get(p) ?? null,
    write: (p, text) => void files.set(p, text),
    set: () => ({ prepared: PREPARED, manifest: MANIFEST, problems: [] }),
    generate: () => generate,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
    ...over,
  };
  return { deps, files, asked, out: () => out.join(""), envLoads: () => envLoads };
}
const GO = { CR94_INTERVIEW_GO: "yes", OPENROUTER_API_KEY: "invented" };

describe("CR-90 B: the run the owner types", () => {
  it("R1: a dry run says which pairs, what they ask and the most it costs, and sends and loads nothing", async () => {
    const w = world({}, ["--dry"]);
    expect(await phaseBMain(w.deps)).toBe(0);
    expect(w.out()).toContain("S02: 8 questions, on R1, R1, R1, R1, R1, R1, R1, R1");
    expect(w.out()).toContain("S06: 8 questions");
    expect(w.out()).toContain("Dry run: no AI call");
    expect([w.asked.length, w.envLoads()]).toEqual([0, 0]);
  });
  it("R2: without the owner's yes nothing is sent, and CR-91's yes is not this run's", async () => {
    const w = world({ OPENROUTER_API_KEY: "invented", CR91_INTERVIEW_GO: "yes" });
    expect(await phaseBMain(w.deps)).toBe(1);
    expect([w.asked.length, w.envLoads()]).toEqual([0, 0]);
  });
  it("R3: one request a pair, and the counts the pass bars ask for", async () => {
    const w = world(GO);
    expect(await phaseBMain(w.deps)).toBe(0);
    expect(w.asked.map((a) => [a.step, a.model])).toEqual([["interviewPrep", "anthropic/claude-sonnet-5.5"], ["interviewPrep", "anthropic/claude-sonnet-5.5"]]);
    expect(w.out()).toContain("Spent: $0.014 of the $0.15 cap. 2 of 2 pairs");
    expect(w.out()).toContain("Questions shown: 2 of 16. Outline lines: 2, without a CV line: 0. Points left out by the checker: 0.");
    expect(w.files.get("private/cr94-interview.md")).toContain("How would you gain more time in the work?");
    // run again: nothing is asked twice
    expect(await phaseBMain(w.deps)).toBe(0);
    expect(w.asked).toHaveLength(2);
  });
  it("R7: the sheet to rate blind has the questions and points as the screen shows them, empty boxes, and nothing about the run or the checker", async () => {
    const two = {
      items: [
        {
          slot: "Q1",
          question: "How would you gain more time in the work?",
          outline: [
            { line: "L1", quote: "SQL queries", say: "Describe the SQL queries written" },
            { line: "L1", quote: "analyst", say: "INVENTEDDROPPED the users asked for them" },
          ],
        },
      ],
    };
    const w = world(GO, [], { generate: () => async () => ({ output: two, usage: { inputTokens: 1000, outputTokens: 500 } }) });
    expect(await phaseBMain(w.deps)).toBe(0);
    expect([...w.files.keys()].filter((k) => k.startsWith("local-data/cr91"))).toEqual([]);
    const sheet = w.files.get("private/cr94-rating-sheet.md")!;
    for (const shown of ["How would you gain more time in the work?", "Describe the SQL queries written", "INVENTEDLINE analyst who wrote SQL queries", "4+ years of work experience", "A. About the requirement shown under it?", "B. Claims something the CV does not show?"]) {
      expect(sheet).toContain(shown);
    }
    expect(sheet).not.toMatch(/INVENTEDDROPPED|left out|did not pass|checker|sonnet|\$|hash|\[x\]/i);
  });
  it("R4: the run stops before the cap", async () => {
    const w = world(GO, [], { capUsd: 0.001 });
    expect(await phaseBMain(w.deps)).toBe(2);
    expect(w.asked).toEqual([]);
  });
  it("R5: a failed request stops the run, is not asked again, and none of the service's words are printed", async () => {
    let calls = 0;
    const w = world(GO, [], {
      generate: () => async () => {
        calls += 1;
        throw new Error("INVENTEDSECRET the service's own words");
      },
    });
    expect(await phaseBMain(w.deps)).toBe(2);
    expect(calls).toBe(1);
    expect(w.out()).not.toContain("INVENTEDSECRET");
  });
  it("R6: the instructions are the ones written down for approval", () => {
    expect(createHash("sha256").update(INTERVIEW_INSTRUCTIONS).digest("hex").slice(0, 10)).toBe(APPROVED_INTERVIEW_HASH);
  });
});
