// CR-150 (the evening plan of 28 December, part 3): three invented people walked to the plan; a fresh helper (an AI) judged the pictures. The findings rated 3 and 4 that are the product's own, written
// down here with their right answers before the repairs. All CVs and ads are invented.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DecidesView from "@/app/v2/DecidesView";
import { logicalLines } from "@/lib/v2/logicalLines";
import { conditions, cvShows } from "@/lib/v2/decides/find";
import * as D from "@/lib/v2/decides/wording";
import { nextStep } from "@/lib/v2/live/nextStep";
import { NEXT_STEP } from "@/lib/v2/live/nextStepWording";
import type { LiveReport, LiveRow } from "@/lib/v2/live/pipeline";
import { rowNote } from "@/lib/v2/live/rowNote";
import * as N from "@/lib/v2/live/rowNoteWording";
import { cvPlan } from "@/lib/v2/plan/cvPlan";
import * as P from "@/lib/v2/plan/wording";
import { planText } from "@/lib/v2/plan/cvPlan";
import type { ReqType, Status } from "@/lib/v2/verdict";

let n = 0;
const row = (status: Status, type: ReqType, quote: string, lines: string[] = [], group: LiveRow["group"] = "must"): LiveRow => {
  n += 1;
  return { id: `R${n}`, group, type, quote, summary: quote, status, reason: "", reasonBy: null, rule: null as unknown as LiveRow["rule"], lines: lines.map((text, i) => ({ id: `L${i + 1}`, text })), hints: [] };
};
const cv = (lines: string[]) => lines.map((text, i) => ({ id: `L${i + 1}`, text }));

describe("CR-150 (1): a job that begins with a month is not glued onto the line above it", () => {
  const duty = "Served guests, handled the till and wrote the weekly stock order";
  it.each(["Sep 2024 - Apr 2025 Maths tutor, Beispiel Lernstudio", "March 2019 – today Office clerk, Muster GmbH", "03/2019 - 05/2020 Clerk, Example Ltd", "Sept. 2021 - heute Werkstudent, Muster AG"])("%s", (job) => {
    expect(logicalLines([duty, job].join("\n")).lines.map((l) => l.text)).toEqual([duty, job]);
  });
  it("a sentence the PDF wrapped before a month, with no span, stays one line", () => {
    const first = "I ran the whole stock count for the shop and kept the numbers up until";
    expect(logicalLines([first, "March 2019, when the shop moved to the new system."].join("\n")).lines).toHaveLength(1);
  });
});

describe("CR-150 (2): a missing training is named with the other things an evening cannot change", () => {
  it("years, a training and a language: all three are named", () => {
    const years = row("missing", "experience", "At least 2 years of office experience");
    const training = row("missing", "education", "A completed commercial apprenticeship");
    const english = row("missing", "language", "Good English");
    expect(nextStep([row("partly", "tool", "Confident use of Excel"), years, training, english])).toEqual({ kind: "ask", row: years, more: [training, english] });
    expect(NEXT_STEP.ask(years.quote, training.quote, english.quote)).toContain("“A completed commercial apprenticeship”");
  });
  it("the plan's top box names them all too", () => {
    const rows = [row("missing", "experience", "At least 2 years of office experience"), row("missing", "education", "A completed commercial apprenticeship"), row("met", "tool", "Excel")];
    expect(cvPlan(rows, cv(["Sam Muster"])).first).toBe(NEXT_STEP.ask(rows[0].quote, rows[1].quote));
  });
  it("a training met only in part is still one to say more about", () => {
    const degree = row("partly", "education", "A degree in statistics");
    expect(nextStep([row("met", "tool", "Excel"), degree])).toEqual({ kind: "sharpen", row: degree });
  });
});

describe("CR-150 (3): the block and the rows do not seem to contradict each other", () => {
  const ad = "Du bist an einer Hochschule in Köln eingeschrieben.";
  const block = (rows: LiveRow[]) => renderToStaticMarkup(createElement(DecidesView, { report: { rows } as unknown as LiveReport, ad, cv: [] }));
  it("the ad doesn't say how strict, and the row is a must-have: both are said", () => {
    expect(block([row("met", "education", "an einer Hochschule in Köln eingeschrieben")])).toContain(D.DECIDES_UNSAID_MUST);
  });
  it("no row for it, or a nice-to-have row: as before", () => {
    expect(block([])).toContain(D.DECIDES_UNSAID.replaceAll("’", "’"));
    expect(block([row("met", "education", "an einer Hochschule in Köln eingeschrieben", [], "nice")])).not.toContain(D.DECIDES_UNSAID_MUST);
  });
});

describe("CR-150 (4): other work is not shown as the answer to years the row calls missing", () => {
  const lines = cv(["Sam Muster", "Work experience", "Mar 2019 - today Warehouse operative, Sample Logistics GmbH", "Aug 2017 - Feb 2019 Shop assistant, Muster Markt"]);
  const [asked] = conditions("At least 2 years of office experience.");
  it("the row is missing and cites nothing: the CV doesn't say", () => {
    expect(cvShows(asked, lines, [row("missing", "experience", "At least 2 years of office experience")])).toEqual([]);
  });
  it("no row, or a row that cites lines: the dated lines as before", () => {
    expect(cvShows(asked, lines, []).map((l) => l.id)).toEqual(["L3", "L4"]);
    expect(cvShows(asked, lines, [row("partly", "experience", "At least 2 years of office experience", ["x"])]).map((l) => l.id)).toEqual(["L3", "L4"]);
  });
});

describe("CR-150 (5): a level asked in a word says what level the check reads it as", () => {
  it("“Good English” and a CV below it: B2 is named", () => {
    expect(rowNote(row("missing", "language", "Good English", ["Languages: German (native), English (B1)"]))).toBe(N.NOTE_READ_AS("B2"));
    expect(rowNote(row("missing", "language", "Fließende Deutschkenntnisse"))).toBe(N.NOTE_READ_AS("C1"));
  });
  it("a level written as a code, or a language met: nothing is added", () => {
    expect(rowNote(row("missing", "language", "German (C1)"))).toBeNull();
    expect(rowNote(row("met", "language", "Good English", ["English (native)"]))).toBeNull();
    expect(rowNote(row("missing", "language", "English"))).toBeNull();
  });
});

describe("CR-150 (6 and 7): the plan", () => {
  const lines = cv(["Alex Sample", "Skills", "Excel, PowerPoint, Canva", "Languages: English (native), German (A2)"]);
  const at = (i: number) => lines[i - 1];
  const german: LiveRow = { ...row("missing", "language", "Fließende Deutschkenntnisse (C1)"), lines: [] };
  const excel: LiveRow = { ...row("met", "tool", "Sehr gute Excel-Kenntnisse"), lines: [at(3)] };
  const plan = cvPlan([german, excel], lines);
  it("a level the ad asks and the line does not say: under “Say it clearer”", () => {
    expect(plan.level).toEqual([{ id: excel.id, asks: excel.quote, lines: [at(3)] }]);
    expect(plan.clearer, "the list of the Partly stays as it was").toEqual([]);
    // the second walk: no level advice under a line that says no level (tests/cr150/walk2.test.ts)
    expect(planText(plan, null)).toContain([`${P.PLAN_ASKS}: ${excel.quote}`, `${P.PLAN_CV}: ${at(3).text}`].join("\n"));
  });
  it("a language the CV names in other words is shown, and its level is to be kept true", () => {
    expect(plan.dontClaim.map((d) => [d.lines.map((l) => l.id), d.speak])).toEqual([[["L4"], false]]);
  });
});
