import { describe, expect, it } from "vitest";
import { splitSkill } from "@/lib/v2/skillSplit";
import { buildV2Cv } from "@/lib/v2/cvProfile";
import type { CvRead } from "@/lib/v2/schemas";
import { toLogical } from "@/lib/v2/readCvV2";

// CR-45c part C: one skill, one item. The AI is asked to name each skill alone (lib/v2/promptsC.ts); this is the safety net in code, for an answer that still joins
// two skills or puts a level in the name. The original phrase is kept as the item's `quote`. The phrases below are the shapes of the owner's CV skills part, written
// here as plain examples; no CV line is copied into a test.
//
// HAND-WORKED (what each phrase must give):
//   "JavaScript and TypeScript basics"   split at " and ": JavaScript | TypeScript basics; the trailing level "basics" is the level of both       -> JavaScript (basics), TypeScript (basics)
//   "Git and GitHub"                     -> Git, GitHub, no level
//   "CRM (HubSpot)"                      "HubSpot" is a product name (a capital, not a level)                                                       -> CRM, HubSpot
//   "SQL basics"                         -> SQL (basics)
//   "Business Model Canvas"              no separator, no brackets, no level word                                                                   -> one item, unchanged
//   "Playwright, Vitest"                 split at ","                                                                                               -> Playwright, Vitest
//   "Power BI & Tableau"                 split at " & "                                                                                              -> Power BI, Tableau
//   "Excel/SQL"                          split at "/"                                                                                                -> Excel, SQL
//   "PR/FAQ", "CI/CD", "A/B testing"     known single names: not split at the "/"                                                                   -> one item each
//   "Pick and pack"                      a known phrase with "and" in it                                                                            -> one item
//   "Statistics (basics)"                the bracket holds a level, not a product                                                                   -> Statistics (basics)
//   "Excel (pivot tables)"               the bracket holds neither a level nor a product name: left as written                                     -> one item, unchanged
//   "automated testing (Vitest, Playwright)"                                                                                                       -> automated testing, Vitest, Playwright
//   "React and Next.js concepts"         -> React (concepts), Next.js (concepts)
//   "Python, Excel basics"               a comma does not carry a level to the item before it                                                       -> Python (no level), Excel (basics)

const names = (s: string) => splitSkill(s).map((p) => p.name);
const levels = (s: string) => splitSkill(s).map((p) => p.level);

describe("CR-45c splitSkill", () => {
  it("S1: the five phrases of the owner's CV", () => {
    expect(splitSkill("JavaScript and TypeScript basics").map((p) => [p.name, p.level])).toEqual([["JavaScript", "basics"], ["TypeScript", "basics"]]);
    expect(splitSkill("Git and GitHub").map((p) => [p.name, p.level])).toEqual([["Git", null], ["GitHub", null]]);
    expect(splitSkill("CRM (HubSpot)").map((p) => [p.name, p.level])).toEqual([["CRM", null], ["HubSpot", null]]);
    expect(splitSkill("SQL basics").map((p) => [p.name, p.level])).toEqual([["SQL", "basics"]]);
    expect(splitSkill("Business Model Canvas").map((p) => [p.name, p.level])).toEqual([["Business Model Canvas", null]]);
  });

  it("S2: every piece keeps the original phrase as its quote", () => {
    for (const p of splitSkill("JavaScript and TypeScript basics")) expect(p.quote).toBe("JavaScript and TypeScript basics");
    expect(splitSkill("CRM (HubSpot)").every((p) => p.quote === "CRM (HubSpot)")).toBe(true);
  });

  it("S3: the separators: a comma, ' & ', a slash", () => {
    expect(names("Playwright, Vitest")).toEqual(["Playwright", "Vitest"]);
    expect(names("Power BI & Tableau")).toEqual(["Power BI", "Tableau"]);
    expect(names("Excel/SQL")).toEqual(["Excel", "SQL"]);
    expect(names("automated testing (Vitest, Playwright)")).toEqual(["automated testing", "Vitest", "Playwright"]);
  });

  it("S4: known single names with a slash or an 'and' are not split", () => {
    for (const whole of ["PR/FAQ", "CI/CD", "A/B testing", "Pick and pack", "Research and development"]) expect(names(whole)).toEqual([whole]);
    expect(splitSkill("Pick and pack").map((p) => p.quote)).toEqual(["Pick and pack"]);
  });

  it("S5: a bracket with a level gives a level; a bracket with neither a level nor a product name is left as written", () => {
    expect(splitSkill("Statistics (basics)").map((p) => [p.name, p.level])).toEqual([["Statistics", "basics"]]);
    expect(names("Excel (pivot tables)")).toEqual(["Excel (pivot tables)"]);
    expect(levels("Excel (pivot tables)")).toEqual([null]);
  });

  it("S6: a level at the end belongs to the items joined with 'and' or a slash before it, not across a comma", () => {
    expect(splitSkill("React and Next.js concepts").map((p) => [p.name, p.level])).toEqual([["React", "concepts"], ["Next.js", "concepts"]]);
    expect(splitSkill("Python, Excel basics").map((p) => [p.name, p.level])).toEqual([["Python", null], ["Excel", "basics"]]);
  });

  it("S7: a name that is only a level, or empty, is left as it is; stray brackets and spaces go", () => {
    expect(names("basics")).toEqual(["basics"]);
    expect(names("  Git  ")).toEqual(["Git"]);
    expect(names("HubSpot)")).toEqual(["HubSpot"]);
  });
});

// HAND-WORKED, inside the CV reading: lines L1 "Skills", L2 "Technical: JavaScript and TypeScript basics, Git and GitHub, SQL basics", L3 "Business: CRM (HubSpot)".
// The stand-in AI answers the four joined phrases as four skills, each citing its line. After the split the words of each piece are looked for in the cited line:
// JavaScript, TypeScript, Git, GitHub, SQL, CRM and HubSpot are all in their lines -> 7 skills, 0 couldn't confirm. SQL has level basics. "Git" is named a second time
// by a plain "Git" item: it is not added twice.
describe("CR-45c the split inside the CV reading", () => {
  const lines = toLogical(["Skills", "Technical: JavaScript and TypeScript basics, Git and GitHub, SQL basics", "Business: CRM (HubSpot)"]);
  const sk = (name: string, line: string, level?: string | null) => ({ name, group: "tool" as const, lines: [line], ...(level !== undefined ? { level } : {}) });
  const read = (skills: CvRead["skills"]): CvRead => ({ location: null, languages: [], education: [], experience: [], projects: [], skills });

  it("S8: joined phrases become separate skills with their words checked in their lines; the original phrase is the quote", () => {
    const cv = buildV2Cv(read([sk("JavaScript and TypeScript basics", "L2"), sk("Git and GitHub", "L2"), sk("SQL basics", "L2"), sk("CRM (HubSpot)", "L3"), sk("Git", "L2")]), lines);
    expect(cv.skills.map((s) => s.text)).toEqual(["JavaScript", "TypeScript", "Git", "GitHub", "SQL", "CRM", "HubSpot"]);
    expect(cv.unconfirmed).toEqual([]);
    expect(cv.skills.find((s) => s.text === "SQL")?.level).toBe("basics");
    expect(cv.skills.find((s) => s.text === "TypeScript")?.quote).toBe("JavaScript and TypeScript basics");
    expect(cv.skills.find((s) => s.text === "HubSpot")?.evidence).toBe(true);
  });

  it("S9: the AI's own level field is kept when the name has none; a level in the name wins", () => {
    const cv = buildV2Cv(read([sk("SQL", "L2", "basics"), sk("Git", "L2", null), sk("TypeScript basics", "L2", "fluent")]), lines);
    expect(cv.skills.map((s) => [s.text, s.level ?? null])).toEqual([["SQL", "basics"], ["Git", null], ["TypeScript", "basics"]]);
  });

  it("S10: a piece whose own words are not in its line is a couldn't-confirm item, not a skill", () => {
    const cv = buildV2Cv(read([sk("Git and Mercurial", "L2")]), lines);
    expect(cv.skills.map((s) => s.text)).toEqual(["Git"]);
    expect(cv.unconfirmed.map((u) => [u.item.text, u.reason])).toEqual([["Mercurial", "words-not-in-lines"]]);
  });
});
