import { describe, expect, it } from "vitest";
import { buildV2Cv } from "@/lib/v2/cvProfile";
import { MUST_BE_SKILLS, NOT_SKILLS, scoreCv1, type Cv1Reading } from "@/lib/v2/cv1";
import type { LogicalLine } from "@/lib/v2/logicalLines";
import type { CvRead } from "@/lib/v2/schemas";

// CR-45 part 4.8: the bar of the live check CV-1, as code (the live run itself is typed by the owner). Invented CV, stand-in reading.
//
// THE BAR (docs/v2/CV-1-PLAN.md): for the owner's CV: the 8 named skills are among the skills, none of the 4 noise items is; languages and place are filled; every item
// that is not "kept by you" has its words in its lines. For the two invented CVs: read without a refusal (the call answered and at least one skill came out).
// The check below uses an invented CV that has the eight skills in its skills part and the four noise items elsewhere.

const TEXT = [
  "Sam Example", "Based in Hamburg, Germany", "Experience", "Pick and pack customer orders in a hub.", "Projects", "Order Tracker with a CSV export", "Skills",
  "Technical: JavaScript, TypeScript, SQL, Git, GitHub.", "Business: competitor analysis, pricing research, HubSpot.", "Languages: English (fluent), German (B1)", "Writing", "Blog on Medium and Hashnode",
];
const LINES: LogicalLine[] = TEXT.map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
const sk = (name: string, line: string) => ({ name, group: "tool" as const, lines: [line] });
const GOOD: CvRead = {
  location: { text: "Hamburg, Germany", lines: ["L2"] },
  languages: [{ language: "English", level: "fluent", lines: ["L10"] }],
  education: [], experience: [], projects: [],
  skills: [sk("JavaScript", "L8"), sk("TypeScript", "L8"), sk("SQL", "L8"), sk("Git", "L8"), sk("GitHub", "L8"), sk("HubSpot", "L9"), sk("competitor analysis", "L9"), sk("pricing research", "L9"),
    sk("Pick and pack", "L4"), sk("CSV export", "L6"), sk("Medium", "L12"), sk("Hashnode", "L12")],
};
const NOW = new Date("2026-12-06T00:00:00Z");
const reading = (read: CvRead): Cv1Reading => ({ cv: buildV2Cv(read, LINES, NOW), lines: LINES });
const invented = (ok: boolean) => ({ name: "analyst", answered: ok, skills: ok ? 5 : 0 });
const by = (r: ReturnType<typeof scoreCv1>) => Object.fromEntries(r.checks.map((c) => [c.name, c.ok]));

describe("CR-45 CV-1 bar", () => {
  it("C1: the lists are the round's: 8 named skills, 4 noise items", () => {
    expect([...MUST_BE_SKILLS]).toEqual(["JavaScript", "TypeScript", "SQL", "Git", "GitHub", "HubSpot", "competitor analysis", "pricing research"]);
    expect([...NOT_SKILLS]).toEqual(["Pick and pack", "Medium", "Hashnode", "CSV export"]);
  });

  it("C2: a good reading passes every check, and says so", () => {
    const r = scoreCv1(reading(GOOD), [invented(true), invented(true)]);
    expect(r.checks.every((c) => c.ok), JSON.stringify(r.checks)).toBe(true);
    expect(r.pass).toBe(true);
  });

  it("C3: a missing named skill fails the 'eight kept' check and names it", () => {
    const read = { ...GOOD, skills: GOOD.skills.filter((s) => s.name !== "SQL") };
    const r = scoreCv1(reading(read), [invented(true), invented(true)]);
    expect(r.pass).toBe(false);
    expect(r.checks.find((c) => c.name.startsWith("The 8 named skills"))).toMatchObject({ ok: false, detail: "missing: SQL" });
  });

  it("C4: a noise item among the skills fails the 'no noise' check (case does not matter); the same words under experience are fine", () => {
    // the item is named in the skills part, so the section rule lets it through: this is what the bar is there to catch
    const lines: LogicalLine[] = [...LINES.slice(0, 9), { id: "L10", text: "Also: medium, Pick and pack", from: [10] }, ...LINES.slice(10).map((l, i) => ({ ...l, id: `L${i + 11}` }))];
    const read: CvRead = { ...GOOD, skills: [...GOOD.skills, sk("medium", "L10")] };
    const r = scoreCv1({ cv: buildV2Cv(read, lines, NOW), lines }, [invented(true), invented(true)]);
    expect(r.checks.find((c) => c.name.startsWith("None of the 4"))).toMatchObject({ ok: false });
    expect(by(scoreCv1(reading(GOOD), [invented(true), invented(true)]))["None of the 4 noise items is a skill"]).toBe(true);
  });

  it("C5: languages and the place must be filled", () => {
    expect(scoreCv1(reading({ ...GOOD, languages: [] }), [invented(true), invented(true)]).pass).toBe(false);
    expect(scoreCv1(reading({ ...GOOD, location: null }), [invented(true), invented(true)]).pass).toBe(false);
  });

  it("C6: every item that is not kept by the person has its words in its lines (an accepted item whose words are not in its lines fails)", () => {
    const cv = reading(GOOD).cv;
    const tampered = { ...cv, skills: [...cv.skills, { ...cv.skills[0], text: "Kubernetes", keptByYou: false }] };
    const r = scoreCv1({ cv: tampered, lines: LINES }, [invented(true), invented(true)]);
    expect(r.checks.find((c) => c.name.startsWith("Every item"))).toMatchObject({ ok: false, detail: "Kubernetes" });
  });

  it("C7: an invented CV that was refused or came out empty fails the bar", () => {
    expect(scoreCv1(reading(GOOD), [invented(true), invented(false)]).pass).toBe(false);
    expect(scoreCv1(reading(GOOD), [invented(true), { name: "dev", answered: true, skills: 0 }]).pass).toBe(false);
    expect(scoreCv1(reading(GOOD), [invented(true)]).pass).toBe(false); // both invented CVs are needed
  });
});
