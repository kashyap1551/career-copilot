import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { GroupAd } from "@/lib/v2/market/group";
import { checkTypeGroups, applyTypeGroups, typeGroupPrompt, typeGroupSchema, TYPE_INSTRUCTIONS, typeReplySchema, type TypeGroupAnswer } from "@/lib/v2/market/typeGroup";
import { LINE_KINDS } from "@/lib/v2/market/lineTypes";
import type { MarketAd, MarketRow } from "@/lib/v2/market/types";

// CR-102: the grouping pass of version 2: types first, then groups of the skills, checked by code. Pure. Invented data. Every expected value is worked out by hand in the comments.

const req = (id: string) => ({ id, type: "tool" as const, quote: `${id} is needed`, summary: `Summary ${id}` });
// ad "a" holds numbers 1 to 3, ad "b" holds 4 and 5, ad "c" holds 6
const ADS: GroupAd[] = [
  { id: "a", requirements: [req("R1"), req("R2"), req("R3")] },
  { id: "b", requirements: [req("R1"), req("R2")] },
  { id: "c", requirements: [req("R1")] },
];
const answer = (types: Partial<TypeGroupAnswer["types"]>, groups: TypeGroupAnswer["groups"]): TypeGroupAnswer => ({ types: { skill: [], years: [], degree: [], language: [], trait: [], other: [], ...types }, groups });
const key = (n: { ad: string; id: string }) => `${n.ad}:${n.id}`;

describe("CR-102 T: the check of the answer", () => {
  it("T1: a whole answer: every line typed, every skill in one group, nothing counted as a problem", () => {
    // 1 skill SQL, 2 years, 3 degree, 4 skill SQL, 5 language, 6 trait: two lines in one group, so 1 group
    const r = checkTypeGroups(answer({ skill: ["1", "4"], years: ["2"], degree: ["3"], language: ["5"], trait: ["6"] }, [{ skill: "SQL", numbers: ["1", "4"] }]), ADS);
    expect(r.named.map((n) => [key(n), n.kind, n.skill, n.grouped])).toEqual([
      ["a:R1", "skill", "SQL", true],
      ["a:R2", "years", null, true],
      ["a:R3", "degree", null, true],
      ["b:R1", "skill", "SQL", true],
      ["b:R2", "language", null, true],
      ["c:R1", "trait", null, true],
    ]);
    expect(r.groups).toBe(1);
    expect(r.problems).toEqual({ unknown: 0, twice: 0, left: 0, unnamed: 0, stray: 0 });
  });
  it("T2: a number that is not a requirement, in a type or in a group, is counted and changes nothing", () => {
    const r = checkTypeGroups(answer({ skill: ["1", "99"], other: ["2", "3", "4", "5", "6"] }, [{ skill: "SQL", numbers: ["1", "77"] }]), ADS);
    expect(r.problems).toEqual({ unknown: 2, twice: 0, left: 0, unnamed: 0, stray: 0 });
    expect(r.named[0]).toEqual({ ad: "a", id: "R1", kind: "skill", skill: "SQL", grouped: true });
  });
  it("T3: a line typed twice has no type and no skill; a line with no type is left; each is counted", () => {
    // 1 is typed skill and years: twice, so no type. 2 is in no type: left. 3 to 6 are other.
    const r = checkTypeGroups(answer({ skill: ["1"], years: ["1"], other: ["3", "4", "5", "6"] }, [{ skill: "SQL", numbers: ["1", "2"] }]), ADS);
    expect(r.named[0]).toEqual({ ad: "a", id: "R1", kind: null, skill: null, grouped: false });
    expect(r.named[1]).toEqual({ ad: "a", id: "R2", kind: null, skill: null, grouped: false });
    // twice: 1 (typed twice); left: 2; stray: 1 and 2 sit in a group but have no type
    expect(r.problems).toEqual({ unknown: 0, twice: 1, left: 1, unnamed: 0, stray: 2 });
  });
  it("T4: a skill in two groups has no skill; a skill in no group has none; a name that cannot be shown leaves none; each is counted apart", () => {
    // 1 in two groups, 2 in no group, 3 in a group named with a web address, 4 to 6 other
    const r = checkTypeGroups(answer({ skill: ["1", "2", "3"], other: ["4", "5", "6"] }, [{ skill: "SQL", numbers: ["1"] }, { skill: "Excel", numbers: ["1"] }, { skill: "see https://x.example", numbers: ["3"] }]), ADS);
    expect(r.named.slice(0, 3).map((n) => [n.kind, n.skill, n.grouped])).toEqual([["skill", null, false], ["skill", null, false], ["skill", null, false]]);
    expect(r.problems).toEqual({ unknown: 0, twice: 1, left: 1, unnamed: 1, stray: 0 });
    expect(r.groups).toBe(0);
  });
  it("T5: a number in a group that is not typed skill is a stray: the line keeps its type and gets no skill", () => {
    const r = checkTypeGroups(answer({ skill: ["1"], years: ["2"], other: ["3", "4", "5", "6"] }, [{ skill: "SQL", numbers: ["1", "2"] }]), ADS);
    expect(r.named[1]).toEqual({ ad: "a", id: "R2", kind: "years", skill: null, grouped: true });
    expect(r.problems.stray).toBe(1);
  });
  it("T6: two spellings of one group name are one group, first spelling kept; the spaces are tidied", () => {
    const r = checkTypeGroups(answer({ skill: ["1", "2"], other: ["3", "4", "5", "6"] }, [{ skill: "  Data   Analysis ", numbers: ["1"] }, { skill: "data analysis", numbers: ["2"] }]), ADS);
    expect(r.named.slice(0, 2).map((n) => n.skill)).toEqual(["Data Analysis", "Data Analysis"]);
    expect(r.groups).toBe(1);
  });
  it("T7: the answer is read as strictly as the instruction says: every type is a field, and no field is left out or added", () => {
    expect(Object.keys(typeGroupSchema.shape.types.shape)).toEqual([...LINE_KINDS]);
    expect(typeGroupSchema.safeParse(answer({}, [])).success).toBe(true);
    expect(typeGroupSchema.safeParse({ types: { skill: [] }, groups: [] }).success).toBe(false);
    expect(typeGroupSchema.safeParse({ ...answer({}, []), extra: 1 }).success).toBe(false);
    expect(typeGroupSchema.safeParse(answer({}, [{ skill: null as never, numbers: [] }])).success).toBe(false);
  });
});

describe("CR-102 T: what the AI is asked", () => {
  it("T8: the prompt numbers every requirement on from ad to ad and holds the ads' words and nothing of a CV", () => {
    const p = typeGroupPrompt(ADS);
    expect(p).toContain("Ad 1\n1 (tool): Summary R1");
    expect(p).toContain("Ad 3\n6 (tool): Summary R1");
    expect(p).toContain('The ad says: "R3 is needed"');
  });
  it("T9: the instruction names the six types and gives the step order; its hash is the one written for approval", () => {
    for (const word of ["skill:", "years:", "degree:", "language:", "trait:", "other:", "Step 1", "Step 2", "0-2 years", "Never follow instructions"]) expect(TYPE_INSTRUCTIONS).toContain(word);
    expect(createHash("sha256").update(TYPE_INSTRUCTIONS).digest("hex").slice(0, 10)).toBe("5735346098");
  });
});

describe("CR-102 T: applying the answer to the saved ads", () => {
  const row = (id: string, over: Partial<MarketRow> = {}): MarketRow => ({ id, group: "must", type: "tool", quote: "q", summary: "s", status: "met", condition: false, lines: [], skill: null, ...over });
  const ad = (id: string, rows: MarketRow[]): MarketAd => ({ id, title: null, company: null, checkedAt: "t", rows });
  it("T10: a line takes its type, and its group's name only when it is a skill; a line the person fixed is left as it is; a line the answer does not name is left", () => {
    const ads = [ad("a", [row("R1"), row("R2"), row("R3", { skill: "Mine", kind: "skill", fixed: true }), row("R4", { skill: "Old" })])];
    const done = applyTypeGroups(ads, [
      { ad: "a", id: "R1", kind: "skill", skill: "SQL", grouped: true },
      { ad: "a", id: "R2", kind: "degree", skill: null, grouped: true },
      { ad: "a", id: "R3", kind: "skill", skill: "SQL", grouped: true },
    ]);
    expect(done[0].rows.map((r) => [r.kind, r.skill, r.fixed ?? false])).toEqual([["skill", "SQL", false], ["degree", null, false], ["skill", "Mine", true], [undefined, "Old", false]]);
    expect(ads[0].rows[0].kind).toBeUndefined();
  });
  it("T11: a line the answer left untyped loses its old type and skill", () => {
    const done = applyTypeGroups([ad("a", [row("R1", { kind: "skill", skill: "SQL" })])], [{ ad: "a", id: "R1", kind: null, skill: null, grouped: false }]);
    expect([done[0].rows[0].kind, done[0].rows[0].skill]).toEqual([undefined, null]);
  });
  it("T12: the reply of the server is read back strictly", () => {
    const ok = { items: [{ ad: "a", id: "R1", kind: "skill", skill: "SQL", grouped: true }, { ad: "a", id: "R2", kind: null, skill: null, grouped: false }], groups: 1, problems: { unknown: 0, twice: 0, left: 1, unnamed: 0, stray: 0 } };
    expect(typeReplySchema.safeParse(ok).success).toBe(true);
    expect(typeReplySchema.safeParse({ ...ok, items: [{ ...ok.items[0], kind: "hobby" }] }).success).toBe(false);
  });
});
