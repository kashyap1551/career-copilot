import { describe, expect, it } from "vitest";
import type { Detail } from "@/lib/v2/match1Errors";
import { causesByPair, evidenceAgreement, evidenceMisses, isEvidenceMiss } from "@/lib/v2/match2Analysis";

// CR-51 part B: the numbers of docs/v2/MATCH-2-ANALYSIS.md are counted by plain code over rows (pair, requirement id, type, statuses). No AI, no words from an ad or a CV.
//
// HAND-WORKED. Seven rows (pair, requirement, type, key, model), the cause of lib/v2/match1Errors.ts (first that fits), and whether "has evidence or none agrees" fails
// (the bar: met or partly on one side and anything else on the other):
//   P01 r1 tool        met       partly     -> met-vs-partly      evidence agrees (both have evidence)
//   P01 r2 tool        partly    missing    -> partly-vs-missing  evidence MISS (key has it, model not)
//   P01 r3 tool        missing   partly     -> key?               evidence MISS (model has it, key not)
//   P02 r1 experience  met       cant_tell  -> other              evidence MISS
//   P02 r2 experience  cant_tell cant_tell  -> agrees: no cause   evidence agrees (neither has evidence)
//   P02 r3 experience  met       none       -> not lined up: not compared, no cause, not in any count
//   P02 r4 tool        met       unconfirmed-> bad-citation       evidence MISS
// Compared: 6 (all but P02 r3). Evidence agrees: 2 of 6 (P01 r1, P02 r2). Misses: 4 (P01 r2, P01 r3, P02 r1, P02 r4), one in each of four causes.
// By pair: P01 {met-vs-partly 1, partly-vs-missing 1, key? 1}; P02 {other 1, bad-citation 1}.

const d = (pair: string, requirement: string, type: Detail["type"], key: Detail["key"], ai: Detail["ai"]): Detail => ({
  pair,
  requirement,
  group: "must",
  type,
  key,
  ai,
  asked: ai === "unconfirmed" ? "met" : ai === "none" ? "none" : ai,
  refused: ai === "unconfirmed" ? "no-line" : null,
  similarity: 1,
  gap: 0,
  cause: null,
  rule: null,
  keyLines: [],
  modelLines: [],
});
const rows: Detail[] = [
  d("P01", "r1", "tool", "met", "partly"),
  d("P01", "r2", "tool", "partly", "missing"),
  d("P01", "r3", "tool", "missing", "partly"),
  d("P02", "r1", "experience", "met", "cant_tell"),
  d("P02", "r2", "experience", "cant_tell", "cant_tell"),
  d("P02", "r3", "experience", "met", "none"),
  d("P02", "r4", "tool", "met", "unconfirmed"),
];

describe("the evidence bar, counted", () => {
  it("names the four misses and leaves the agreeing and the not-lined-up rows out", () => {
    expect(rows.map(isEvidenceMiss)).toEqual([false, true, true, true, false, false, true]);
    expect(evidenceMisses(rows).map((r) => `${r.pair} ${r.requirement}`)).toEqual(["P01 r2", "P01 r3", "P02 r1", "P02 r4"]);
  });
  it("counts 2 of 6 agreeing", () => {
    expect(evidenceAgreement(rows)).toEqual({ compared: 6, agree: 2 });
  });
});

describe("causes by pair", () => {
  it("counts each pair's disagreements by cause", () => {
    expect(causesByPair(rows)).toEqual({
      P01: { "met-vs-partly": 1, "partly-vs-missing": 1, "key?": 1 },
      P02: { other: 1, "bad-citation": 1 },
    });
  });
});
