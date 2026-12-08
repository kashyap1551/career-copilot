import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { logicalLines } from "@/lib/v2/logicalLines";

// CR-44 part E: the CV's physical lines (as a PDF wrapped them) become logical lines: one line for one thing. The examples are invented ("Sam Example");
// the owner's own CV is only read when it is on this computer (the last test), and nothing of its text is written here.
//
// HAND-WORKED EXPECTATIONS (physical line -> logical line)
//  A wrapped sentence: a line that does not end with . ! ? and is followed by a line that starts with a small letter is one line.
//  A line that ends with a joining word (and, or, of, with, to, the, und, oder ...) or a comma or a "&" is joined with the next line even when that one
//  starts with a capital: "... Git and" + "GitHub, CI, ..." is one line.
//  A line that ends with a hyphen after a letter is joined without a space: "privacy-" + "first" gives "privacy-first".
//  Never joined: a bullet line (starts with a bullet sign or "- "), a heading (a known section word, or short with no punctuation), a "Label: ..." line, a
//  line that starts with a year, and a line after one that ends with . ! ?. A bullet's own wrapped second line IS joined to the bullet.
//  Ids are L1, L2, ... in order. A joined line says which physical lines it came from (1-based, as numberLines counts them).
//  Notes: a line with more ")" than "(" has a lost opening bracket; more "(" than ")" a lost closing bracket.

const run = (text: string) => logicalLines(text);
const texts = (text: string) => run(text).lines.map((l) => l.text);

describe("CR-44 logicalLines", () => {
  it("LL1: a sentence the PDF wrapped is one line, and a line ending in 'and' joins a line that starts with a capital", () => {
    const out = texts(["Technical: Python and SQL basics, dashboards in Tableau, Git and", "GitHub, CI, automated testing (pytest, Selenium), Docker.", "Built a small tool that reads a spreadsheet and sends the", "totals to a chat channel every morning."].join("\n"));
    expect(out).toEqual(["Technical: Python and SQL basics, dashboards in Tableau, Git and GitHub, CI, automated testing (pytest, Selenium), Docker.", "Built a small tool that reads a spreadsheet and sends the totals to a chat channel every morning."]);
  });

  it("LL2: a hyphen at the end joins without a space; a comma at the end joins; a bullet's second line joins the bullet", () => {
    expect(texts("Kept the product privacy-\nfirst and simple.")).toEqual(["Kept the product privacy-first and simple."]);
    expect(texts("Languages: English (fluent),\nGerman (learning)")).toEqual(["Languages: English (fluent), German (learning)"]);
    expect(texts("• Wrote tests for the order form and fixed\nthree bugs\n• Reviewed pull requests")).toEqual(["• Wrote tests for the order form and fixed three bugs", "• Reviewed pull requests"]);
  });

  it("LL3: bullets, headings, labels, years and sentence ends are kept apart", () => {
    const text = ["Profile", "Student who builds small tools.", "Experience", "2024-2025 Intern, Example Works", "Wrote scripts for the weekly report.", "- Helped three teams", "- Wrote the guide", "Skills", "Languages: English (native)", "Tools: Git, Docker"].join("\n");
    expect(texts(text)).toEqual(["Profile", "Student who builds small tools.", "Experience", "2024-2025 Intern, Example Works", "Wrote scripts for the weekly report.", "- Helped three teams", "- Wrote the guide", "Skills", "Languages: English (native)", "Tools: Git, Docker"]);
  });

  it("LL4: ids run L1, L2, ... and a joined line names its physical lines; nothing is lost", () => {
    const out = run("First line of a thought that\ncontinues here.\nSecond thing.");
    expect(out.lines.map((l) => l.id)).toEqual(["L1", "L2"]);
    expect(out.lines.map((l) => l.from)).toEqual([[1, 2], [3]]);
    const words = (s: string) => s.split(/\s+/).filter(Boolean);
    expect(words(out.lines.map((l) => l.text).join(" "))).toEqual(words("First line of a thought that continues here. Second thing."));
  });

  it("LL5: a skills line keeps every skill when it wraps over three physical lines", () => {
    const out = texts("Technical: JavaScript, TypeScript, React, REST APIs, JSON, SQL,\nGit and\nGitHub, Docker, Linux, automated testing (Vitest, Playwright), CI.");
    expect(out).toHaveLength(1);
    for (const skill of ["JavaScript", "TypeScript", "React", "REST APIs", "JSON", "SQL", "Git", "GitHub", "Docker", "Linux", "Vitest", "Playwright", "CI"]) expect(out[0]).toContain(skill);
  });

  it("LL5b: a list the PDF broke in the middle goes on with 'item,' on the next line and is one line; two sentences are not joined by that rule", () => {
    expect(texts("Technical: TypeScript, JavaScript, React, REST\nAPIs, Git and\nGitHub, Docker basics.")).toEqual(["Technical: TypeScript, JavaScript, React, REST APIs, Git and GitHub, Docker basics."]);
    expect(texts("Worked with the team, the suppliers, the buyers\nSolved problems daily")).toEqual(["Worked with the team, the suppliers, the buyers", "Solved problems daily"]);
  });

  it("LL6: a lost bracket is noted, with the line it is in", () => {
    const out = run("Tools: Git, automated testing Vitest, Playwright), SQL.\nBuilt a thing (for a class.\nAll fine (here).");
    expect(out.notes).toEqual([
      { id: "L1", kind: "lost-opening-bracket" },
      { id: "L2", kind: "lost-closing-bracket" },
    ]);
  });

  it("LL7: empty and spaced lines are dropped, as numberLines does; an empty text gives no lines", () => {
    expect(run("").lines).toEqual([]);
    expect(texts("  One  \n\n   \nTwo")).toEqual(["One", "Two"]);
  });

  it.skipIf(!existsSync("fixtures/private-cvs/owner-test.txt"))("LL8: on the owner's own test CV (this computer only): fewer lines, no word lost, the wrapped skills line is one line", () => {
    const text = readFileSync("fixtures/private-cvs/owner-test.txt", "utf8");
    const physical = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const out = run(text);
    expect(out.lines.length).toBeLessThan(physical.length);
    const words = (s: string) => s.split(/\s+/).filter(Boolean).join(" ").replace(/- /g, "-");
    expect(words(out.lines.map((l) => l.text).join(" "))).toBe(words(physical.join(" ")));
    expect(out.lines.filter((l) => /Git/.test(l.text) && /GitHub/.test(l.text) && /JavaScript/.test(l.text))).toHaveLength(1);
    expect(out.notes.length).toBeGreaterThan(0);
  });

  // ---- CR-45 part 4.1: a line the PDF wrapped between two capitalised words ("... built with Claude" + "Code ..."): joined when the line runs to the full width of
  // the CV (at least 90% of its longest line, and at least 60 characters), does not end with . ! ? and the next line is not a heading, bullet, label or year.
  // The examples are invented; the lengths are counted by hand below.

  const FULL = "Wrote the order dashboard for the support team and kept it running smoothly with Cypress"; // 88 characters: the longest line of the first example

  it("LL9: a full-width line that stops between two capitalised words joins the next line; a short one does not", () => {
    expect(FULL).toHaveLength(88);
    const out = texts(["Sam Example", "Experience", "Junior Developer, Example Shop, Hamburg", FULL, "Code reviews were done by two other developers on the team.", "Packed boxes."].join("\n"));
    // 39 characters is under 90% of 88 (79), so line 3 stays alone; line 4 is 88 and ends with a word, so line 5 joins it; line 5 ends with a full stop, so line 6 stays
    expect(out).toEqual(["Sam Example", "Experience", "Junior Developer, Example Shop, Hamburg", `${FULL} Code reviews were done by two other developers on the team.`, "Packed boxes."]);
  });

  it("LL10: 'GitHub' + 'Actions.' joins", () => {
    const line = "Tested the web app with Playwright and Vitest and deployed every change with GitHub"; // 83 characters, the longest line: 100% of itself
    expect(line.length).toBeGreaterThanOrEqual(60);
    expect(texts(["Skills", line, "Actions."].join("\n"))).toEqual(["Skills", `${line} Actions.`]);
  });

  it("LL11: a full-width line is NOT joined when it ends with a full stop, or when the next line is a bullet, a label, a year or a heading", () => {
    const full = "Wrote the order dashboard for the support team and kept it running smoothly with Cypress";
    for (const next of ["• Reviewed pull requests", "Skills: Python, SQL", "2021 Example Shop", "Education"]) expect(texts([full, next].join("\n"))).toEqual([full, next]);
    expect(texts([`${full}.`, "Code reviews followed."].join("\n"))).toEqual([`${full}.`, "Code reviews followed."]);
  });

  it("LL12: width is judged against the CV's own longest line: in a CV of short lines nothing is joined by width", () => {
    expect(texts(["Junior Developer, Example Shop", "Packed boxes", "Wrote tests"].join("\n"))).toEqual(["Junior Developer, Example Shop", "Packed boxes", "Wrote tests"]);
  });

  it("LL13: the width rule can be switched off (the Day 0 set does): the same lines then stay apart", () => {
    const full = "Wrote the order dashboard for the support team and kept it running smoothly with Cypress";
    expect(logicalLines(`${full}\nCode reviews followed`, { byWidth: false }).lines.map((l) => l.text)).toEqual([full, "Code reviews followed"]);
    expect(logicalLines(`${full}\nCode reviews followed`).lines).toHaveLength(1);
  });
});
