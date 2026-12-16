import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import InterviewView from "@/app/v2/market/InterviewView";
import * as I from "@/lib/v2/interview/wording";

// CR-117: a point whose hint was refused has no hint (say: null). The page shows its CV line on its own, in the toggle that already holds the line ("From your CV"), left open because there is nothing else to
// read; no new sentence. Worked by hand from the invented points below: Q1 one German line without a hint, Q2 an English line without a hint and one with a hint, Q3 none. The page has an English interface;
// the German is the CV's own text (umlauts and a dash must come out as they are).
const DE = "Kaufmann für Spedition und Logistikdienstleistung, Handelskammer Hannover, 2012 - 2015";
const EN = "Built weekly sales reports in Excel and SQL";
const EN2 = "Ran the weekly review meeting with warehouse leads";
const prep = {
  asked: 3,
  dropped: 0,
  rejected: 0,
  items: [
    { id: "Q1", requirement: "R1", kind: "strength" as const, status: "met" as const, quote: "Kaufmännische Ausbildung", summary: "Ausbildung", question: "What did your training cover?", outline: [{ id: "L13", text: DE, say: null }] },
    { id: "Q2", requirement: "R2", kind: "strength" as const, status: "met" as const, quote: "Experience with Excel", summary: "Excel", question: "How is a weekly forecast built in Excel?", outline: [{ id: "L3", text: EN, say: null }, { id: "L6", text: EN2, say: "Describe the weekly review meeting with warehouse leads" }] },
    { id: "Q3", requirement: "R3", kind: "gap" as const, status: "missing" as const, quote: "Experience with Power BI", summary: "Power BI", question: "How would you learn Power BI?", outline: [] },
  ],
};
const html = renderToStaticMarkup(createElement(InterviewView, { prep, label: I.INTERVIEW_LABEL, level: "h3" })).replaceAll("<!-- -->", "");
const textOf = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");
const items = html.split("<li ").filter((c) => c.includes("border-l-2")); // the points

describe("CR-117: a line without a hint, on the page", () => {
  it("V1: three points, one with a hint; the two without a hint have their toggle open and show the line with its number", () => {
    expect(items).toHaveLength(3);
    expect(html.match(/<details[^>]*\sopen=""/g)).toHaveLength(2);
    for (const [no, text] of [["L13", DE], ["L3", EN]]) {
      expect(textOf(html)).toContain(`${I.INTERVIEW_LINE(no)}: “${text}”`);
    }
  });
  it("V2: the German line comes out as the CV wrote it: umlauts, commas and the dash", () => {
    expect(html).toContain("Kaufmann für Spedition und Logistikdienstleistung, Handelskammer Hannover, 2012 - 2015");
  });
  it("V3: the point with a hint is as before: the hint is shown, the toggle is closed and the line is only inside it", () => {
    const withHint = items.find((c) => c.includes("Describe the weekly review meeting"))!;
    expect(withHint).not.toMatch(/<details[^>]*\sopen/);
    expect(withHint.replace(/<details[\s\S]*?<\/details>/g, "")).not.toContain(EN2);
  });
  it("V4: no empty paragraph, no 'null' or 'undefined', and the toggle's words are the approved ones, once for each point", () => {
    const noHint = items.filter((c) => !c.includes("Describe the weekly"));
    for (const c of noHint) {
      expect(c).not.toMatch(/<p[^>]*><\/p>/);
      expect(c.split(I.INTERVIEW_FROM_CV).length - 1).toBe(1);
    }
    expect(textOf(html)).not.toMatch(/\b(null|undefined)\b/);
  });
  it("V5: the question without a line still says so, as before", () => {
    expect(textOf(html)).toContain(I.INTERVIEW_NO_LINE);
  });
});
