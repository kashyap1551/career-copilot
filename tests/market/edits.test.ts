import { describe, expect, it } from "vitest";
import { kindTable, skillTable } from "@/lib/v2/market/count";
import { moveRow, renameGroup, type MarketData } from "@/lib/v2/market/saved";
import { applyTypeGroups } from "@/lib/v2/market/typeGroup";
import type { MarketAd, MarketRow } from "@/lib/v2/market/types";

// CR-102: years, degrees and languages are counted on their own; the person can move a line to another group or rename a group, and the counts follow. Pure. Invented data; every expected value is worked out by hand.

const row = (id: string, over: Partial<MarketRow> = {}): MarketRow => ({ id, group: "must", type: "tool", quote: `${id} is needed`, summary: `Summary ${id}`, status: "met", condition: false, lines: [], skill: null, ...over });
const ad = (id: string, rows: MarketRow[]): MarketAd => ({ id, title: `Job ${id}`, company: null, checkedAt: "t", rows });
const data = (ads: MarketAd[]): MarketData => ({ version: 1, cvKey: "k", cvLines: ["a line"], ads, plans: {}, notes: [] });

describe("CR-102 K: years, degrees and languages, counted on their own", () => {
  const ads = [
    ad("a", [row("R1", { kind: "degree", status: "met" }), row("R2", { kind: "degree", group: "nice", status: "missing" }), row("R3", { kind: "years", status: "missing" }), row("R4", { kind: "language", group: "nice", status: "met" }), row("R5", { kind: "degree", condition: true }), row("R6", { kind: "years", group: "task" })]),
    ad("b", [row("R1", { kind: "degree", group: "nice", status: "partly" })]),
    ad("c", [row("R1", { kind: "skill", skill: "SQL" }), row("R2", { kind: "trait" })]),
  ];
  it("K1: an ad counts once for a kind however many lines it has; must-haves speak for the ad when there are any; conditions and tasks are not counted", () => {
    // degree: ad a asks (R1 must met, R2 nice missing, R5 is a condition): asMust 1, standing of the musts = met. ad b asks (nice, partly). So 2 ads: 1 as must, 1 as nice, met 1, partly 1.
    // years: only ad a, as a must (R3 missing; R6 is a task): 1 ad, missing 1. language: only ad a, as a nice, met.
    expect(kindTable(ads)).toEqual([
      { kind: "years", asked: 1, asMust: 1, asNice: 0, met: 0, partly: 0, missing: 1, cantTell: 0 },
      { kind: "degree", asked: 2, asMust: 1, asNice: 1, met: 1, partly: 1, missing: 0, cantTell: 0 },
      { kind: "language", asked: 1, asMust: 0, asNice: 1, met: 1, partly: 0, missing: 0, cantTell: 0 },
    ]);
  });
  it("K2: a kind nobody asks for has no row, and lines that were never typed are not counted", () => {
    expect(kindTable([ad("a", [row("R1")])])).toEqual([]);
    expect(kindTable([])).toEqual([]);
  });
  it("K3: a degree, a year or a language is no skill: the skill table does not hold it", () => {
    expect(skillTable(ads).map((s) => s.skill)).toEqual(["SQL"]);
  });
});

describe("CR-102 E: moving a line and renaming a group", () => {
  const base = () =>
    data([
      ad("a", [row("R1", { kind: "skill", skill: "SQL", status: "met" }), row("R2", { kind: "skill", skill: "Excel", status: "missing" })]),
      ad("b", [row("R1", { kind: "skill", skill: "SQL", status: "missing" }), row("R2", { kind: "years", skill: null })]),
    ]);
  it("E1: moving a line to another group changes the counts: SQL falls from 2 ads to 1, Excel rises from 1 to 2", () => {
    const moved = moveRow(base(), "b", "R1", "Excel")!;
    expect(skillTable(moved.ads).map((s) => [s.skill, s.asked])).toEqual([["Excel", 2], ["SQL", 1]]);
    expect(moved.ads[1].rows[0]).toMatchObject({ kind: "skill", skill: "Excel", fixed: true });
  });
  it("E2: moving a line to 'not a skill' takes it out of the skill table and types it 'other'", () => {
    const moved = moveRow(base(), "a", "R1", null)!;
    expect(skillTable(moved.ads).map((s) => [s.skill, s.asked])).toEqual([["Excel", 1], ["SQL", 1]]);
    expect(moved.ads[0].rows[0]).toMatchObject({ kind: "other", skill: null, fixed: true });
  });
  it("E3: a line that was not a skill can be moved into a group: it becomes a skill", () => {
    const moved = moveRow(base(), "b", "R2", "Excel")!;
    expect(skillTable(moved.ads).find((s) => s.skill === "Excel")?.asked).toBe(2);
    expect(kindTable(moved.ads)).toEqual([]); // the years line is no longer a year
  });
  it("E4: a name that cannot be shown is refused, and nothing changes", () => {
    const d = base();
    expect(moveRow(d, "a", "R1", "see https://x.example")).toBeNull();
    expect(moveRow(d, "a", "R1", "   ")).toBeNull();
    expect(renameGroup(d, "SQL", "line\nbreak")).toBeNull();
    expect(renameGroup(d, "SQL", "one two three four five six")).toBeNull();
    expect(d.ads[0].rows[0].fixed).toBeUndefined();
  });
  it("E5: renaming a group renames every line in it, in every ad, and the table shows the name as typed", () => {
    const renamed = renameGroup(base(), "SQL", "Databases")!;
    expect(skillTable(renamed.ads).map((s) => [s.skill, s.asked, s.met, s.missing])).toEqual([["Databases", 2, 1, 1], ["Excel", 1, 0, 1]]);
    expect(renamed.ads.flatMap((a) => a.rows.filter((r) => r.skill === "Databases").map((r) => r.fixed))).toEqual([true, true]);
  });
  it("E6: renaming a group to the name of another one merges the two", () => {
    const renamed = renameGroup(base(), "SQL", "Excel")!;
    expect(skillTable(renamed.ads).map((s) => [s.skill, s.asked])).toEqual([["Excel", 2]]);
  });
  it("E7: what the person moved or renamed survives a new pass of the AI", () => {
    const renamed = renameGroup(base(), "SQL", "Databases")!;
    const again = applyTypeGroups(renamed.ads, [
      { ad: "a", id: "R1", kind: "skill", skill: "SQL", grouped: true },
      { ad: "b", id: "R1", kind: "other", skill: null, grouped: true },
    ]);
    expect([again[0].rows[0].skill, again[1].rows[0].skill, again[1].rows[0].kind]).toEqual(["Databases", "Databases", "skill"]);
  });
  it("E8: the same ads give the same counts after the same edits, whatever order the edits were made in", () => {
    const one = renameGroup(moveRow(base(), "b", "R1", "Excel")!, "Excel", "Spreadsheet work")!;
    const two = moveRow(renameGroup(base(), "Excel", "Spreadsheet work")!, "b", "R1", "Spreadsheet work")!;
    expect(skillTable(one.ads)).toEqual(skillTable(two.ads));
  });
});
