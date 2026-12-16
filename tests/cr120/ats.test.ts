import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DemoSplit from "@/app/v2/DemoSplit";
import { DEMO_CV_LINES } from "@/lib/demo/data";
import { checkPdf } from "@/lib/v2/ats/check";
import { readPdf } from "@/lib/v2/ats/read";
import type { AtsReport, CheckId, Status } from "@/lib/v2/ats/types";
import { buildDemoChecks } from "@/lib/v2/demo/results";
import demoAts from "@/lib/v2/demo/atsReport.json";
import { DEMO_CV_PAGES } from "@/scripts/demo/cvPdfPages";
import { buildPdf } from "@/scripts/ats/pdfWriter";

// CR-120 part 2, the CV file check on the invented demo CV (docs/rounds/CR-120.md, bars A1 to A3). No AI, no network.
// HAND-WORKED, from how the file is built (scripts/demo/cvPdfPages.ts) and the rules of lib/v2/ats/check.ts, BEFORE the file existed:
//  the page has one column, written top to bottom: the name large (22 pt), a line with the title and the town, one line with the reserved fake email and phone, the heading "Experience", then
//  the demo CV's lines 2 to 7, then "Languages" and line 8. No Education or Skills heading, because the demo CV has neither.
//  text pass (real text); name pass ("Alex Example", the largest text, first); headings LOOK (only "Experience" of the three is there); contact pass (email and phone); order pass; fonts pass;
//  links skipped (no web address written, none clickable). So: 5 pass, 1 look, 0 problem.
const EXPECTED: [CheckId, Status][] = [["text", "pass"], ["name", "pass"], ["headings", "look"], ["contact", "pass"], ["order", "pass"], ["fonts", "pass"], ["links", "skipped"]];

describe("CR-120 the invented demo CV as a PDF", () => {
  it("A1a: the committed file is exactly what `npm run demo:cv-pdf` writes", () => {
    expect(Buffer.from(readFileSync("fixtures/demo/demo-cv.pdf")).equals(Buffer.from(buildPdf(DEMO_CV_PAGES)))).toBe(true);
  });

  it("A1b: its text holds lines 2 to 8 of the demo CV word for word and line 1's two parts, and nothing else but headings and the reserved fakes", async () => {
    const report = checkPdf(await readPdf(new Uint8Array(readFileSync("fixtures/demo/demo-cv.pdf"))));
    const lines = report.text.split("\n").map((l) => l.trim()).filter(Boolean);
    for (const l of DEMO_CV_LINES.slice(1)) expect(lines, l).toContain(l);
    expect(lines).toContain("Alex Example");
    expect(lines).toContain("Reporting Analyst, Exampleville");
    expect(lines).toContain("jane.sample@example.com | +49 30 0000000");
    const own = new Set([...DEMO_CV_LINES.slice(1), "Alex Example", "Reporting Analyst, Exampleville", "jane.sample@example.com | +49 30 0000000", "Experience"]);
    expect(lines.filter((l) => !own.has(l))).toEqual([]);
    // the one email address and the one phone number in the text are the reserved fakes
    expect(report.text.match(/[\w.+-]+@[\w.-]+/g)).toEqual(["jane.sample@example.com"]);
    expect(report.text.match(/\+\d[\d ]{6,}/g)).toEqual(["+49 30 0000000"]);
  });

  it("A2a: the app's own check gives the seven statuses worked out by hand", async () => {
    const report = checkPdf(await readPdf(new Uint8Array(readFileSync("fixtures/demo/demo-cv.pdf"))));
    expect(report.checks.map((c) => [c.id, c.status])).toEqual(EXPECTED);
  });

  it("A2b: the report the demo page shows (lib/v2/demo/atsReport.json) is exactly that check's report", async () => {
    const report = checkPdf(await readPdf(new Uint8Array(readFileSync("fixtures/demo/demo-cv.pdf"))));
    expect(demoAts).toEqual(JSON.parse(JSON.stringify(report)));
  });
});

describe("CR-120 A3: the demo page shows it", () => {
  it("the demo page holds the seven checks and what software reads, from the report, and fetches nothing", async () => {
    const checks = await buildDemoChecks();
    const html = renderToStaticMarkup(createElement(DemoSplit, { checks, cv: DEMO_CV_LINES, ats: demoAts as AtsReport, after: checks.map(() => null) }));
    expect(html.match(/data-testid="demo-ats"/g)).toHaveLength(1);
    expect(html.match(/data-check="/g)).toHaveLength(7);
    for (const [id, status] of EXPECTED) expect(html).toContain(`data-check="${id}" data-status="${status}"`);
    expect(html).toContain('data-testid="ats-text"');
    expect(html).toContain("jane.sample@example.com | +49 30 0000000");
    const source = readFileSync("app/v2/DemoSplit.tsx", "utf8") + readFileSync("app/v2/ats/AtsReportView.tsx", "utf8");
    for (const w of ["fetch(", "XMLHttpRequest", "sendBeacon", "readPdf"]) expect(source.includes(w), w).toBe(false);
  });
});
