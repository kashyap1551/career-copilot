// CR-145: the whole check with stand-ins: a CV that gives only dates. By hand: Mar 2024 to Sep 2025 is 19 months and Jan 2024 to Feb 2024 is 2; together 21 months, 1 year 9 months, less than half of 5 years.
//   musts: R1 tool "Excel" (met), R2 experience "5 years of experience as a data analyst" (the model: partly). Without the rule points 2+1 of 4 (Good); with it 2 of 4 and R2 Missing.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LiveRowView from "@/app/v2/LiveRowView";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import type { AdReadE } from "@/lib/v2/schemasE";
import type { MatchAnswer } from "@/lib/v2/schemas";
import { standIn } from "../v2live/standIns";

const SENTENCE = "The ad asks for 5 years. Your CV shows Mar 2024 to Sep 2025 and Jan 2024 to Feb 2024: 1 year 9 months, counted from these dates.";
const AD = "Analyst at Exampleworks GmbH, Berlin. Your profile: Excel. 5 years of experience as a data analyst.";
const read: AdReadE = {
  title: "Analyst",
  company: "Exampleworks GmbH",
  requirements: [
    { group: "must", type: "tool", quote: "Excel", summary: "Excel", logistics: null },
    { group: "must", type: "experience", quote: "5 years of experience as a data analyst", summary: "5 years as a data analyst", logistics: null },
  ],
};
const match: MatchAnswer = {
  results: [
    { requirement: "R1", status: "met", lines: ["L4"], quote: "Excel", reason: "Excel is used for the weekly reports." },
    { requirement: "R2", status: "partly", lines: ["L3"], quote: "Data analyst", reason: "The same job, for a shorter time." },
  ],
};
const LINES = ["Jane Sample, data analyst, Berlin", "Experience", "Data analyst, Sample Foods GmbH, Mar 2024 - Sep 2025", "Built weekly sales reports in Excel", "Data analyst, Example Ltd, Jan 2024 - Feb 2024", "Cleaned the order lists"];

describe("CR-145: a CV with dates and no number", () => {
  it("PD1: the row is Missing, says the dates and the counted length, and shows both dated lines", async () => {
    const { generate } = standIn({ script: { ad: read, match } });
    const report = (await runLiveCheck({ lines: LINES, adText: AD }, { generate, modelId: "m", now: new Date("2026-12-28T10:00:00Z") })).report;
    const row = report.rows[1];
    expect(row).toMatchObject({ status: "missing", reason: SENTENCE, reasonBy: "code", lines: [] });
    expect(row.years).toEqual({ sentence: SENTENCE, line: { id: "L3", text: LINES[2] }, more: [{ id: "L5", text: LINES[4] }] });
    expect(report.verdict).toMatchObject({ mustMet: 1, mustPartly: 0, mustJudged: 2, points: 2 });
    const html = renderToStaticMarkup(createElement(LiveRowView, { row })).replace(/&#x27;/g, "'");
    expect(html).toContain(SENTENCE);
    expect(html).toContain(LINES[2]);
    expect(html).toContain(LINES[4]);
  });
});
