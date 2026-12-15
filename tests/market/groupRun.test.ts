import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Generate } from "@/lib/v2/callModel";
import { GROUP_INSTRUCTIONS } from "@/lib/v2/market/group";
import { APPROVED_GROUP_HASH, GROUP_ANSWER, GROUP_PAGE, groupRunMain, setAds, type GroupRunDeps } from "@/scripts/market/groupRunMain";

// CR-100 Phase B: the grouping run, with a stand-in for the AI and files in memory. No network, no settings file. Invented ad readings: 2 ads, 5 requirements that count as a skill.

const reading = (rows: [string, string, string][]) => JSON.stringify({ data: { requirements: rows.map(([group, type, summary]) => ({ group, type, summary, quote: `INVENTEDWORDS ${summary}` })) } });
const FILES: Record<string, string> = {
  "local-data/v2-set2/B/ad-s2-01.json": reading([["must", "tool", "SQL"], ["must", "quality", "Careful"], ["nice", "language", "French"]]),
  "local-data/v2-set2/B/ad-s2-02.json": reading([["must", "tool", "Excel"], ["task", "tool", "Do reports"], ["must", "experience", "Bookkeeping"], ["must", "tool", "Structured Query Language"]]),
  "private/market-label-items.json": JSON.stringify([
    { key: "s2-01:R1", type: "tool", summary: "SQL", quote: "q" },
    { key: "s2-01:R3", type: "language", summary: "French", quote: "q" },
    { key: "s2-02:R1", type: "tool", summary: "Excel", quote: "q" },
    { key: "s2-02:R3", type: "experience", summary: "Bookkeeping", quote: "INVENTEDWORDS Bookkeeping" },
    { key: "s2-02:R4", type: "tool", summary: "Structured Query Language", quote: "q" },
  ]),
  "private/market-labels.json": JSON.stringify({ "s2-01:R1": "SQL", "s2-01:R3": "French", "s2-02:R1": "Excel", "s2-02:R3": "Bookkeeping", "s2-02:R4": "SQL" }),
};
// numbers 1 to 5 in the order of the ads: s2-01 R1, R3; s2-02 R1, R3, R4
const ANSWER = { groups: [{ skill: "SQL", numbers: ["1", "5"] }, { skill: "French", numbers: ["2"] }, { skill: "Excel", numbers: ["3"] }, { skill: "Payroll", numbers: ["4"] }] };

function world(env: Record<string, string>, args: string[] = [], over: Partial<GroupRunDeps> = {}) {
  const files = new Map(Object.entries(FILES));
  const asked: { model: string; system: string; prompt: string; step?: string; max: number }[] = [];
  const out: string[] = [];
  let envLoads = 0;
  const generate: Generate = async ({ model, system, prompt, step, maxOutputTokens }) => {
    asked.push({ model: model.id, system, prompt, step, max: maxOutputTokens });
    return { output: ANSWER, usage: { inputTokens: 1000, outputTokens: 200 } };
  };
  const deps: GroupRunDeps = { args, env, loadEnv: () => void (envLoads += 1), read: (p) => files.get(p) ?? null, write: (p, t) => void files.set(p, t), generate: () => generate, out: (t) => void out.push(t), err: (t) => void out.push(t), ...over };
  return { deps, files, asked, out: () => out.join(""), envLoads: () => envLoads };
}
const GO = { CR100_GROUP_GO: "yes", OPENROUTER_API_KEY: "invented" };

describe("CR-100 B: the grouping run", () => {
  it("GR1: the instructions are the ones written down for approval", () => {
    expect(createHash("sha256").update(GROUP_INSTRUCTIONS).digest("hex").slice(0, 10)).toBe(APPROVED_GROUP_HASH);
  });
  it("GR2: the ads are read as the app would send them: only requirements that count as a skill, ids counting every requirement", () => {
    const ads = setAds((p) => FILES[p] ?? null, ["ad-s2-01.json", "ad-s2-02.json", "ad-s2-03.json"]);
    expect(ads.map((a) => [a.id, a.requirements.map((r) => r.id)])).toEqual([["s2-01", ["R1", "R3"]], ["s2-02", ["R1", "R3", "R4"]]]);
  });
  it("GR3: a dry run says what it would send and cost, and sends, loads and writes nothing", async () => {
    const w = world({}, ["--dry"]);
    expect(await groupRunMain(w.deps)).toBe(0);
    expect(w.asked).toEqual([]);
    expect(w.envLoads()).toBe(0);
    expect(w.out()).toContain("2 ads, 5 requirements");
    expect(w.out()).toContain(APPROVED_GROUP_HASH);
    expect(w.out()).toMatch(/no AI call/i);
    expect(w.files.has(GROUP_ANSWER)).toBe(false);
    expect(w.out()).not.toContain("INVENTEDWORDS");
  });
  it("GR4: a real run needs the owner's word, the labels, the key and the live model; otherwise nothing is sent", async () => {
    for (const [env, text] of [[{ OPENROUTER_API_KEY: "invented" }, "CR100_GROUP_GO=yes"], [{ CR100_GROUP_GO: "yes" }, "OPENROUTER_API_KEY"], [{ ...GO, V2_MODEL: "some/other" }, "another model"]] as const) {
      const w = world(env);
      expect(await groupRunMain(w.deps)).toBe(1);
      expect(w.out()).toContain(text);
      expect(w.asked).toEqual([]);
    }
    const noLabels = world(GO, [], { read: (p) => (p === "private/market-labels.json" ? null : (FILES[p] ?? null)) });
    expect(await groupRunMain(noLabels.deps)).toBe(1);
    expect(noLabels.asked).toEqual([]);
  });
  it("GR5: one request for all the ads, with the live model and the step's limit; the answer is saved, scored and printed without a requirement's words", async () => {
    const w = world(GO);
    expect(await groupRunMain(w.deps)).toBe(0);
    expect(w.asked).toHaveLength(1);
    expect(w.asked[0]).toMatchObject({ model: "anthropic/claude-sonnet-5.5", step: "skillGroup", max: 8000, system: GROUP_INSTRUCTIONS });
    expect(w.asked[0].prompt).toContain("Ad 2");
    expect(w.files.has(GROUP_ANSWER)).toBe(true);
    const printed = w.out();
    expect(printed).toContain("4 of 5 labelled requirements agree"); // Payroll is not the label Bookkeeping
    expect(printed).toContain("s2-02:R3: Bookkeeping / Payroll (another name)");
    expect(printed).toContain("Without s2-08:R15");
    expect(printed).not.toContain("INVENTEDWORDS");
    expect(w.files.get(GROUP_PAGE)).toContain("INVENTEDWORDS"); // the page for the reviewer holds the words, under private/
  });
  it("GR6: the cap stops it before the request; a second run does not ask again", async () => {
    const tiny = world(GO, [], { capUsd: 0.00001 });
    expect(await groupRunMain(tiny.deps)).toBe(2);
    expect(tiny.asked).toEqual([]);
    const w = world(GO);
    await groupRunMain(w.deps);
    await groupRunMain(w.deps);
    expect(w.asked).toHaveLength(1);
  });
  it("GR7: a request that fails stops the run, with none of the service's words, and is not repeated", async () => {
    const w = world(GO, [], {
      generate: () => async () => {
        throw new Error("INVENTEDWORDS from the service");
      },
    });
    expect(await groupRunMain(w.deps)).toBe(2);
    expect(w.out()).not.toContain("INVENTEDWORDS");
    expect(w.files.has(GROUP_ANSWER)).toBe(false);
  });
});
