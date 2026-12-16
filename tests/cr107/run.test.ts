import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Generate } from "@/lib/v2/callModel";
import { INTERVIEW_INSTRUCTIONS } from "@/lib/v2/interview/plan";
import { CR107_RUN, phaseBMain, type PhaseBDeps } from "@/scripts/interview/phaseBMain";
import type { Prepared } from "@/scripts/v2/day0Prepare";

// CR-107: the three earlier interview pairs once more with the new instruction, through the same run as CR-94 but with its own go-word, folder, pages and cap (US$0.30). A stand-in for the AI and files in memory: no network,
// no settings file. Expected values by hand: one request a pair, each 1,000 tokens in and 500 out: 1,000*2 + 500*10 = 7,000 microdollars, two pairs $0.014 (the stand-in world is the one of tests/interview/phaseB.test.ts).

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
  return { deps, files, asked, out: () => out.join(""), err: () => out.join(""), envLoads: () => envLoads };
}

const GO = { CR107_INTERVIEW_GO: "yes", OPENROUTER_API_KEY: "invented" };

describe("CR-107: the run the owner types", () => {
  it("T1: --dry names CR-107 and the new instruction's hash, sends and loads nothing", async () => {
    const w = world({}, ["--dry"]);
    expect(await phaseBMain(w.deps, CR107_RUN)).toBe(0);
    expect(w.out()).toContain("CR-107 interview prep: 2 requests");
    expect(w.out()).toContain("d748a5f7ec");
    expect(w.out()).toContain("The run stops before $0.30 would be passed");
    expect([w.asked.length, w.envLoads()]).toEqual([0, 0]);
  });
  it("T2: CR-94's yes is not this run's; only CR107_INTERVIEW_GO=yes starts it", async () => {
    const a = world({ OPENROUTER_API_KEY: "invented", CR94_INTERVIEW_GO: "yes" });
    expect(await phaseBMain(a.deps, CR107_RUN)).toBe(1);
    expect(a.err()).toContain("CR107_INTERVIEW_GO=yes");
    expect([a.asked.length, a.envLoads()]).toEqual([0, 0]);
  });
  it("T3: one request a pair, with the NEW instruction; its own folder and pages; $0.014 of the $0.30 cap; nothing under CR-94's names", async () => {
    const w = world(GO);
    expect(await phaseBMain(w.deps, CR107_RUN)).toBe(0);
    expect(w.asked).toHaveLength(2);
    expect(w.asked[0].system).toBe(INTERVIEW_INSTRUCTIONS);
    expect(w.asked[0].system).toContain("Talk about how you prioritised features (RICE, MoSCoW)");
    expect(createHash("sha256").update(w.asked[0].system).digest("hex").slice(0, 10)).toBe("d748a5f7ec");
    expect(w.out()).toContain("Spent: $0.014 of the $0.30 cap. 2 of 2 pairs in private/cr107-interview.md; to rate blind, private/cr107-rating-sheet.md.");
    expect([...w.files.keys()].filter((k) => /cr94/.test(k) && !k.includes("cr87"))).toEqual([]);
    expect(w.files.has("local-data/cr107/state.json")).toBe(true);
    expect(w.files.has("local-data/cr107/interview-S02.json")).toBe(true);
    expect(w.files.get("private/cr107-interview.md")).toContain("(CR-107)");
  });
  it("T4: the run stops before the cap, and a run again asks nothing twice", async () => {
    const small = world(GO, [], { capUsd: 0.001 });
    expect(await phaseBMain(small.deps, CR107_RUN)).toBe(2);
    expect(small.asked).toEqual([]);
    const w = world(GO);
    await phaseBMain(w.deps, CR107_RUN);
    await phaseBMain(w.deps, CR107_RUN);
    expect(w.asked).toHaveLength(2);
  });
});
