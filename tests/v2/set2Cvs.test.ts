import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cvLogicalLines } from "@/lib/v2/cvLines";

// CR-53 part D.2: the two invented CVs of SET-2, written to the reviewer's description. They are committed (they describe no real person), unlike the owner's CV and the ads.
//  CV-X: a product analyst in London, United Kingdom: about 3 years as a data analyst in e-commerce, SQL, Python, Tableau, A/B tests, one side project shipped; STATES "Available from March 2027,
//        full-time, right to work in the UK"; languages English (native) and Spanish (B1).
//  CV-Y: a recent graduate in computer science from Bengaluru: one internship in software development and two student projects; states NO availability, NO hours and NO permit, and only the city in the
//        header (no country anywhere); languages English (fluent) and Hindi (native).
// Reserved fakes only: the one email jane.sample@example.com, no phone number. The lines are the ones the SET-2 script reads (contact details removed, byWidth off).

const read = (name: string) => fs.readFileSync(path.join(process.cwd(), "fixtures/synthetic-cvs/set2", name), "utf8");
const X = read("cv-x-analyst.txt");
const Y = read("cv-y-graduate.txt");
const linesOf = (t: string) => cvLogicalLines(t, { byWidth: false }).lines;

describe("CR-53 D.2: CV-X, the analyst in London", () => {
  it("X1: it states the place, the availability and the right to work, in the reviewer's words", () => {
    expect(X).toContain("London, United Kingdom");
    expect(X).toContain("Available from March 2027, full-time, right to work in the UK");
  });
  it("X2: about 3 years as a data analyst in e-commerce, with SQL, Python, Tableau and A/B tests, and one side project", () => {
    expect(X).toMatch(/2023-2026 Data Analyst, [^\n]*/);
    for (const w of ["SQL", "Python", "Tableau", "A/B"]) expect(X).toContain(w);
    expect(X.match(/^Side project:/gm)).toHaveLength(1);
  });
  it("X3: the languages are English (native) and Spanish (B1)", () => {
    expect(X).toContain("Languages: English (native), Spanish (B1)");
  });
});

describe("CR-53 D.2: CV-Y, the graduate in Bengaluru", () => {
  it("Y1: computer science, one internship in software development and two student projects", () => {
    expect(Y).toMatch(/Computer Science/);
    expect(Y.match(/Software Development Intern/g)).toHaveLength(1);
    expect(Y.match(/^Student project:/gm)).toHaveLength(2);
  });
  it("Y2: only the city in the header: Bengaluru, and no country anywhere", () => {
    expect(linesOf(Y).slice(0, 3).map((l) => l.text).join("\n")).toContain("Bengaluru");
    expect(Y).not.toMatch(/India|Indian|United|Kingdom|\bUK\b|\bUS\b|Germany/);
  });
  it("Y3: no availability, no hours, no permit, no start, no relocation, no contract wish", () => {
    expect(Y).not.toMatch(/availab|full-time|part-time|hours|visa|permit|right to work|work authori|notice|relocat|immediate|start date|from (January|February|March|April|May|June|July|August|September|October|November|December)|sponsor|citizen|national/i);
  });
  it("Y4: the languages are English (fluent) and Hindi (native)", () => {
    expect(Y).toContain("Languages: English (fluent), Hindi (native)");
  });
});

describe("CR-53 D.2: both CVs", () => {
  const both = { X, Y };
  it("B1: reserved fakes only: one email, jane.sample@example.com, and no phone number or web address", () => {
    for (const [name, t] of Object.entries(both)) {
      expect([...t.matchAll(/\S+@\S+/g)].map((m) => m[0]), name).toEqual(["jane.sample@example.com"]);
      expect(t, name).not.toMatch(/\+\d|\(\d{2,}\)|\b\d{5,}\b|\b\d{3,4}[\s-]\d{3,4}[\s-]\d{3,4}\b/); // a phone number (a year range such as 2021-2025 is not one)
      expect(t, name).not.toMatch(/https?:|www\.|linkedin|github\.com/i);
    }
  });
  it("B2: every physical line is its own logical line (nothing is joined), and the ids run L1, L2, ...", () => {
    for (const [name, t] of Object.entries(both)) {
      const physical = t.split("\n").filter((l) => l.trim() !== "" && !l.includes("@")); // the contact line is removed by the app's redaction
      const lines = linesOf(t);
      lines.forEach((l, i) => expect(l.id, name).toBe(`L${i + 1}`));
      expect(lines.every((l) => l.from.length === 1), `${name}: a line was joined`).toBe(true);
      expect(lines.length, name).toBeGreaterThanOrEqual(physical.length - 1);
    }
  });
  it("B3: the two are different people with different names and none is a real name (both are 'Sample')", () => {
    expect(X.split("\n")[0]).toMatch(/^\S+ Sample/);
    expect(Y.split("\n")[0]).toMatch(/^\S+ Sample/);
    expect(X.split("\n")[0]).not.toBe(Y.split("\n")[0]);
  });
});
