import { describe, expect, it } from "vitest";
import type { Typed } from "@/lib/v2/market/typeGroup";
import { scoreTypes } from "@/scripts/market/typeScore";
import type { Label, SetItem } from "@/scripts/market/typeSetMain";

// CR-102: the score against the owner's labels, worked out by hand. Invented keys and names.

const item = (key: string): SetItem => ({ key, ad: key.split(":")[0], type: "tool", quote: "q", summary: "s" });
const ai = (key: string, kind: Typed["kind"], skill: string | null): Typed => ({ ad: key.split(":")[0], id: key.split(":")[1], kind, skill, grouped: kind !== null });
const skill = (name: string): Label => ({ type: "skill", skill: name });
const not = (type: Label["type"]): Label => ({ type, skill: null });

describe("CR-102 SC: the three bars", () => {
  const items = ["a:R1", "a:R2", "b:R1", "b:R2", "c:R1", "c:R2"].map(item);
  const labels: Record<string, Label> = { "a:R1": skill("SQL"), "a:R2": skill("sql "), "b:R1": skill("Excel"), "b:R2": not("degree"), "c:R1": not("trait"), "c:R2": not("other") };
  it("SC1: by hand: 5 of 6 types right; the 3 skill pairs all agree; one line is called a skill that the owner did not", () => {
    // types: a:R1 a:R2 b:R1 right; b:R2 degree right; c:R1 trait said skill: wrong; c:R2 other right = 5 of 6. Bar for 6 lines: 90% rounded up = 6, so T1 is not met.
    // pairs of the owner's skill lines (a:R1, a:R2, b:R1): (a:R1, a:R2) same name, the AI groups both in SQL: agree; (a:R1, b:R1) apart, AI SQL and Excel: agree; (a:R2, b:R1) the same: 3 of 3
    const named = [ai("a:R1", "skill", "SQL"), ai("a:R2", "skill", "SQL"), ai("b:R1", "skill", "Excel"), ai("b:R2", "degree", null), ai("c:R1", "skill", "Curious"), ai("c:R2", "other", null)];
    const s = scoreTypes(items, labels, named);
    expect([s.labelled, s.typeRight, s.typeBar]).toEqual([6, 5, 6]);
    expect([s.pairsTotal, s.pairsAgree]).toEqual([3, 3]);
    expect(s.stray).toEqual(["c:R1"]);
    expect(s.typeMisses).toEqual([{ key: "c:R1", mine: "trait", said: "skill" }]);
    expect(s.passes).toEqual({ t1: false, t2: true, t3: true });
  });
  it("SC2: two lines the owner kept together that the AI split, or one it left without a group, are pair misses; apart stays apart", () => {
    // a:R2 has no group: (a:R1, a:R2) owner together, AI apart: miss. (a:R1, b:R1) agree. (a:R2, b:R1) apart/apart: agree. 2 of 3 is 66%: T2 not met.
    const named = [ai("a:R1", "skill", "SQL"), ai("a:R2", "skill", null), ai("b:R1", "skill", "Excel"), ai("b:R2", "degree", null), ai("c:R1", "trait", null), ai("c:R2", "other", null)];
    const s = scoreTypes(items, labels, named);
    expect([s.pairsTotal, s.pairsAgree]).toEqual([3, 2]);
    expect(s.pairMisses).toEqual([{ a: "a:R1", b: "a:R2", owner: "together" }]);
    expect(s.passes).toEqual({ t1: true, t2: false, t3: true });
  });
  it("SC3: two lines the owner kept apart that the AI put in one group are a pair miss", () => {
    const named = [ai("a:R1", "skill", "SQL"), ai("a:R2", "skill", "SQL"), ai("b:R1", "skill", "sql"), ai("b:R2", "degree", null), ai("c:R1", "trait", null), ai("c:R2", "other", null)];
    const s = scoreTypes(items, labels, named);
    expect(s.pairMisses).toEqual([{ a: "a:R1", b: "b:R1", owner: "apart" }, { a: "a:R2", b: "b:R1", owner: "apart" }]);
  });
  it("SC4: a line the AI left untyped is a wrong type, and never a skill", () => {
    const named = [ai("a:R1", "skill", "SQL"), ai("a:R2", "skill", "SQL"), ai("b:R1", "skill", "Excel"), ai("b:R2", null, null), ai("c:R1", "trait", null), ai("c:R2", "other", null)];
    const s = scoreTypes(items, labels, named);
    expect(s.typeMisses).toEqual([{ key: "b:R2", mine: "degree", said: null }]);
    expect(s.stray).toEqual([]);
  });
  it("SC5: with 40 labelled lines, 36 right is the bar; 35 is not; more than 2 stray skills fails T3", () => {
    const many = Array.from({ length: 40 }, (_, i) => item(`x:R${i + 1}`));
    const owner = Object.fromEntries(many.map((m) => [m.key, not("trait")]));
    const typed = (wrong: number) => many.map((m, i) => ai(m.key, i < wrong ? "other" : "trait", null));
    expect(scoreTypes(many, owner, typed(4)).passes.t1).toBe(true); // 36 right
    expect(scoreTypes(many, owner, typed(5)).passes.t1).toBe(false); // 35 right
    const stray = (n: number) => many.map((m, i) => ai(m.key, i < n ? "skill" : "trait", i < n ? "Name" : null));
    expect(scoreTypes(many, owner, stray(2)).passes.t3).toBe(true);
    expect(scoreTypes(many, owner, stray(3)).passes.t3).toBe(false);
  });
  it("SC6: only the lines the owner labelled are scored, and with none there is nothing to pass", () => {
    const s = scoreTypes(items, { "a:R1": skill("SQL") }, [ai("a:R1", "skill", "SQL")]);
    expect([s.labelled, s.typeRight, s.pairsTotal]).toEqual([1, 1, 0]);
    expect(s.passes.t2).toBe(false); // no pair to judge
    expect(scoreTypes(items, {}, []).passes).toEqual({ t1: false, t2: false, t3: true });
  });
});
