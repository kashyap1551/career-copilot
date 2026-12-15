import { describe, expect, it } from "vitest";
import type { Named } from "@/lib/v2/market/group";
import { scoreGroups, type LabelItem } from "@/scripts/market/groupScore";

// CR-100: the score of the grouping against the owner's labels, worked out by hand. Invented rows. A requirement agrees when the group it landed in is named as the label is (CR-96's comparison).

const item = (key: string): LabelItem => ({ key, type: "tool", summary: "s", quote: "q" });
const ITEMS = ["a:R1", "a:R2", "a:R3", "a:R4", "a:R5", "a:R6"].map(item);
const LABELS = { "a:R1": "SQL", "a:R2": "Excel", "a:R3": "", "a:R4": "German", "a:R5": "Tableau", "a:R6": "Python" };
const n = (id: string, skill: string | null, grouped = true): Named => ({ ad: "a", id, skill, grouped });

describe("CR-100 SC: scoring the grouping", () => {
  it("SC1: the same name, another spelling of it, a no-skill group for a no-skill label: three agree; each kind of miss is named", () => {
    const named = [n("R1", "SQL"), n("R2", "excel"), n("R3", null), n("R4", null), n("R5", null, false), n("R6", "Java")];
    const s = scoreGroups(ITEMS, LABELS, named);
    expect([s.labelled, s.agreed]).toEqual([6, 3]);
    expect(s.missed).toEqual([
      { key: "a:R4", mine: "German", said: null, kind: "no skill for a skill label" },
      { key: "a:R5", mine: "Tableau", said: null, kind: "left out or in two groups" },
      { key: "a:R6", mine: "Python", said: "Java", kind: "another name" },
    ]);
    expect(s.strict).toBe(3);
  });
  it("SC2: a skill for a label that says 'no skill' is a miss of its own kind", () => {
    const s = scoreGroups(ITEMS, LABELS, [n("R1", "SQL"), n("R2", "Excel"), n("R3", "Typing"), n("R4", "German"), n("R5", "Tableau"), n("R6", "Python")]);
    expect(s.agreed).toBe(5);
    expect(s.missed).toEqual([{ key: "a:R3", mine: "", said: "Typing", kind: "a skill for a no-skill label" }]);
  });
  it("SC3: a requirement the answer does not have is left out; one label can be left out of the count (the s2-08:R15 case), and only labelled rows count", () => {
    const named = [n("R1", "SQL"), n("R2", "Excel"), n("R3", null), n("R4", "German"), n("R5", "Tableau")];
    const all = scoreGroups(ITEMS, LABELS, named);
    expect([all.labelled, all.agreed, all.missed.map((m) => m.key)]).toEqual([6, 5, ["a:R6"]]);
    const without = scoreGroups(ITEMS, LABELS, named, ["a:R6"]);
    expect([without.labelled, without.agreed, without.missed]).toEqual([5, 5, []]);
    expect(scoreGroups([...ITEMS, item("a:R7")], LABELS, named).labelled).toBe(6);
  });
  it("SC4: a requirement left out of every group is a miss even when its label says 'no skill': leaving it out is not an answer", () => {
    const s = scoreGroups([item("a:R3")], LABELS, [n("R3", null, false)]);
    expect([s.agreed, s.missed]).toEqual([0, [{ key: "a:R3", mine: "", said: null, kind: "left out or in two groups" }]]);
  });
});
