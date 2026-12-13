import { readdirSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EMAIL, FIXTURES, PHONE, WEB } from "@/scripts/ats/fixtures";
import { buildPdf } from "@/scripts/ats/pdfWriter";
import { checkPdf } from "@/lib/v2/ats/check";
import { readPdf } from "@/lib/v2/ats/read";
import type { AtsReport, CheckId, Status } from "@/lib/v2/ats/types";

// CR-89: the CV file check on the invented PDFs of fixtures/ats/. EXPECTED was worked out by hand from how each file is built (scripts/ats/fixtures.ts), BEFORE the check was written.
// "good" passes all seven. Each other file changes one thing. Two follow from the change and are expected here:
//  - two-columns: written row by row, so "Experience" and "Skills" come out on one line, and "Education" shares a line too: no heading stands alone.
//  - no-contact-details: the web address is gone as well, so there is no link to check.

const ORDER: CheckId[] = ["text", "name", "headings", "contact", "order", "fonts", "links"];
type Row = [Status, Status, Status, Status, Status, Status, Status];
const EXPECTED: Record<string, Row> = {
  //                       text       name       headings   contact    order      fonts      links
  good:                    ["pass",   "pass",    "pass",    "pass",    "pass",    "pass",    "pass"],
  "picture-only":          ["problem", "skipped", "skipped", "skipped", "skipped", "skipped", "skipped"],
  "name-letters-apart":    ["pass",   "problem", "pass",    "pass",    "pass",    "pass",    "pass"],
  "no-standard-headings":  ["pass",   "pass",    "problem", "pass",    "pass",    "pass",    "pass"],
  "no-contact-details":    ["pass",   "pass",    "pass",    "problem", "pass",    "pass",    "skipped"],
  "type3-font":            ["pass",   "pass",    "pass",    "pass",    "pass",    "look",    "pass"],
  "unreadable-letters":    ["pass",   "pass",    "pass",    "pass",    "pass",    "problem", "pass"],
  "two-columns":           ["pass",   "pass",    "problem", "pass",    "problem", "pass",    "pass"],
  "link-not-clickable":    ["pass",   "pass",    "pass",    "pass",    "pass",    "pass",    "look"],
};

const bytes = (file: string) => new Uint8Array(readFileSync(`fixtures/ats/${file}.pdf`));
const reportOf = async (file: string): Promise<AtsReport> => checkPdf(await readPdf(bytes(file)));

afterEach(() => vi.unstubAllGlobals());

describe("CR-89: the invented CVs", () => {
  it("F1: the folder holds exactly the files the code describes, byte for byte (so no real CV can sit there)", () => {
    expect(readdirSync("fixtures/ats").sort()).toEqual(Object.keys(FIXTURES).map((f) => `${f}.pdf`).sort());
    for (const [file, pages] of Object.entries(FIXTURES)) expect(Buffer.from(bytes(file)).equals(Buffer.from(buildPdf(pages))), file).toBe(true);
  });

  it("F2: the only email, phone number and web address in them are the reserved fakes", () => {
    const all = Object.keys(FIXTURES).map((f) => readFileSync(`fixtures/ats/${f}.pdf`, "latin1")).join("\n");
    expect([...new Set(all.match(/[\w.]+@[\w.]+/g))]).toEqual([EMAIL]);
    expect([...new Set(all.match(/\+\d[\d ]{6,}\d/g))]).toEqual([PHONE]);
    expect([...new Set(all.match(/www\.[^\s()]+/g))]).toEqual([WEB]);
  });

  it("F3: an expected row for every file", () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(Object.keys(FIXTURES).sort());
  });

  for (const [file, row] of Object.entries(EXPECTED)) {
    it(`F4 ${file}: ${ORDER.map((id, i) => (row[i] === "pass" ? "" : `${id} ${row[i]}`)).filter(Boolean).join(", ") || "all seven pass"}`, async () => {
      const report = await reportOf(file);
      expect(report.checks.map((c) => c.id)).toEqual(ORDER);
      expect(Object.fromEntries(report.checks.map((c) => [c.id, c.status]))).toEqual(Object.fromEntries(ORDER.map((id, i) => [id, row[i]])));
      for (const check of report.checks) {
        expect(check.said, `${check.id} says something`).not.toBe("");
        expect(check.fix === null, `${check.id}: a fix exactly when something is wrong`).toBe(check.status === "pass" || check.status === "skipped");
      }
    });
  }

  it("F5: good: what the software sees is the page's lines, top to bottom", async () => {
    const report = await reportOf("good");
    expect(report.text.split("\n").filter((l) => l !== "")).toEqual([
      "Jane Sample",
      "Data Assistant",
      "jane.sample@example.com | +49 30 0000000",
      "www.example.com/jane-sample",
      "Experience",
      "Data Assistant, Imaginary Retail GmbH, 2021 - 2024",
      "Built weekly sales reports in Excel with pivot tables",
      "Wrote SQL queries to pull order data for the finance team",
      "Education",
      "BSc Business Administration, Sampletown University, 2020",
      "Skills",
      "Excel, SQL, Python",
    ]);
  });

  it("F6: what was found is shown: the name as read, the contact details, the Type 3 font", async () => {
    const good = await reportOf("good");
    const found = (r: AtsReport, id: CheckId) => r.checks.find((c) => c.id === id)!.found;
    expect(found(good, "name")).toEqual(["Jane Sample"]);
    expect(found(good, "headings")).toEqual(["Experience", "Education", "Skills"]);
    expect(found(good, "contact")).toEqual([EMAIL, PHONE, WEB]);
    expect(found(await reportOf("name-letters-apart"), "name")).toEqual(["J A N E S A M P L E"]);
    expect(found(await reportOf("type3-font"), "fonts")).toEqual(["Type3"]);
    expect(found(await reportOf("link-not-clickable"), "links")).toEqual([WEB]);
  });

  it("F7: two columns: the text shows the two headings run together, as the software reads them", async () => {
    expect((await reportOf("two-columns")).text.split("\n")).toContain("Experience Skills");
  });

  it("F8: reading a file makes no request and writes nothing to the console", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("fetch must not be called");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const spies = (["log", "error", "warn", "info"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    for (const file of Object.keys(FIXTURES)) await reportOf(file);
    expect(fetchSpy).not.toHaveBeenCalled();
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
