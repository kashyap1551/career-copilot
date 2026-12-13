import { createHash } from "node:crypto";
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import type { Generate } from "@/lib/v2/callModel";
import { GAP_INSTRUCTIONS } from "@/lib/v2/market/gap";
import { APPROVED_GAP_HASH, gapRerunMain, type GapRerunDeps } from "@/scripts/market/gapRerunMain";
import type { Prepared } from "@/scripts/v2/day0Prepare";

// CR-88 Phase B: the gap plans again, through OpenRouter, with a stand-in for the AI and files in memory. No network, no settings file. An invented set: 1 ad, 2 invented CVs, 2 pairs with 1 ad each.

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
const ANSWER = { items: [{ requirement: "R1", heading: "4+ years of work experience", closest: null, project: null, notYet: "", plan: "" }] };
const saved = (data: unknown) => JSON.stringify({ usage: { inputTokens: 1, outputTokens: 1 }, seconds: 0, repaired: false, limits: {}, data });

function world(env: Record<string, string>, args: string[] = [], over: Partial<GapRerunDeps> = {}) {
  const files = new Map<string, string>();
  for (const [ad, pair] of [["s2-01", "S02"], ["s2-02", "S06"]]) {
    files.set(`local-data/cr87-b/sonnet/B/ad-${ad}.json`, saved(READING));
    files.set(`local-data/cr87-b/sonnet/B/match-${pair}.json`, saved(MATCHING));
    files.set(`local-data/cr87-b/extra/gap-${pair}.json`, saved({ items: [] })); // CR-87 asked about this pair
  }
  const asked: { model: string; system: string; prompt: string }[] = [];
  const out: string[] = [];
  let envLoads = 0;
  const generate: Generate = async ({ model, system, prompt }) => {
    asked.push({ model: model.id, system, prompt });
    return { output: ANSWER, usage: { inputTokens: 1000, outputTokens: 500 } };
  };
  const deps: GapRerunDeps = {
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
  return { deps, files, asked, generate, out: () => out.join(""), envLoads: () => envLoads };
}
const GO = { CR88_GAP_GO: "yes", OPENROUTER_API_KEY: "invented" };

describe("CR-88 B: the gap plans again", () => {
  it("R1: a dry run says which pairs, what they ask and what it would cost, and sends and loads nothing", async () => {
    const w = world({}, ["--dry"]);
    expect(await gapRerunMain(w.deps)).toBe(0);
    expect(w.asked).toEqual([]);
    expect(w.envLoads()).toBe(0);
    expect(w.out()).toContain("S02: R1 (missing; a length of time only)");
    expect(w.out()).toContain("$0.10");
    expect(w.out()).not.toContain("INVENTEDLINE");
    expect(w.out()).not.toContain("work experience");
  });
  it("R2: without the owner's go, without a key or with another model, nothing is sent", async () => {
    for (const env of [{}, { OPENROUTER_API_KEY: "invented" }, { CR88_GAP_GO: "yes" }, { ...GO, V2_MODEL: "another/model" }] as Record<string, string>[]) {
      const w = world(env);
      expect(await gapRerunMain(w.deps), JSON.stringify(env)).toBe(1);
      expect(w.asked).toEqual([]);
    }
  });
  it("R3: one call for each pair, on today's model; the answers and the page are kept; run again, nothing is asked twice", async () => {
    const w = world(GO);
    expect(await gapRerunMain(w.deps)).toBe(0);
    expect(w.asked.map((a) => [a.model, a.system === GAP_INSTRUCTIONS])).toEqual([["anthropic/claude-sonnet-5.5", true], ["anthropic/claude-sonnet-5.5", true]]);
    expect(w.files.has("local-data/cr88-b/gap-S02.json")).toBe(true);
    const page = w.files.get("private/cr88-gap-plans.md")!;
    expect(page).toContain("## S02");
    expect(page).toContain("My CV does not show the length of time this asks for.");
    expect(w.out()).toContain("Spent: $0.014"); // 2 x (1,000 in at $2 and 500 out at $10 a million)
    await gapRerunMain(w.deps);
    expect(w.asked).toHaveLength(2);
  });
  it("R4: it stops before the money cap would be passed", async () => {
    const w = world(GO, [], { capUsd: 0.001 });
    expect(await gapRerunMain(w.deps)).toBe(2);
    expect(w.asked).toEqual([]);
    expect(w.out()).toMatch(/cap/);
  });
  it("R5: a failed call stops the run, is not asked again, and counts as the most it could have cost", async () => {
    let calls = 0;
    const w = world(GO, [], {
      generate: () => async () => {
        calls += 1;
        throw new Error("the service's own words about INVENTEDLINE");
      },
    });
    expect(await gapRerunMain(w.deps)).toBe(2);
    expect(calls).toBe(1);
    expect(w.out()).not.toContain("INVENTEDLINE");
    expect(JSON.parse(w.files.get("local-data/cr88-b/state.json")!).spentMicro).toBeGreaterThan(40_000);
  });
  it("R6: it refuses if the instructions are not the ones written down for approval", async () => {
    expect(createHash("sha256").update(GAP_INSTRUCTIONS).digest("hex").slice(0, 10)).toBe(APPROVED_GAP_HASH);
    const words = fs.readFileSync("docs/market/WORDS-TO-APPROVE.md", "utf8");
    expect(words).toContain(APPROVED_GAP_HASH);
    expect(words).toContain(GAP_INSTRUCTIONS);
  });
});
