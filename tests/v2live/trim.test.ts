import { createElement } from "react";
import { describe, expect, it } from "vitest";
import ResultView from "@/app/v2/ResultView";
import { saysNothingNew } from "@/lib/v2/live/saysNothingNew";
import type { LiveReport, LiveRow } from "@/lib/v2/live/pipeline";
import * as D from "@/lib/v2/demo/wording";
import * as L from "@/lib/v2/live/wording";
import { liveReport } from "../../e2e/v2liveMaterial";
import { words } from "./pageText";

// CR-81 (the reviewer's walk of the live site). Written BEFORE the code. By hand, from the invented demo person's CV lines and the sentences the demo's first result showed:
//  1. A reason is hidden only when every word of it (but the little words below) is in the CV lines it cites. "You wrote SQL queries to reconcile order data." beside "Wrote SQL queries to reconcile order data":
//     the words you, wrote, sql, queries, to, reconcile, order, data; the line has all but "you" and "to"... "to" and "you" are little words, so it is hidden. "You built monthly dashboards; the CV does not say you
//     presented them." has "cv", "does", "not", "say", "presented", "them" that the line "Built monthly dashboards in Tableau" lacks, so it is shown.
//  2. The sentence "Of 4 must-have requirements: 3 met, 1 partly, 0 missing; 0 could not be judged." goes. Its one new fact, the number that could not be judged, stays when it is above 0 ("1 must-have could not be judged.").
//  3. The demo's list line: "3 of 4 must-haves met" plus, for each of partly, missing and could not be judged that is above 0, ", 1 partly", ", 1 missing", ", 1 could not be judged".
//  5. The hints under "What a CV can't show" are not drawn: the model picks the lines and no code can check the link between a line and a trait.

const draw = (report: LiveReport) => words(createElement(ResultView, { report, onAgain: () => {} }));

describe("CR-81 1: a proof line is not said twice", () => {
  const line = (id: string, text: string) => ({ id, text });
  it("TR1: a reason made only of the cited line's own words says nothing new", () => {
    expect(saysNothingNew("You wrote SQL queries to reconcile order data.", [line("L3", "Wrote SQL queries to reconcile order data")])).toBe(true);
    expect(saysNothingNew("You built monthly dashboards in Tableau.", [line("L4", "Built monthly dashboards in Tableau")])).toBe(true);
    expect(saysNothingNew("You were a reporting analyst from 2022 to 2025.", [line("L2", "2022-2025 Reporting Analyst, Imaginary Logistics Ltd")])).toBe(true);
    expect(saysNothingNew("You kept the weekly sales sheets in Excel.", [line("L5", "Kept the weekly sales sheet in Excel")])).toBe(true); // a plural folds into its singular
  });
  it("TR2: a reason with one word of its own says something new", () => {
    expect(saysNothingNew("You built monthly dashboards; the CV does not say you presented them.", [line("L4", "Built monthly dashboards in Tableau")])).toBe(false);
    expect(saysNothingNew("You wrote SQL queries for three years.", [line("L3", "Wrote SQL queries to reconcile order data")])).toBe(false);
    expect(saysNothingNew("You were a reporting analyst from 2022 to 2024.", [line("L2", "2022-2025 Reporting Analyst, Imaginary Logistics Ltd")])).toBe(false); // a number of its own
  });
  it("TR3: with no cited line there is nothing it could repeat, and an empty reason is not shown anyway", () => {
    expect(saysNothingNew("Your CV does not name Python.", [])).toBe(false);
  });
  const base = async (): Promise<LiveReport> => liveReport();
  const rowWith = (r: LiveRow, patch: Partial<LiveRow>): LiveRow => ({ ...r, ...patch });
  it("TR4: on the page a repeating reason of the AI is gone with its label, a reason with news stays, and the cited line always stays", async () => {
    const report = await base();
    const met = report.rows.find((r) => r.status === "met" && r.lines.length > 0)!;
    const lineText = met.lines[0].text;
    const repeated = rowWith(met, { reason: `You ${lineText.toLowerCase()}.`, reasonBy: "ai" });
    const news = rowWith(met, { reason: "It also shows the three years the ad asks for.", reasonBy: "ai" });
    const page1 = draw({ ...report, rows: [repeated] });
    expect(page1).toContain(lineText);
    expect(page1).not.toContain(repeated.reason);
    expect(page1).not.toContain(L.LIVE_BY_AI);
    const page2 = draw({ ...report, rows: [news] });
    expect(page2).toContain(news.reason);
    expect(page2).toContain(L.LIVE_BY_AI);
  });
  it("TR4b: the demo's reasons have no label (nobody's AI wrote them), and a repeating one goes there too", async () => {
    const report = await base();
    const met = report.rows.find((r) => r.status === "met" && r.lines.length > 0)!;
    const repeated = rowWith(met, { reason: `You ${met.lines[0].text.toLowerCase()}.`, reasonBy: null });
    expect(draw({ ...report, rows: [repeated] })).not.toContain(repeated.reason);
  });
  it("TR5: a reason that code wrote stays even when it repeats the line", async () => {
    const report = await base();
    const met = report.rows.find((r) => r.status === "met" && r.lines.length > 0)!;
    const coded = rowWith(met, { reason: `${met.lines[0].text}.`, reasonBy: "code" });
    expect(draw({ ...report, rows: [coded] })).toContain(coded.reason);
  });
});

describe("CR-81 2: the result is not stated three times", () => {
  it("TR6: no 'Of n must-have requirements' sentence; the heading and the cards stay", async () => {
    const report = await liveReport();
    const page = draw(report);
    expect(page).not.toMatch(/Of \d+ must-have requirements?:/);
    expect(page).toContain("You meet 2 of 4 must-have requirements");
    for (const w of ["2 met", "1 partly", "1 missing"]) expect(page).toContain(w);
    expect(page).not.toContain("could not be judged");
  });
  it("TR7: what could not be judged is said, when it is above 0", async () => {
    const a = await liveReport();
    const page = draw({ ...a, verdict: { ...a.verdict, mustJudged: a.verdict.mustJudged - 1 } });
    expect(page).toContain(L.LIVE_UNJUDGED(1));
    expect(L.LIVE_UNJUDGED(1)).toBe("1 must-have could not be judged.");
    expect(L.LIVE_UNJUDGED(3)).toBe("3 must-haves could not be judged.");
  });
});

describe("CR-81 3: the demo's list says why two '3 of 4' differ", () => {
  it("TR8: met, then what is partly, missing and not judged, each only when above 0", () => {
    expect(D.DEMO2_LINE({ mustMet: 3, mustPartly: 1, mustJudged: 4, mustTotal: 4 })).toBe("3 of 4 must-haves met, 1 partly");
    expect(D.DEMO2_LINE({ mustMet: 3, mustPartly: 0, mustJudged: 4, mustTotal: 4 })).toBe("3 of 4 must-haves met, 1 missing");
    expect(D.DEMO2_LINE({ mustMet: 1, mustPartly: 1, mustJudged: 3, mustTotal: 4 })).toBe("1 of 4 must-haves met, 1 partly, 1 missing, 1 could not be judged");
    expect(D.DEMO2_LINE({ mustMet: 4, mustPartly: 0, mustJudged: 4, mustTotal: 4 })).toBe("4 of 4 must-haves met");
    expect(D.DEMO2_LINE({ mustMet: 0, mustPartly: 0, mustJudged: 3, mustTotal: 3 })).toBe("0 of 3 must-haves met, 3 missing");
  });
});

describe("CR-81 5: hints are not drawn", () => {
  it("TR9: a quality shows its words and nothing that 'may hint at it'", async () => {
    const report = await liveReport();
    const quality: LiveRow = { ...report.rows[0], id: "RQ", type: "quality", rule: "quality", status: "cant_tell", quote: "A curious mind", lines: [], hints: [{ id: "L3", text: "Wrote SQL queries to reconcile order data" }], reason: "", reasonBy: null };
    const page = draw({ ...report, rows: [...report.rows, quality] });
    expect(page).toContain("A curious mind");
    expect(page).not.toContain(L.LIVE_HINTS);
    expect(page).not.toContain("Wrote SQL queries to reconcile order data");
  });
});
