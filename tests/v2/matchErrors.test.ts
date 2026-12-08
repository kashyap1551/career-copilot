import { describe, expect, it } from "vitest";
import type { CheckedRequirement, CheckedResult } from "@/lib/v2/check";
import { parseAdKey, parsePairKey } from "@/lib/v2/keys";
import { causeCounts, confusion, gapOf, largest, matchRows, type MatchRow } from "@/lib/v2/matchErrors";

// CR-47 part A: the error analysis of saved matchings, worked out by hand on one small invented case.
//
// THE KEY (ad t-1): r1 must tool "strong Excel"; r2 must language "fluent German"; r3 nice tool "SAP"; r4 task experience "place orders with suppliers";
//  r5 must quality "careful and structured"; r6 must education "degree in business".
// THE PAIR KEY: r1 met L2; r2 partly L3; r3 missing; r4 met L5; r5 cant_tell; r6 missing.
// THE AI'S READING has R1 to R5 (the same words and types); nothing fits r6, so r6 is NOT ALIGNED.
// THE AI'S RESULTS (after the check): R1 met; R2 cant_tell; R3 asked met but refused -> unconfirmed; R4 partly; R5 met.
//  Rows: 6. Aligned: 5. Agree: r1 only. Disagree: r2, r3, r4, r5 (4). Not aligned: r6 (1).
//  Causes: r2 = "can't tell" for a non-quality type; r3 = a refused citation; r4 = met against partly; r5 = other (a quality the key leaves open, the AI says met);
//  r6 = not aligned.
//  Gaps: r2 partly against cant_tell = 1; r3 missing against unconfirmed = 2; r4 met against partly = 1; r5 cant_tell against met = 2.
//  Largest first: gap 2 before gap 1; inside a gap a must before a nice before a task: r5 (must, 2), r3 (nice, 2), r2 (must, 1), r4 (task, 1).

const KEY = parseAdKey(`ad: t-1
lang: en
kind: junior-product
read: x
m|tool|strong Excel
m|language|fluent German
n|tool|SAP
t|experience|place orders with suppliers
m|quality|careful and structured
m|education|degree in business
`);
const PAIR = parsePairKey("pair: P1\ncv: dev\nad: t-1\nr1 met L2\nr2 partly L3\nr3 missing\nr4 met L5\nr5 cant_tell\nr6 missing\n", KEY);
const req = (id: string, group: CheckedRequirement["group"], type: CheckedRequirement["type"], quote: string): CheckedRequirement => ({ id, group, type, quote, summary: "s", inAd: true });
const READ: CheckedRequirement[] = [
  req("R1", "must", "tool", "strong Excel"),
  req("R2", "must", "language", "fluent German"),
  req("R3", "nice", "tool", "SAP"),
  req("R4", "task", "experience", "place orders with suppliers"),
  req("R5", "must", "quality", "careful and structured"),
];
const res = (requirement: string, asked: CheckedResult["asked"], status: CheckedResult["status"], refused: CheckedResult["refused"] = null): CheckedResult => ({ requirement, asked, status, refused, lines: [] });
const RESULTS: CheckedResult[] = [res("R1", "met", "met"), res("R2", "cant_tell", "cant_tell"), res("R3", "met", "unconfirmed", "quote-not-in-line"), res("R4", "partly", "partly"), res("R5", "met", "met")];

describe("CR-47 error analysis of one matching", () => {
  const rows = matchRows(PAIR, KEY, READ, RESULTS);

  it("ME1: one row for every key requirement, with the key's status and the AI's status after the check ('none' when nothing fits)", () => {
    expect(rows.map((r) => [r.requirement, r.type, r.key, r.ai])).toEqual([
      ["r1", "tool", "met", "met"],
      ["r2", "language", "partly", "cant_tell"],
      ["r3", "tool", "missing", "unconfirmed"],
      ["r4", "experience", "met", "partly"],
      ["r5", "quality", "cant_tell", "met"],
      ["r6", "education", "missing", "none"],
    ]);
    expect(rows.every((r) => r.pair === "P1")).toBe(true);
  });

  it("ME2: the cause of each disagreement, by hand", () => {
    expect(rows.map((r) => [r.requirement, r.cause])).toEqual([
      ["r1", null],
      ["r2", "cant-tell-non-quality"],
      ["r3", "bad-citation"],
      ["r4", "met-vs-partly"],
      ["r5", "other"],
      ["r6", "not-aligned"],
    ]);
    expect(causeCounts(rows)).toEqual({ "cant-tell-non-quality": 1, "met-vs-partly": 1, "not-aligned": 1, "bad-citation": 1, other: 1 });
  });

  it("ME3: the gap between two statuses", () => {
    expect(gapOf("met", "missing")).toBe(2);
    expect(gapOf("missing", "met")).toBe(2);
    expect(gapOf("met", "partly")).toBe(1);
    expect(gapOf("partly", "missing")).toBe(1);
    expect(gapOf("met", "cant_tell")).toBe(2);
    expect(gapOf("missing", "unconfirmed")).toBe(2);
    expect(gapOf("partly", "cant_tell")).toBe(1);
    expect(gapOf("cant_tell", "met")).toBe(2);
    expect(gapOf("cant_tell", "partly")).toBe(1);
    expect(gapOf("cant_tell", "unconfirmed")).toBe(1);
  });

  it("ME4: the largest disagreements: widest gap first, then must before nice before task; agreements and unaligned rows are left out", () => {
    expect(largest(rows, 10).map((r) => r.requirement)).toEqual(["r5", "r3", "r2", "r4"]);
    expect(largest(rows, 2).map((r) => r.requirement)).toEqual(["r5", "r3"]);
    // no result for R3 and R5 (asked 'none'): r3 (key missing, filled in as cant_tell) is a gap of 2; r5 (key cant_tell, filled in as cant_tell) agrees; answeredOnly leaves r3 out
    const gaps = matchRows(PAIR, KEY, READ, [res("R1", "met", "met"), res("R2", "cant_tell", "cant_tell"), res("R4", "partly", "partly")]);
    expect(largest(gaps, 10).map((r) => r.requirement)).toEqual(["r3", "r2", "r4"]);
    expect(largest(gaps, 10, true).map((r) => r.requirement)).toEqual(["r2", "r4"]);
  });

  it("ME5: the confusion table counts the key's status against the AI's, and 'none' for unaligned rows", () => {
    expect(confusion(rows)).toEqual({
      met: { met: 1, partly: 1, missing: 0, cant_tell: 0, unconfirmed: 0, none: 0 },
      partly: { met: 0, partly: 0, missing: 0, cant_tell: 1, unconfirmed: 0, none: 0 },
      missing: { met: 0, partly: 0, missing: 0, cant_tell: 0, unconfirmed: 1, none: 1 },
      cant_tell: { met: 1, partly: 0, missing: 0, cant_tell: 0, unconfirmed: 0, none: 0 },
    });
  });

  it("ME6: the confusion table for one type only", () => {
    const tool = confusion(rows, "tool");
    expect(tool.met.met).toBe(1);
    expect(tool.missing.unconfirmed).toBe(1);
    expect(Object.values(tool).flatMap((r) => Object.values(r)).reduce((a, b) => a + b, 0)).toBe(2);
  });

  it("ME7: a requirement the AI left without any result is 'cant_tell' by default and is told apart: asked is 'none'", () => {
    const withGap = matchRows(PAIR, KEY, READ, [res("R1", "met", "met")]).find((r) => r.requirement === "r2")!;
    expect(withGap.ai).toBe("cant_tell");
    expect(withGap.asked).toBe("none");
  });

  it("ME9: a requirement with no result under its id (asked 'none') gets its own cause, not 'can't tell for a non-quality'; when the key says can't tell too it agrees", () => {
    const only = matchRows(PAIR, KEY, READ, [res("R1", "met", "met")]);
    expect(only.map((r) => [r.requirement, r.asked, r.cause])).toEqual([
      ["r1", "met", null],
      ["r2", "none", "no-result"], // key partly, filled in as cant_tell
      ["r3", "none", "no-result"], // key missing
      ["r4", "none", "no-result"], // key met
      ["r5", "none", null], // key cant_tell, filled in as cant_tell: agrees
      ["r6", "none", "not-aligned"],
    ]);
  });

  it("ME8: rows are plain data: no requirement text, no CV text (the committed report names rows by pair and id only)", () => {
    const keys = Object.keys(rows[0] as MatchRow).sort();
    expect(keys).toEqual(["ai", "asked", "cause", "gap", "group", "key", "pair", "refused", "requirement", "similarity", "type"]);
  });
});
