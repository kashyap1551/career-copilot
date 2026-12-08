import { describe, expect, it } from "vitest";
import { buildV2Cv, evidenceFor, keepUnconfirmed, monthsWorked, pickLine, sectionsOf, totalYears } from "@/lib/v2/cvProfile";
import type { LogicalLine } from "@/lib/v2/logicalLines";
import type { CvRead } from "@/lib/v2/schemas";

// CR-45 part 4: the v2 CV reading, after the AI. Plain code checks every item's words in the lines it cites, sorts the skills, and fills the profile.
// No AI call here: the "reading" is a stand-in written by hand. The CV is invented ("Sam Example"), the same shape as a real one: a skills section, a
// writing section, a project that mentions a CSV export, an experience line that mentions picking and packing.
//
// THE CV (logical lines, L1 to L16):
//  L1 Sam Example | L2 Junior product analyst, Hamburg, Germany | L3 Experience | L4 Working Student, Example Shop, Hamburg, 2022 - 2024
//  L5 Pick and pack customer orders in a hub. | L6 Projects | L7 Order Tracker: a dashboard with a CSV export for the team | L8 Education
//  L9 B.Sc. Business Administration, University of Example, 2018 - 2021 | L10 M.A. Marketing, University of Example, expected 2027 | L11 Skills
//  L12 Technical: JavaScript, TypeScript, SQL, Git and GitHub, React. | L13 Business: competitor analysis, pricing research, HubSpot.
//  L14 Languages: English (fluent), German (B1), Hindi | L15 Writing | L16 Blog on Medium about product thinking
// SECTIONS (a heading line starts a section and belongs to it): L1, L2 none; L3 to L5 experience; L6, L7 projects; L8 to L10 education; L11 to L14 skills;
//  L15, L16 writing.
const TEXT = [
  "Sam Example",
  "Junior product analyst, Hamburg, Germany",
  "Experience",
  "Working Student, Example Shop, Hamburg, 2022 - 2024",
  "Pick and pack customer orders in a hub.",
  "Projects",
  "Order Tracker: a dashboard with a CSV export for the team",
  "Education",
  "B.Sc. Business Administration, University of Example, 2018 - 2021",
  "M.A. Marketing, University of Example, expected 2027",
  "Skills",
  "Technical: JavaScript, TypeScript, SQL, Git and GitHub, React.",
  "Business: competitor analysis, pricing research, HubSpot.",
  "Languages: English (fluent), German (B1), Hindi",
  "Writing",
  "Blog on Medium about product thinking",
];
const LINES: LogicalLine[] = TEXT.map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
const skill = (name: string, group: "tool" | "method" | "domain", lines: string[]) => ({ name, group, lines });

const READ: CvRead = {
  location: { text: "Hamburg, Germany", lines: ["L2"] },
  languages: [
    { language: "English", level: "fluent", lines: ["L14"] },
    { language: "German", level: "B1", lines: ["L14"] },
    { language: "Hindi", level: null, lines: ["L14"] },
  ],
  education: [
    { what: "B.Sc. Business Administration", lines: ["L9"] },
    { what: "M.A. Marketing", lines: ["L10"] },
  ],
  experience: [{ role: "Working Student", organisation: "Example Shop", dates: "2022 - 2024", lines: ["L4", "L5"] }],
  projects: [{ name: "Order Tracker", lines: ["L7"] }],
  skills: [
    skill("JavaScript", "tool", ["L12"]), skill("TypeScript", "tool", ["L12"]), skill("SQL", "tool", ["L12"]), skill("Git", "tool", ["L12"]), skill("GitHub", "tool", ["L12"]),
    skill("React", "tool", ["L12"]), skill("HubSpot", "tool", ["L13"]), skill("competitor analysis", "method", ["L13"]), skill("pricing research", "method", ["L13"]),
    // noise: named in the experience, projects or writing sections, not in the skills section
    skill("Pick and pack", "method", ["L5"]), skill("Medium", "tool", ["L16"]), skill("CSV export", "tool", ["L7"]),
    // refused by the check
    skill("Docker", "tool", ["L99"]), skill("Tableau", "tool", ["L12"]), skill("Excel", "tool", []),
  ],
};
const NOW = new Date("2026-12-06T00:00:00Z");
const names = (xs: { text: string }[]) => xs.map((x) => x.text);

describe("CR-45 v2 CV reading, after the AI", () => {
  it("CP1: sections: a heading starts a section and belongs to it; lines before the first heading belong to none", () => {
    const s = sectionsOf(LINES);
    expect([s.get("L1"), s.get("L2")]).toEqual([null, null]);
    expect(["L3", "L4", "L5"].map((id) => s.get(id))).toEqual(["experience", "experience", "experience"]);
    expect(["L6", "L7"].map((id) => s.get(id))).toEqual(["projects", "projects"]);
    expect(["L11", "L12", "L13", "L14"].map((id) => s.get(id))).toEqual(["skills", "skills", "skills", "skills"]);
    expect([s.get("L15"), s.get("L16")]).toEqual(["writing", "writing"]);
  });

  it("CP2: the nine real skills are chips, grouped; the three noise items are NOT skills (they stay in their own sections)", () => {
    const cv = buildV2Cv(READ, LINES, NOW);
    expect(names(cv.skills)).toEqual(["JavaScript", "TypeScript", "SQL", "Git", "GitHub", "React", "HubSpot", "competitor analysis", "pricing research"]);
    expect(cv.skills.filter((s) => s.group === "tool")).toHaveLength(7);
    expect(cv.skills.filter((s) => s.group === "method")).toHaveLength(2);
    for (const noise of ["Pick and pack", "Medium", "Hashnode", "CSV export"]) expect(names(cv.skills), noise).not.toContain(noise);
    expect(names(cv.elsewhere)).toEqual(["Pick and pack", "Medium", "CSV export"]); // not lost: shown nowhere as a skill, kept for the sections
  });

  it("CP3: what the check refuses is kept and marked, never dropped: an unknown line, words not in the cited line, no line", () => {
    const cv = buildV2Cv(READ, LINES, NOW);
    expect(cv.unconfirmed.map((u) => [u.item.text, u.reason])).toEqual([
      ["Docker", "unknown-line"],
      ["Tableau", "words-not-in-lines"],
      ["Excel", "no-line"],
    ]);
  });

  it("CP4: the profile: languages with levels, the place, the total years, the education level", () => {
    const cv = buildV2Cv(READ, LINES, NOW);
    expect(cv.profile.languages).toEqual([{ language: "English", level: "fluent" }, { language: "German", level: "B1" }, { language: "Hindi", level: null }]);
    expect(cv.profile.place).toBe("Hamburg, Germany");
    expect(cv.profile.years).toBe(2); // 2022 - 2024: 24 months
    expect(cv.profile.education).toEqual({ completed: "Bachelor", inProgress: "Master" }); // the 2027 degree is "expected": in progress, not completed
  });

  it("CP5: experience and projects are checked too: a role that the cited lines do not say is refused; a good one stays", () => {
    const bad: CvRead = { ...READ, experience: [{ role: "Head of Sales", organisation: null, dates: null, lines: ["L4"] }], projects: [{ name: "Moon Base", lines: ["L7"] }] };
    const cv = buildV2Cv(bad, LINES, NOW);
    expect(cv.unconfirmed.filter((u) => u.item.kind !== "skill").map((u) => [u.item.kind, u.item.text, u.reason])).toEqual([
      ["experience", "Head of Sales", "words-not-in-lines"],
      ["project", "Moon Base", "words-not-in-lines"],
    ]);
    expect(cv.profile.years).toBeNull(); // the refused role's dates are not used
    expect(buildV2Cv(READ, LINES, NOW).experience.map((e) => e.text)).toEqual(["Working Student"]);
  });

  it("CP6: a place or a language that no line says is refused, and the profile stays empty for it", () => {
    const bad: CvRead = { ...READ, location: { text: "Berlin", lines: ["L2"] }, languages: [{ language: "French", level: "B2", lines: ["L14"] }] };
    const cv = buildV2Cv(bad, LINES, NOW);
    expect(cv.profile.place).toBeNull();
    expect(cv.profile.languages).toEqual([]);
    expect(cv.unconfirmed.filter((u) => u.item.kind !== "skill").map((u) => u.item.text)).toEqual(["Berlin", "French"]);
  });

  it("CP7: Keep (the stricter rule of CR-45b): a kept item is marked 'kept by you'; whatever line it cites, it is 'your word' and NOT evidence, because the check refused it", () => {
    const cv = buildV2Cv(READ, LINES, NOW);
    const tableau = keepUnconfirmed(cv, 1); // cites L12, which exists, but the word Tableau is not in it
    expect(tableau.skills.find((s) => s.text === "Tableau")).toMatchObject({ keptByYou: true, evidence: false });
    const docker = keepUnconfirmed(cv, 0); // cites L99, which does not exist
    expect(docker.skills.find((s) => s.text === "Docker")).toMatchObject({ keptByYou: true, evidence: false });
    const excel = keepUnconfirmed(cv, 2); // cites no line
    expect(excel.skills.find((s) => s.text === "Excel")).toMatchObject({ keptByYou: true, evidence: false });
    // kept items leave the list; the others stay; the original is not changed
    expect(docker.unconfirmed.map((u) => u.item.text)).toEqual(["Tableau", "Excel"]);
    expect(cv.unconfirmed).toHaveLength(3);
    // every checked item has evidence and is not marked
    expect(cv.skills.every((s) => s.evidence && !s.keptByYou)).toBe(true);
  });

  it("CP7b: Pick the line: the person points to a line; if it holds the item's words the item has evidence on that line, otherwise nothing changes", () => {
    const cv = keepUnconfirmed(buildV2Cv(READ, LINES, NOW), 1); // Tableau, kept, no evidence
    const wrong = pickLine(cv, "skill", "Tableau", "L12", LINES); // L12 does not hold "Tableau"
    expect(wrong.ok).toBe(false);
    expect(wrong.cv).toBe(cv);
    const withTableau: LogicalLine[] = [...LINES, { id: "L17", text: "Built monthly dashboards in Tableau", from: [17] }];
    const right = pickLine(cv, "skill", "Tableau", "L17", withTableau);
    expect(right.ok).toBe(true);
    expect(right.cv.skills.find((s) => s.text === "Tableau")).toMatchObject({ keptByYou: true, evidence: true, lines: ["L17"] });
    expect(pickLine(cv, "skill", "Tableau", "L99", withTableau).ok).toBe(false); // no such line
    expect(pickLine(cv, "skill", "Nothing", "L17", withTableau).ok).toBe(false); // no such item
    expect(pickLine(cv, "skill", "SQL", "L12", LINES).ok).toBe(false); // an item the check confirmed is not picked again
  });

  it("CP7c: a kept item without a valid line never counts as evidence: the lines that can make a requirement 'met' come only from items with evidence", () => {
    const cv0 = buildV2Cv(READ, LINES, NOW);
    expect(evidenceFor(cv0, "SQL")).toEqual(["L12"]);
    expect(evidenceFor(cv0, "sql")).toEqual(["L12"]); // case does not matter
    expect(evidenceFor(cv0, "Docker")).toBeNull(); // refused, not kept
    const kept = keepUnconfirmed(keepUnconfirmed(cv0, 0), 0); // Docker, then Tableau
    expect(kept.skills.map((s) => s.text)).toContain("Docker");
    expect(evidenceFor(kept, "Docker")).toBeNull(); // kept, "your word": no evidence
    expect(evidenceFor(kept, "Tableau")).toBeNull();
    const withLine: LogicalLine[] = [...LINES, { id: "L17", text: "Built monthly dashboards in Tableau", from: [17] }];
    expect(evidenceFor(pickLine(kept, "skill", "Tableau", "L17", withLine).cv, "Tableau")).toEqual(["L17"]);
  });

  it("CP8: a CV with no skills section: every checked skill is a skill (the section rule only applies when the CV has a skills section)", () => {
    const flat: LogicalLine[] = ["Sam Example", "Built dashboards with React and wrote SQL every day."].map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
    const read: CvRead = { ...READ, location: null, languages: [], education: [], experience: [], projects: [], skills: [skill("React", "tool", ["L2"]), skill("SQL", "tool", ["L2"])] };
    expect(names(buildV2Cv(read, flat, NOW).skills)).toEqual(["React", "SQL"]);
  });

  it("CP10: the skills headings of CR-45b: Tools, Tech stack, Core skills, Competencies, Skills and tools, Kenntnisse, Fähigkeiten, IT-Kenntnisse, EDV-Kenntnisse each make a skills section", () => {
    for (const heading of ["Tools", "Tech stack", "Core skills", "Competencies", "Skills and tools", "Kenntnisse", "Fähigkeiten", "IT-Kenntnisse", "EDV-Kenntnisse", "Skills"]) {
      const ls: LogicalLine[] = ["Sam Example", "Projects", "Built a dashboard with Tableau for the team.", heading, "Python, SQL"].map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
      const read: CvRead = { ...READ, location: null, languages: [], education: [], experience: [], projects: [], skills: [skill("SQL", "tool", ["L5"]), skill("Tableau", "tool", ["L3"])] };
      const cv = buildV2Cv(read, ls, NOW);
      expect([heading, names(cv.skills), names(cv.elsewhere)]).toEqual([heading, ["SQL"], ["Tableau"]]); // SQL stands under the heading, Tableau only under Projects
    }
  });

  it("CP9: a one- or two-letter skill is checked as a whole word, not as part of another word", () => {
    const ls: LogicalLine[] = ["Skills", "Technical: R, Go and Python."].map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
    const read: CvRead = { ...READ, location: null, languages: [], education: [], experience: [], projects: [], skills: [skill("R", "tool", ["L2"]), skill("Go", "tool", ["L2"]), skill("C", "tool", ["L2"])] };
    const cv = buildV2Cv(read, ls, NOW);
    expect(names(cv.skills)).toEqual(["R", "Go"]);
    expect(cv.unconfirmed.map((u) => u.item.text)).toEqual(["C"]); // "C" is not a whole word of that line
  });
});

describe("CR-45 total years of work", () => {
  // HAND-WORKED. A year without a month counts as July of that year (the middle: not generous, not stingy), so "2019-2021" is exactly 24 months.
  // With months: whole months between. "present" is the month of NOW (December 2026). Overlaps are merged, so two jobs at once do not count twice.
  // A single year, or text that is not a range, gives nothing (null).
  it("TY1: year ranges", () => {
    expect(monthsWorked(["2019-2021"], NOW)).toBe(24);
    expect(monthsWorked(["2019 – 2021"], NOW)).toBe(24);
    expect(monthsWorked(["2020"], NOW)).toBeNull();
  });
  it("TY2: months", () => {
    expect(monthsWorked(["Jan 2020 - Mar 2022"], NOW)).toBe(26); // January 2020 to March 2022: 2 years and 2 months
    expect(monthsWorked(["03/2020 - 08/2021"], NOW)).toBe(17);
    expect(monthsWorked(["März 2021 – Juni 2021"], NOW)).toBe(3);
  });
  it("TY3: until now", () => {
    expect(monthsWorked(["Jun 2025 - present"], NOW)).toBe(18); // June 2025 to December 2026
    expect(monthsWorked(["2025 – heute"], NOW)).toBe(17); // July 2025 to December 2026
  });
  it("TY4: overlaps are merged and nothing parsable gives null", () => {
    expect(monthsWorked(["2019-2021", "2020-2022"], NOW)).toBe(36); // 2019 to 2022
    expect(monthsWorked(["2019-2021", "2023-2024"], NOW)).toBe(36); // 24 + 12
    expect(monthsWorked([null, "since forever"], NOW)).toBeNull();
    expect(totalYears(["Jan 2020 - Mar 2022"], NOW)).toBe(2.2); // 26 months = 2.17 years, one decimal
    expect(totalYears([], NOW)).toBeNull();
  });
});
