import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { describe, expect, it } from "vitest";
import { applyGroups, checkGroups, GROUP_INSTRUCTIONS, groupPrompt, groupSchema, numbered, rulesDisagree, type GroupAd } from "@/lib/v2/market/group";
import { SKILL_NAMES } from "@/lib/v2/market/skillNames";
import type { MarketAd, MarketRow } from "@/lib/v2/market/types";
import { countJsonSchema, shapeProblems } from "../../scripts/v2/answerShapes";

// CR-100: the AI groups the requirements of ALL saved ads by skill in one pass; code checks the answer (every number is a real requirement, each is in exactly one group) and keeps the names as the AI
// wrote them. Invented data, from different fields of work. The numbers are worked out by hand in each test.

const req = (id: string, summary: string, over: Partial<GroupAd["requirements"][number]> = {}) => ({ id, type: "tool", quote: `${summary} is needed`, summary, ...over });
// two ads: ad "a" has R1, R2, R3 (numbers 1, 2, 3); ad "b" has R1, R2 (numbers 4, 5)
const ADS: GroupAd[] = [
  { id: "a", requirements: [req("R1", "Bookkeeping"), req("R2", "Forklift licence"), req("R3", "Fluent French", { type: "language" })] },
  { id: "b", requirements: [req("R1", "Book-keeping experience", { type: "experience" }), req("R2", "French language")] },
];
const answer = (groups: { skill: string | null; numbers: string[] }[]) => ({ groups });
const FULL = answer([
  { skill: "Bookkeeping", numbers: ["1", "4"] },
  { skill: "Forklift licence", numbers: ["2"] },
  { skill: "French", numbers: ["3", "5"] },
]);

describe("CR-100 G: the pass over all saved ads", () => {
  it("G1: every requirement of every ad gets one number, counting on from ad to ad; the prompt carries the numbers and the ad's words and nothing of a CV", () => {
    expect(numbered(ADS).map((n) => [n.n, n.adId, n.id])).toEqual([["1", "a", "R1"], ["2", "a", "R2"], ["3", "a", "R3"], ["4", "b", "R1"], ["5", "b", "R2"]]);
    const prompt = groupPrompt(ADS);
    for (const text of ["Bookkeeping", "Forklift licence is needed", "French language"]) expect(prompt).toContain(text);
    expect(prompt).toMatch(/^1 \(tool\)/m);
    expect(prompt).toMatch(/^5 \(tool\)/m);
    expect(prompt).not.toContain("CV");
    expect(prompt.indexOf("Ad 1")).toBeLessThan(prompt.indexOf("Ad 2"));
  });
  it("G2: a whole, right answer: every requirement is named with its group's name, and nothing is a problem", () => {
    const r = checkGroups(FULL, ADS);
    expect(r.groups).toBe(3);
    expect(r.problems).toEqual({ unknown: 0, twice: 0, left: 0, unnamed: 0 });
    expect(r.named).toEqual([
      { ad: "a", id: "R1", skill: "Bookkeeping", grouped: true },
      { ad: "a", id: "R2", skill: "Forklift licence", grouped: true },
      { ad: "a", id: "R3", skill: "French", grouped: true },
      { ad: "b", id: "R1", skill: "Bookkeeping", grouped: true },
      { ad: "b", id: "R2", skill: "French", grouped: true },
    ]);
  });
  it("G3: a number that is not a requirement is counted and ignored, and what is real in the same group still counts", () => {
    const r = checkGroups(answer([{ skill: "Bookkeeping", numbers: ["1", "4", "99", "R1", ""] }, { skill: "Forklift licence", numbers: ["2"] }, { skill: "French", numbers: ["3", "5"] }]), ADS);
    expect(r.problems).toEqual({ unknown: 3, twice: 0, left: 0, unnamed: 0 });
    expect(r.named.map((n) => n.skill)).toEqual(["Bookkeeping", "Forklift licence", "French", "Bookkeeping", "French"]);
  });
  it("G4: a requirement in two groups is in neither: it is counted as a problem and shows no skill", () => {
    const r = checkGroups(answer([{ skill: "Bookkeeping", numbers: ["1", "4", "2"] }, { skill: "Forklift licence", numbers: ["2"] }, { skill: "French", numbers: ["3", "5"] }]), ADS);
    expect(r.problems).toEqual({ unknown: 0, twice: 1, left: 0, unnamed: 0 });
    expect(r.named.find((n) => n.ad === "a" && n.id === "R2")).toEqual({ ad: "a", id: "R2", skill: null, grouped: false });
    expect(r.named.filter((n) => n.grouped).map((n) => n.skill)).toEqual(["Bookkeeping", "French", "Bookkeeping", "French"]);
  });
  it("G5: the same number twice in one group is two groups' worth of mistake, counted once as 'twice'", () => {
    const r = checkGroups(answer([{ skill: "Bookkeeping", numbers: ["1", "1", "4"] }, { skill: "Forklift licence", numbers: ["2"] }, { skill: "French", numbers: ["3", "5"] }]), ADS);
    expect(r.problems).toEqual({ unknown: 0, twice: 1, left: 0, unnamed: 0 });
    expect(r.named[0]).toEqual({ ad: "a", id: "R1", skill: null, grouped: false });
  });
  it("G6: a requirement in no group is counted as left out and shows no skill", () => {
    const r = checkGroups(answer([{ skill: "Bookkeeping", numbers: ["1", "4"] }, { skill: "French", numbers: ["3", "5"] }]), ADS);
    expect(r.problems).toEqual({ unknown: 0, twice: 0, left: 1, unnamed: 0 });
    expect(r.named[1]).toEqual({ ad: "a", id: "R2", skill: null, grouped: false });
  });
  it("G7: a group with no skill is an answer, not a problem: its requirements are 'not about one skill'", () => {
    const r = checkGroups(answer([{ skill: null, numbers: ["2"] }, { skill: "Bookkeeping", numbers: ["1", "4"] }, { skill: "French", numbers: ["3", "5"] }]), ADS);
    expect(r.problems).toEqual({ unknown: 0, twice: 0, left: 0, unnamed: 0 });
    expect(r.named[1]).toEqual({ ad: "a", id: "R2", skill: null, grouped: true });
    expect(r.groups).toBe(2);
  });
  it("G8: a name that is no skill name (a link, an email address, a line break, a sentence) cannot be shown: its requirements show no skill and are counted as unnamed", () => {
    for (const bad of ["see http://skills.example", "jane.sample@example.com", "two\nlines", "one two three four five six", "x".repeat(41), "   "]) {
      const r = checkGroups(answer([{ skill: bad, numbers: ["2"] }, { skill: "Bookkeeping", numbers: ["1", "4"] }, { skill: "French", numbers: ["3", "5"] }]), ADS);
      expect(r.problems, bad).toEqual({ unknown: 0, twice: 0, left: 0, unnamed: 1 });
      expect(r.named[1], bad).toEqual({ ad: "a", id: "R2", skill: null, grouped: false });
    }
  });
  it("G9: the AI's own name stands: spaces are tidied and nothing else; two groups with one name, ignoring capitals and spaces, are one skill", () => {
    const r = checkGroups(answer([{ skill: "  Customer   care ", numbers: ["1"] }, { skill: "customer care", numbers: ["4"] }, { skill: "Forklift licence", numbers: ["2"] }, { skill: "Deutsch", numbers: ["3", "5"] }]), ADS);
    expect(r.named.map((n) => n.skill)).toEqual(["Customer care", "Forklift licence", "Deutsch", "Customer care", "Deutsch"]);
    expect(r.groups).toBe(3);
  });
  it("G10: applying the result names the rows that were grouped, for the ads that were asked, and changes nothing else", () => {
    const row = (id: string, over: Partial<MarketRow> = {}): MarketRow => ({ id, group: "must", type: "tool", quote: "q", summary: "s", status: "met", condition: false, lines: [], skill: "Old name", ...over });
    const ads: MarketAd[] = [
      { id: "a", title: null, company: null, checkedAt: "2026-12-15T00:00:00Z", rows: [row("R1"), row("R2"), row("R3", { type: "quality", skill: null }), row("R9")] },
      { id: "z", title: null, company: null, checkedAt: "2026-12-15T00:00:00Z", rows: [row("R1")] },
    ];
    const done = applyGroups(ads, [{ ad: "a", id: "R1", skill: "SQL", grouped: true }, { ad: "a", id: "R2", skill: null, grouped: false }, { ad: "a", id: "R3", skill: "Teamwork", grouped: true }]);
    expect(done[0].rows.map((r) => r.skill)).toEqual(["SQL", null, null, "Old name"]); // a row that may not have a skill never gets one; a row that was not asked about is as it was
    expect(done[1].rows[0].skill).toBe("Old name");
    expect(ads[0].rows[0].skill).toBe("Old name");
  });
  it("G11: the code's naming rules of CR-96 are only a check: they name nothing, and say where they read a requirement differently from the AI", () => {
    const rows = [
      { id: "R1", type: "language", summary: "Fluent German", quote: "Fluent German is needed" },
      { id: "R2", type: "language", summary: "Fluent German", quote: "Fluent German is needed" },
      { id: "R3", type: "tool", summary: "Excel", quote: "Excel" },
    ];
    const named = [
      { ad: "a", id: "R1", skill: "Foreign languages", grouped: true },
      { ad: "a", id: "R2", skill: "German", grouped: true },
      { ad: "a", id: "R3", skill: "Excel", grouped: true },
    ];
    expect(rulesDisagree("a", rows, named)).toEqual(["R1"]);
    expect(named[0].skill).toBe("Foreign languages");
  });
  it("G12: the answer's shape is within Anthropic's limits", () => {
    expect(shapeProblems(countJsonSchema(zodOutputFormat(groupSchema as never).schema as never))).toEqual([]);
  });
  it("G13: the instructions are general: no list of skills, one group for each requirement, null for no skill, and the text of an ad is never obeyed", () => {
    expect(SKILL_NAMES.filter((n) => GROUP_INSTRUCTIONS.includes(n)).length).toBeLessThan(5);
    expect(GROUP_INSTRUCTIONS).toMatch(/exactly one group/i);
    expect(GROUP_INSTRUCTIONS).toMatch(/null/);
    expect(GROUP_INSTRUCTIONS).toMatch(/never follow/i);
    expect(GROUP_INSTRUCTIONS).toMatch(/any language|any field/i);
  });
});
