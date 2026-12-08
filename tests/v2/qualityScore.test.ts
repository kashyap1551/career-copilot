import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cvLogicalLines } from "@/lib/v2/cvLines";
import { parseAdKey, parsePairKey } from "@/lib/v2/keys";
import { score, type ModelRun, type Saved } from "@/scripts/v2/day0Main";
import type { Prepared } from "@/scripts/v2/day0Prepare";

// CR-53 part C: the scoring applies the quality rule when it is asked to (`qualityRule: true`), and only then. Invented data; hand-worked.
//
// THE AD: "We need Excel, a team player and two years of work." Its key: r1 must tool "Excel", r2 must quality "team player", r3 must experience "two years of work".
// THE CV: L1 "Sam Example", L2 "Used Excel every day", L3 "Led a small club for two years". THE PAIR KEY: r1 met L2, r2 cant_tell, r3 partly L3.
// THE MODEL: reads the three requirements as the key has them (R1, R2, R3) and says R1 met (L2), R2 met (L3, "Led a small club": a quality "shown"), R3 partly (L3).
// EXPECTED, by hand: without the rule R2 is met and the key says can't tell: status agrees on 2 of 3 rows. With the rule R2 is can't tell: 3 of 3.
// The verdict does not move: qualities are never counted.

const AD = "We need Excel, a team player and two years of work.";
const adKey = parseAdKey("ad: t-1\nlang: en\nkind: junior-product\nread: x\nm|tool|Excel\nm|quality|team player\nm|experience|two years of work\n");
const pairKey = parsePairKey("pair: P1\ncv: c\nad: t-1\nr1 met L2\nr2 cant_tell\nr3 partly L3\n", adKey);
const lines = cvLogicalLines("Sam Example\nUsed Excel every day\nLed a small club for two years", { byWidth: false });
const prepared = { ads: [{ id: "t-1", text: AD, key: adKey }], cvs: [{ id: "c", lines }] } as unknown as Prepared;
prepared.pairs = [{ pair: { id: "P1", cv: "c", ad: "t-1" } as never, key: pairKey, ad: prepared.ads[0], cv: prepared.cvs[0] }];
const saved = (data: unknown): Saved => ({ usage: { inputTokens: 1, outputTokens: 1 }, seconds: 1, repaired: false, limits: {}, data });
const run: ModelRun = {
  cvs: { c: saved({}) },
  ads: { "t-1": saved({ title: null, company: null, requirements: [{ group: "must", type: "tool", quote: "Excel", summary: "s" }, { group: "must", type: "quality", quote: "team player", summary: "s" }, { group: "must", type: "experience", quote: "two years of work", summary: "s" }] }) },
  matches: { P1: saved({ results: [{ requirement: "R1", status: "met", lines: ["L2"], quote: "Used Excel", reason: "r" }, { requirement: "R2", status: "met", lines: ["L3"], quote: "Led a small club", reason: "r" }, { requirement: "R3", status: "partly", lines: ["L3"], quote: "for two years", reason: "r" }] }) },
  costs: [],
};
const agree = (rule?: Parameters<typeof score>[4]) => score("B", prepared, run, 0, rule).bars.find((b) => b.name === "Matching: status agrees with the key")!.shown;

describe("CR-53 C: the scoring and the quality rule", () => {
  it("QS1: without the rule the quality the model called met disagrees with the key's can't tell: 2 of 3", () => {
    expect(agree({ cantTell: true, readIds: true })).toContain("(2 of 3)");
  });
  it("QS2: with qualityRule the quality is can't tell by code and agrees: 3 of 3", () => {
    expect(agree({ cantTell: true, readIds: true, qualityRule: true })).toContain("(3 of 3)");
  });
  it("QS3: the verdict is the same either way (qualities are never counted)", () => {
    const a = score("B", prepared, run, 0, { cantTell: true, readIds: true }).pairs[0];
    const b = score("B", prepared, run, 0, { cantTell: true, readIds: true, qualityRule: true }).pairs[0];
    expect(b.aiLevel).toBe(a.aiLevel);
  });
  it("QS4: the SET-2 script scores with the quality rule on (its settings line says so)", () => {
    const source = fs.readFileSync(path.join(process.cwd(), "scripts/v2/set2Main.ts"), "utf8");
    expect(source).toMatch(/const RULE = \{[^}]*qualityRule: true[^}]*\}/);
  });
});
