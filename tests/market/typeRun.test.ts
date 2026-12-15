import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Generate } from "@/lib/v2/callModel";
import { TYPE_INSTRUCTIONS } from "@/lib/v2/market/typeGroup";
import { APPROVED_TYPE_HASH, setAds, SET_ITEMS, SET_LABELS, TYPE_ANSWER, TYPE_PAGE, typeRunMain, type TypeRunDeps } from "@/scripts/market/typeRunMain";

// CR-102 Phase B: the run, with a stand-in for the AI and files in memory. No network, no settings file. Invented readings: two ads.

const reading = (rows: [string, string, string][]) => JSON.stringify({ data: { requirements: rows.map(([group, type, summary]) => ({ group, type, summary, quote: `INVENTEDWORDS ${summary}` })) } });
const FILES: Record<string, string> = {
  "local-data/v2-day0c/D/ad-a1.json": reading([["must", "tool", "SQL"], ["must", "quality", "Careful"], ["nice", "language", "French"], ["task", "tool", "Do reports"]]),
  "local-data/v2-day0c/D/ad-a2.json": reading([["must", "tool", "Excel"], ["must", "education", "Bachelors degree"]]),
  [SET_ITEMS]: JSON.stringify([
    { key: "a1:R1", ad: "a1", type: "tool", summary: "SQL", quote: "INVENTEDWORDS SQL" },
    { key: "a1:R3", ad: "a1", type: "language", summary: "French", quote: "INVENTEDWORDS French" },
    { key: "a2:R1", ad: "a2", type: "tool", summary: "Excel", quote: "INVENTEDWORDS Excel" },
    { key: "a2:R2", ad: "a2", type: "education", summary: "Bachelors degree", quote: "INVENTEDWORDS Bachelors degree" },
  ]),
  [SET_LABELS]: JSON.stringify({ "a1:R1": { type: "skill", skill: "SQL" }, "a1:R3": { type: "language", skill: null }, "a2:R1": { type: "skill", skill: "Excel" }, "a2:R2": { type: "degree", skill: null } }),
};
// the lines sent, numbered: a1:R1=1, a1:R2=2, a1:R3=3 (a1:R4 is a task), a2:R1=4, a2:R2=5
const ANSWER = { types: { skill: ["1", "4"], years: [], degree: ["5"], language: ["3"], trait: ["2"], other: [] }, groups: [{ skill: "SQL", numbers: ["1"] }, { skill: "Excel", numbers: ["4"] }] };

function world(env: Record<string, string>, args: string[] = [], over: Partial<TypeRunDeps> = {}) {
  const files = new Map(Object.entries(FILES));
  const asked: { model: string; system: string; prompt: string; step?: string; max: number }[] = [];
  const out: string[] = [];
  let envLoads = 0;
  const generate: Generate = async ({ model, system, prompt, step, maxOutputTokens }) => {
    asked.push({ model: model.id, system, prompt, step, max: maxOutputTokens });
    return { output: ANSWER, usage: { inputTokens: 1000, outputTokens: 200 } };
  };
  const deps: TypeRunDeps = { args, env, loadEnv: () => void (envLoads += 1), read: (p) => files.get(p) ?? null, write: (p, t) => void files.set(p, t), generate: () => generate, out: (t) => void out.push(t), err: (t) => void out.push(t), ...over };
  return { deps, files, asked, out: () => out.join(""), envLoads: () => envLoads };
}
const GO = { CR102_TYPE_GO: "yes", OPENROUTER_API_KEY: "invented" };

describe("CR-102 B: the typing and grouping run", () => {
  it("TR1: the instruction is the one written down for approval", () => {
    expect(createHash("sha256").update(TYPE_INSTRUCTIONS).digest("hex").slice(0, 10)).toBe(APPROVED_TYPE_HASH);
  });
  it("TR2: the ads are read as the app would send them: every must-have and nice-to-have, ids counting every requirement", () => {
    expect(setAds((p) => FILES[p] ?? null, JSON.parse(FILES[SET_ITEMS])).map((a) => [a.id, a.requirements.map((r) => r.id)])).toEqual([["a1", ["R1", "R2", "R3"]], ["a2", ["R1", "R2"]]]);
  });
  it("TR3: a dry run says what it would send and cost, and sends, loads and writes nothing, even with no labels yet", async () => {
    const w = world({}, ["--dry"], { read: (p) => (p === SET_LABELS ? null : (FILES[p] ?? null)) });
    expect(await typeRunMain(w.deps)).toBe(0);
    expect(w.asked).toEqual([]);
    expect(w.envLoads()).toBe(0);
    expect(w.out()).toContain("2 ads, 5 lines sent");
    expect(w.out()).toContain("4 of them on your sheet");
    expect(w.out()).toContain(APPROVED_TYPE_HASH);
    expect(w.out()).toContain("not on this computer yet");
    expect(w.out()).toMatch(/no AI call/i);
    expect(w.files.has(TYPE_ANSWER)).toBe(false);
    expect(w.out()).not.toContain("INVENTEDWORDS");
  });
  it("TR4: a real run needs the owner's word, the labels, the key and the live model; otherwise nothing is sent", async () => {
    for (const [env, text] of [[{ OPENROUTER_API_KEY: "invented" }, "CR102_TYPE_GO=yes"], [{ CR102_TYPE_GO: "yes" }, "OPENROUTER_API_KEY"], [{ ...GO, V2_MODEL: "some/other" }, "another model"]] as const) {
      const w = world(env);
      expect(await typeRunMain(w.deps)).toBe(1);
      expect(w.out()).toContain(text);
      expect(w.asked).toEqual([]);
    }
    const noLabels = world(GO, [], { read: (p) => (p === SET_LABELS ? null : (FILES[p] ?? null)) });
    expect(await typeRunMain(noLabels.deps)).toBe(1);
    expect(noLabels.asked).toEqual([]);
    const noList = world(GO, [], { read: () => null });
    expect(await typeRunMain(noList.deps)).toBe(1);
    expect(noList.asked).toEqual([]);
  });
  it("TR5: one request for all the lines, with the live model and the step's limit; saved, scored and printed without a line's words", async () => {
    const w = world(GO);
    expect(await typeRunMain(w.deps)).toBe(0);
    expect(w.asked).toHaveLength(1);
    expect(w.asked[0]).toMatchObject({ model: "anthropic/claude-sonnet-5.5", step: "skillGroup", max: 8000, system: TYPE_INSTRUCTIONS });
    expect(w.asked[0].prompt).toContain("Ad 2");
    expect(w.files.has(TYPE_ANSWER)).toBe(true);
    const printed = w.out();
    expect(printed).toContain("T1 type right: 4 of 4 (bar 4): met.");
    expect(printed).toContain("T2 pairs agreement: 1 of 1 pairs (bar 85%): met.");
    expect(printed).toContain("T3 lines given a skill that you called not a skill: 0 (bar at most 2): met.");
    expect(printed).not.toContain("INVENTEDWORDS");
    expect(w.files.get(TYPE_PAGE)).not.toContain("Bachelors"); // nothing missed here, so the page holds no line
  });
  it("TR6: a miss goes on the page with its words, under private/, and is printed by key only", async () => {
    const wrong = { ...ANSWER, types: { ...ANSWER.types, degree: [], other: ["5"] } };
    const w = world(GO, [], { generate: () => async () => ({ output: wrong, usage: { inputTokens: 1000, outputTokens: 200 } }) });
    expect(await typeRunMain(w.deps)).toBe(0);
    expect(w.out()).toContain("a2:R2: degree / other");
    expect(w.out()).toContain("T1 type right: 3 of 4 (bar 4): NOT met.");
    expect(w.out()).not.toContain("INVENTEDWORDS");
    expect(w.files.get(TYPE_PAGE)).toContain("INVENTEDWORDS Bachelors degree");
  });
  it("TR7: the cap stops it before the request; a second run does not ask again", async () => {
    const tiny = world(GO, [], { capUsd: 0.00001 });
    expect(await typeRunMain(tiny.deps)).toBe(2);
    expect(tiny.asked).toEqual([]);
    const w = world(GO);
    await typeRunMain(w.deps);
    await typeRunMain(w.deps);
    expect(w.asked).toHaveLength(1);
  });
  it("TR8: a request that fails stops the run, with none of the service's words, and is not repeated", async () => {
    const w = world(GO, [], {
      generate: () => async () => {
        throw new Error("INVENTEDWORDS from the service");
      },
    });
    expect(await typeRunMain(w.deps)).toBe(2);
    expect(w.out()).not.toContain("INVENTEDWORDS");
    expect(w.files.has(TYPE_ANSWER)).toBe(false);
  });
});
