import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EMAIL, PHONE, WEB } from "@/scripts/ats/fixtures";
import { checkPdf } from "@/lib/v2/ats/check";
import { readPdf } from "@/lib/v2/ats/read";
import type { CheckId, PdfDoc, PdfItem, PdfPage, Status } from "@/lib/v2/ats/types";
import * as W from "@/lib/v2/ats/wording";

// CR-109: the CV file check on files made in other ways (fixtures/ats-exports/, docs/ats/EXPORTS.md). EXPECTED is what a careful reader says is right, written by hand BEFORE the files were checked
// (docs/ats/EXPORTS.md). Where the first run differed, the page says whether the code was wrong or the hand count was; this table is the table AFTER that decision, never changed to fit the code:
//  - chromium-design-two-column: the headings are set with spaced capitals, and the reader gets "S K I L L S": software would not find them either, so "problem" stands (the hand count said "pass"
//    and was wrong), but the check must SAY why (HEADINGS_APART), not "no heading was found".
//  - chromium-design-scattered: the code said order "pass" (one jump back up); the hand count "look" was right (the name and the top of the page come last).
//  - latex-like: the hand count said fonts "look" (the "fi" and "fl" signs come out joined). The hand count was wrong: pdf.js, the reader the check uses, writes each such sign as its two letters (E6),
//    so there is nothing to look at in this reading. No check was added for it.

const ORDER: CheckId[] = ["text", "name", "headings", "contact", "order", "fonts", "links"];
type Row = [Status, Status, Status, Status, Status, Status, Status];
const EXPECTED: Record<string, Row> = {
  //                                text       name       headings   contact    order      fonts      links
  "word-quartz":                    ["pass",   "pass",    "pass",    "pass",    "pass",    "pass",    "skipped"],
  "chromium-docs-like":             ["pass",   "pass",    "pass",    "pass",    "pass",    "pass",    "pass"],
  "chromium-design-two-column":     ["pass",   "pass",    "problem", "pass",    "look",    "pass",    "pass"],
  "chromium-design-scattered":      ["pass",   "look",    "pass",    "pass",    "look",    "pass",    "look"],
  "latex-like":                     ["pass",   "pass",    "pass",    "pass",    "pass",    "pass",    "pass"],
};

const reportOf = async (file: string) => checkPdf(await readPdf(new Uint8Array(readFileSync(`fixtures/ats-exports/${file}.pdf`))));

describe("CR-109: the files of fixtures/ats-exports/", () => {
  it("E1: the folder holds the five PDFs and the Word source, and nothing else", () => {
    expect(readdirSync("fixtures/ats-exports").sort()).toEqual([...Object.keys(EXPECTED).map((f) => `${f}.pdf`), "word-cv.docx"].sort());
  });

  it("E2: the only email, phone number and web address in them are the reserved fakes", () => {
    const all = Object.keys(EXPECTED).map((f) => readFileSync(`fixtures/ats-exports/${f}.pdf`, "latin1")).join("\n");
    const mails = [...new Set(all.match(/[\w.]+@[\w.]+\.[a-z]+/g))].filter((m) => !m.endsWith(".com") || m === EMAIL);
    expect(mails).toEqual([EMAIL]);
    expect(all.match(/\+\d[\d ]{6,}\d/g)?.every((p) => p === PHONE) ?? true).toBe(true);
    expect([...new Set(all.match(/www\.[a-z0-9./-]+/g))].every((w) => w === WEB)).toBe(true);
  });

  for (const [file, row] of Object.entries(EXPECTED)) {
    it(`E3: ${file}: the seven checks say what a careful reader says`, async () => {
      const report = await reportOf(file);
      expect(report.checks.map((c) => c.id)).toEqual(ORDER);
      expect(report.checks.map((c) => c.status), file).toEqual(row);
    });
  }

  it("E4: the Word file's text comes out as written: the words, the bullets and the contact line", async () => {
    const { text } = await reportOf("word-quartz");
    for (const part of ["Jane Sample", "Experience", "Built weekly sales reports in Excel with pivot tables", EMAIL, PHONE]) expect(text).toContain(part);
  });

  it("E5: the spaced capitals of the designer page are said as what they are (the first one the file holds is the sidebar's “S K I L L S”)", async () => {
    const headings = (await reportOf("chromium-design-two-column")).checks.find((c) => c.id === "headings")!;
    expect(headings).toMatchObject({ status: "problem", said: W.HEADINGS_APART("S K I L L S"), fix: W.HEADINGS_FIX });
  });

  it("E6: the reader writes the joined “fi” and “fl” signs of the LaTeX-like file as two letters, so the words come out whole", async () => {
    const { text } = await reportOf("latex-like");
    for (const word of ["finance", "flow", "figures", "Certified", "office", "first certificate", "final certificate"]) expect(text, word).toContain(word);
    expect(text).not.toMatch(/[\uFB00-\uFB06]/);
  });
});

// ---- the rules on small documents (all by hand) ---------------------------------------------------------------------------------------------------------------------------------------------

const item = (str: string, y: number, x = 50, size = 10): PdfItem => ({ str, x, y, width: str.length * size * 0.5, size, eol: true });
const page = (items: PdfItem[], over: Partial<PdfPage> = {}): PdfPage => ({ width: 595, items, picture: false, drawing: false, fonts: [], links: [], ...over });
const doc = (...pages: PdfPage[]): PdfDoc => ({ pages });
const TOP = [item("Jane Sample", 790, 50, 22), item("jane.sample@example.com +49 30 0000000", 760)];
const body = (a = "Experience", b = "Education", c = "Skills") => [
  item(a, 720),
  item("Counted stock at an invented shop every month", 705),
  item(b, 670),
  item("An invented degree from an invented school", 655),
  item(c, 620),
  item("Stock counting, spreadsheets", 605),
];
const check = (d: PdfDoc, id: CheckId) => checkPdf(d).checks.find((c) => c.id === id)!;

describe("CR-109: headings whose letters stand apart", () => {
  it("H1: all three set in spaced capitals: a problem, said as such; the plain ones next to them still count", () => {
    const all = check(doc(page([...TOP, ...body("E X P E R I E N C E", "E D U C A T I O N", "S K I L L S")])), "headings");
    expect(all).toMatchObject({ status: "problem", said: W.HEADINGS_APART("E X P E R I E N C E"), fix: W.HEADINGS_FIX, found: [] });
    const some = check(doc(page([...TOP, ...body("Experience", "E D U C A T I O N", "Skills")])), "headings");
    expect(some).toMatchObject({ status: "look", said: W.HEADINGS_APART("E D U C A T I O N"), found: ["Experience", "Skills"] });
  });
  it("H2: two words set apart as one run of letters (the gap between the words is lost) are read; German too", () => {
    const d = doc(page([...TOP, ...body("W O R K E X P E R I E N C E", "A U S B I L D U N G", "K E N N T N I S S E")]));
    expect(check(d, "headings")).toMatchObject({ status: "problem", said: W.HEADINGS_APART("W O R K E X P E R I E N C E") });
  });
  it("H3: letters apart that spell no heading change nothing", () => {
    const d = doc(page([...TOP, ...body("My journey", "Where I learned", "W H A T I B R I N G")]));
    expect(check(d, "headings")).toMatchObject({ status: "problem", said: W.HEADINGS_NONE });
  });
});

describe("CR-109: the top of the page comes last", () => {
  const nameLast = doc(page([...body().slice(0, 6), ...TOP]));
  it("O1: lines from the middle first, then the name and the contact line at the top: the reading jumps back up", () => {
    expect(check(nameLast, "order")).toMatchObject({ status: "look", said: W.ORDER_JUMPS, fix: W.ORDER_FIX });
  });
  it("O2: a line a little higher than the one before it (a note set at the right, a date) is not a jump", () => {
    const d = doc(page([...TOP, ...body().slice(0, 3), item("2021 - 2024", 717, 400), ...body().slice(3)]));
    expect(check(d, "order").status).toBe("pass");
  });
  it("O3: the name first, as always: pass", () => {
    expect(check(doc(page([...TOP, ...body()])), "order").status).toBe("pass");
  });
});
