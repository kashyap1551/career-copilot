import { describe, expect, it } from "vitest";
import { adVerdict, bestRoles, opensMost, skillTable } from "@/lib/v2/market/count";
import type { MarketAd, MarketRow } from "@/lib/v2/market/types";
import type { Group, ReqType, Status } from "@/lib/v2/verdict";

// CR-87: the market view's counting (docs/market/CR-87-PLAN.md, "Words used by the counting"). Every expected number is counted by hand in the comments. Invented ads.

let n = 0;
const row = (group: Group, type: ReqType, status: Status, skill: string | null, condition = false): MarketRow => {
  n += 1;
  return { id: `R${n}`, group, type, quote: `ad words ${n}`, summary: `requirement ${n}`, status, condition, lines: [], skill };
};
const ad = (id: string, rows: MarketRow[]): MarketAd => ({ id, title: `Role ${id}`, company: null, checkedAt: "2026-12-11T00:00:00Z", rows });

// A: musts SQL met, Tableau met, Python missing: 4 of 6 half points = 67%: Good (open)
const A = ad("A", [row("must", "tool", "met", "SQL"), row("must", "tool", "met", "Tableau"), row("nice", "tool", "met", "Excel"), row("must", "tool", "missing", "Python")]);
// B: musts SQL met, Python missing, Power BI missing: 2 of 6 = 33%: Long shot. With Python met (or Power BI met): 4 of 6: Good
const B = ad("B", [row("must", "tool", "met", "SQL"), row("must", "tool", "missing", "Python"), row("must", "tool", "missing", "Power BI"), row("nice", "tool", "met", "Excel")]);
// C: musts Python missing, Python partly, SQL met: 3 of 6 = 50%: Stretch. With every Python row met: 6 of 6: Strong
const C = ad("C", [row("must", "tool", "missing", "Python"), row("must", "experience", "partly", "python"), row("must", "tool", "met", "SQL"), row("nice", "tool", "missing", "Tableau")]);
// D: German missing is a blocker: Long shot (the musts are German, SQL, Excel and a licence it meets: 6 of 8). With German met: 8 of 8: Strong. The task, the quality and the condition are not skills
const D = ad("D", [
  row("must", "language", "missing", "German"),
  row("must", "tool", "met", "SQL"),
  row("must", "tool", "met", "Excel"),
  row("task", "experience", "missing", "Reporting"),
  row("must", "quality", "missing", "Curiosity"),
  row("must", "logistics", "met", "Driving licence"),
  row("must", "experience", "missing", "Visa", true),
]);
const ALL = [A, B, C, D];

describe("CR-87 C: counts across ads", () => {
  it("C1: each skill: how many ads ask for it, as a must or a nice to have, and in how many the CV meets it", () => {
    // D's licence row counts for D's verdict, but places and hours are not skills
    expect(skillTable(ALL)).toEqual([
      { skill: "SQL", asked: 4, asMust: 4, asNice: 0, met: 4, partly: 0, missing: 0, cantTell: 0 },
      { skill: "Python", asked: 3, asMust: 3, asNice: 0, met: 0, partly: 1, missing: 2, cantTell: 0 },
      { skill: "Excel", asked: 3, asMust: 1, asNice: 2, met: 3, partly: 0, missing: 0, cantTell: 0 },
      { skill: "Tableau", asked: 2, asMust: 1, asNice: 1, met: 1, partly: 0, missing: 1, cantTell: 0 },
      { skill: "German", asked: 1, asMust: 1, asNice: 0, met: 0, partly: 0, missing: 1, cantTell: 0 },
      { skill: "Power BI", asked: 1, asMust: 1, asNice: 0, met: 0, partly: 0, missing: 1, cantTell: 0 },
    ]);
  });
  it("C2: the same figures whatever order the ads are in, and every time", () => {
    for (const order of [[D, C, B, A], [B, D, A, C], ALL]) {
      expect(skillTable(order)).toEqual(skillTable(ALL));
      expect(bestRoles(order).map((r) => r.ad.id)).toEqual(bestRoles(ALL).map((r) => r.ad.id));
      expect(opensMost(order)).toEqual(opensMost(ALL));
    }
  });
  it("C3: inside one ad: the must-haves speak for the skill; all met is met, some is partly, all missing is missing, anything not judged is can't tell", () => {
    const one = (rows: MarketRow[]) => skillTable([ad("x", rows)])[0];
    expect(one([row("must", "tool", "met", "SQL"), row("nice", "tool", "missing", "SQL")])).toMatchObject({ asMust: 1, met: 1 });
    expect(one([row("nice", "tool", "met", "SQL"), row("nice", "tool", "missing", "SQL")])).toMatchObject({ asNice: 1, partly: 1 });
    expect(one([row("must", "tool", "met", "SQL"), row("must", "tool", "cant_tell", "SQL")])).toMatchObject({ partly: 1 });
    expect(one([row("must", "tool", "missing", "SQL"), row("must", "tool", "missing", "SQL")])).toMatchObject({ missing: 1 });
    expect(one([row("must", "tool", "missing", "SQL"), row("must", "tool", "cant_tell", "SQL")])).toMatchObject({ cantTell: 1 });
    expect(one([row("must", "tool", "unconfirmed", "SQL")])).toMatchObject({ cantTell: 1 });
  });
  it("C4: tasks, qualities, places and hours, conditions and rows without a name are not counted", () => {
    expect(skillTable([ad("x", [row("task", "tool", "met", "SQL"), row("must", "quality", "met", "Curiosity"), row("must", "logistics", "met", "Hours"), row("must", "tool", "met", "Visa", true), row("must", "tool", "met", null)])])).toEqual([]);
  });
  it("C5: an ad's verdict is the check's own", () => {
    expect(ALL.map((a) => adVerdict(a).level)).toEqual(["Good", "Long shot", "Stretch", "Long shot"]);
  });
  it("C6: the best fits first: the verdict, then the share of judged must-haves met, then how many", () => {
    // D and B are both Long shot; D meets 6 of 8 half points, B 2 of 6
    expect(bestRoles(ALL).map((r) => [r.ad.id, r.verdict.level])).toEqual([["A", "Good"], ["C", "Stretch"], ["D", "Long shot"], ["B", "Long shot"]]);
  });
  it("C6b: between two of the same verdict the share comes before the number met", () => {
    // E meets 2 of 10 must-haves (a fifth), F 1 of 3 (a third): both Long shot, F first
    const musts = (met: number, missing: number) => [...Array.from({ length: met }, () => row("must", "tool", "met", null)), ...Array.from({ length: missing }, () => row("must", "tool", "missing", null))];
    expect(bestRoles([ad("E", musts(2, 8)), ad("F", musts(1, 2))]).map((r) => [r.ad.id, r.verdict.level])).toEqual([["F", "Long shot"], ["E", "Long shot"]]);
  });
  it("C7: the three skills that would open the most ads that are not open now", () => {
    // Python opens B and C. German opens D. Power BI opens B. SQL, Excel and Tableau open nothing. German before Power BI: both open 1 and are a must in 1, so by name
    expect(opensMost(ALL)).toEqual([
      { skill: "Python", adIds: ["B", "C"] },
      { skill: "German", adIds: ["D"] },
      { skill: "Power BI", adIds: ["B"] },
    ]);
  });
  it("C8: with every ad already open, no skill opens one", () => {
    expect(opensMost([A])).toEqual([]);
    expect(skillTable([])).toEqual([]);
    expect(bestRoles([])).toEqual([]);
  });
});
