// CR-140, written before the rule was wired in: the whole check with stand-ins, and the row as it is drawn. Expected values by hand:
//   musts: R1 tool "Excel and SQL" (the model: met, L3), R2 experience "5 years of experience as a data analyst" (the model: partly, L2 "1 year as a data analyst"), R3 tool "Python" (missing).
//   Without the rule: points 2+1+0 = 3 of 6 = 50% -> Stretch. With it, 1 year is less than half of 5, so R2 is missing: 2 of 6 = 33% -> Long shot; met 1, partly 0.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LiveRowView from "@/app/v2/LiveRowView";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import type { AdReadE } from "@/lib/v2/schemasE";
import type { MatchAnswer } from "@/lib/v2/schemas";
import { standIn } from "../v2live/standIns";

const SENTENCE = "The ad asks for 5 years, your CV shows 1.";
const AD = "Analyst at Exampleworks GmbH, Berlin. Your profile: Excel and SQL. 5 years of experience as a data analyst. Python.";
const read: AdReadE = {
  title: "Analyst",
  company: "Exampleworks GmbH",
  requirements: ["Excel and SQL", "5 years of experience as a data analyst", "Python"].map((quote, i) => ({ group: "must" as const, type: i === 1 ? ("experience" as const) : ("tool" as const), quote, summary: quote, logistics: null })),
};
const match: MatchAnswer = {
  results: [
    { requirement: "R1", status: "met", lines: ["L3"], quote: "Excel and SQL", reason: "Excel and SQL are used for the weekly reports." },
    { requirement: "R2", status: "partly", lines: ["L2"], quote: "data analyst", reason: "The same job, for a shorter time." },
    { requirement: "R3", status: "missing", lines: [], quote: "", reason: "No line names Python." },
  ],
};
const check = async (second: string) => {
  const lines = ["Jane Sample, data analyst, Berlin", second, "Built weekly sales reports in Excel and SQL", "Languages: English (native)"];
  const { generate } = standIn({ script: { ad: read, match } });
  return (await runLiveCheck({ lines, adText: AD }, { generate, modelId: "m", now: new Date("2026-12-27T10:00:00Z") })).report;
};
const draw = (row: Parameters<typeof LiveRowView>[0]["row"]) => renderToStaticMarkup(createElement(LiveRowView, { row })).replace(/&#x27;/g, "'");
const times = (text: string, part: string) => text.split(part).length - 1;

describe("CR-140: less than half of the years is Missing", () => {
  it("PY1: the row, the reason, and the counts that follow from it", async () => {
    const report = await check("1 year as a data analyst, Sample Foods GmbH");
    const row = report.rows[1];
    expect(row).toMatchObject({ status: "missing", reason: SENTENCE, reasonBy: "code", lines: [] });
    expect(row.years).toEqual({ sentence: SENTENCE, line: { id: "L2", text: "1 year as a data analyst, Sample Foods GmbH" } });
    expect(report.verdict).toMatchObject({ level: "Long shot", mustMet: 1, mustPartly: 0, mustJudged: 3, points: 2 });
    const html = draw(row);
    expect(times(html, SENTENCE)).toBe(1);
    expect(html).toContain(L.LIVE_BY_RULE);
    expect(html).toContain("1 year as a data analyst, Sample Foods GmbH"); // the words the number stands in
    expect(html).not.toContain("The same job, for a shorter time."); // the AI's reason argued the old status
  });
  it("PY2: more than half: the AI's Partly and its reason stay, and the two numbers are said beside them", async () => {
    const report = await check("3 years as a data analyst, Sample Foods GmbH");
    const row = report.rows[1];
    expect(row).toMatchObject({ status: "partly", reason: "The same job, for a shorter time.", reasonBy: "ai" });
    expect(row.lines.map((l) => l.id)).toEqual(["L2"]);
    expect(report.verdict).toMatchObject({ level: "Stretch", mustMet: 1, mustPartly: 1, points: 3 });
    const html = draw(row);
    expect(times(html, "The ad asks for 5 years, your CV shows 3.")).toBe(1);
    expect(html).toContain("The same job, for a shorter time.");
  });
  it("PY3: all of it, or no number: the row is the AI's and carries nothing new", async () => {
    for (const second of ["6 years as a data analyst, Sample Foods GmbH", "2021-2022 Data analyst, Sample Foods GmbH"]) {
      const row = (await check(second)).rows[1];
      expect(row.status, second).toBe("partly");
      expect("years" in row, second).toBe(false);
    }
  });
});
