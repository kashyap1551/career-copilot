import { describe, expect, it } from "vitest";
import { applyTypeGroups, type Typed } from "@/lib/v2/market/typeGroup";
import { groupBody, notGrouped, parseMarket, setGrouping, type MarketData } from "@/lib/v2/market/saved";
import type { MarketAd, MarketRow } from "@/lib/v2/market/types";
import { skillTable } from "@/lib/v2/market/count";

// CR-100, changed in CR-102 (the pass now types every requirement, so the request holds every must-have and nice-to-have that is not a condition, and the rows take a type): what the browser keeps of the one grouping pass: the names on the rows, which ads were in it, and what failed its checks. Pure. Invented data.

const row = (id: string, over: Partial<MarketRow> = {}): MarketRow => ({ id, group: "must", type: "tool", quote: `${id} is needed`, summary: `Summary ${id}`, status: "met", condition: false, lines: [], skill: null, ...over });
const ad = (id: string, rows: MarketRow[]): MarketAd => ({ id, title: `Job ${id}`, company: null, checkedAt: "2026-12-15T00:00:00Z", rows });
const data = (ads: MarketAd[], over: Partial<MarketData> = {}): MarketData => ({ version: 1, cvKey: "k", cvLines: ["a line"], ads, plans: {}, notes: [], ...over });
const NONE = { unknown: 0, twice: 0, left: 0, unnamed: 0, stray: 0 };

describe("CR-100 S: the saved grouping", () => {
  it("S1: the request holds every ad that has a must-have or nice-to-have, with those requirements only (a task and a condition are not asked about; a quality is, because the AI types it)", () => {
    const d = data([
      ad("a", [row("R1"), row("R2", { group: "task" }), row("R3", { type: "quality" }), row("R4", { condition: true }), row("R5", { group: "nice", type: "language" })]),
      ad("b", [row("R1", { group: "task" })]),
      ad("c", [row("R1", { type: "experience", quote: "x".repeat(1200), summary: "y".repeat(1200) })]),
    ]);
    const body = groupBody(d.ads);
    expect(body.ads.map((a) => [a.id, a.requirements.map((r) => r.id)])).toEqual([["a", ["R1", "R3", "R5"]], ["c", ["R1"]]]); // R2 is a task, R4 a condition
    expect(body.ads[1].requirements[0].quote).toHaveLength(1000);
    expect(body.ads[1].requirements[0].summary).toHaveLength(1000);
    expect(Object.keys(body)).toEqual(["ads"]);
    expect(Object.keys(body.ads[0].requirements[0]).sort()).toEqual(["id", "quote", "summary", "type"]);
  });
  it("S2: nothing was grouped yet: every ad with an askable requirement is waiting; an ad with none is not", () => {
    const d = data([ad("a", [row("R1")]), ad("b", [row("R1", { group: "task" })])]);
    expect(notGrouped(d)).toEqual(["a"]);
  });
  it("S3: setting the grouping names the rows, remembers which ads were in it and what failed, and an ad added later is waiting again", () => {
    const d = data([ad("a", [row("R1"), row("R2")]), ad("b", [row("R1")])]);
    const named: Typed[] = [{ ad: "a", id: "R1", kind: "skill", skill: "SQL", grouped: true }, { ad: "a", id: "R2", kind: null, skill: null, grouped: false }, { ad: "b", id: "R1", kind: "skill", skill: "SQL", grouped: true }];
    const done = setGrouping(d, named, { ...NONE, left: 1 }, "2026-12-15T10:00:00Z");
    expect(done.ads.map((a) => a.rows.map((r) => r.skill))).toEqual([["SQL", null], ["SQL"]]);
    expect(done.grouping).toEqual({ at: "2026-12-15T10:00:00Z", adIds: ["a", "b"], problems: { ...NONE, left: 1 } });
    expect(notGrouped(done)).toEqual([]);
    expect(notGrouped({ ...done, ads: [...done.ads, ad("c", [row("R1")])] })).toEqual(["c"]);
    expect(d.ads[0].rows[0].skill).toBeNull();
  });
  it("S4: the same skill in two ads is one line of the counts, counted by code", () => {
    const d = data([ad("a", [row("R1", { status: "met" })]), ad("b", [row("R1", { status: "missing" })])]);
    const done = setGrouping(d, [{ ad: "a", id: "R1", kind: "skill", skill: "Bookkeeping", grouped: true }, { ad: "b", id: "R1", kind: "skill", skill: "Bookkeeping", grouped: true }], NONE, "t");
    expect(skillTable(done.ads)).toEqual([{ skill: "Bookkeeping", asked: 2, asMust: 2, asNice: 0, met: 1, partly: 0, missing: 1, cantTell: 0 }]);
  });
  it("S5: the grouping is read back from the browser; what was saved before it existed is still read; a grouping that is not what it should be is 'unreadable', never taken for none", () => {
    const done = setGrouping(data([ad("a", [row("R1")])]), [{ ad: "a", id: "R1", kind: "skill", skill: "SQL", grouped: true }], NONE, "t");
    expect(parseMarket(JSON.stringify(done))).toEqual({ data: done, unreadable: false });
    expect(parseMarket(JSON.stringify(data([ad("a", [row("R1")])]))).unreadable).toBe(false);
    expect(parseMarket(JSON.stringify({ ...done, grouping: { at: 5 } })).unreadable).toBe(true);
    expect(applyTypeGroups(done.ads, []).length).toBe(1);
  });
});
