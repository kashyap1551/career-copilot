import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import LiveRowView from "@/app/v2/LiveRowView";
import ResultView from "@/app/v2/ResultView";
import { checkAccess } from "@/lib/ai/accessCode";
import { ACCESS_HEADER } from "@/lib/ai/accessMessages";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { handleCheck, type HandlerDeps } from "@/lib/v2/live/handler";
import { runLiveCheck, type LiveRow } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import { AD_TEXT, CV_LINES, MATCH_ANSWER, standIn } from "./standIns";

// CR-75: a CV line with a misspelling ("Exel"). By hand, from standIns.ts with L3 changed to "Built weekly sales reports in Exel and SQL":
//   R1 tool "Excel and SQL": the model says met, cites L3, quote "Excel and SQL". Not in L3 word for word; "Exel and SQL" is one letter short in one of three words, same first letter -> met, typo "Exel and SQL".
//   R4 nice quality: the model's quote "weekly sales reports" is in L3 word for word -> rule "quality", cant_tell; it has no typo.
//   So one typo, of kind "tool". The log line ends with ", typo matches: tool 1". With the exact CV (every other test) there is no typo field, no count and no log suffix.
const TYPO_LINES = CV_LINES.map((l, i) => (i === 2 ? "Built weekly sales reports in Exel and SQL" : l));
const run = (lines: string[]) => runLiveCheck({ lines, adText: AD_TEXT }, { generate: standIn().generate, modelId: "m", now: new Date("2026-12-08T10:00:00Z") });

describe("CR-75 D: the pipeline with a misspelling in the CV", () => {
  it("TP1: R1 stays met with the CV's own words as the typo, its cited line is the CV's, and R2 to R5 are as before", async () => {
    const { report } = await run(TYPO_LINES);
    const row = (id: string) => report.rows.find((r) => r.id === id)!;
    expect(row("R1")).toMatchObject({ status: "met", rule: null, typo: "Exel and SQL", lines: [{ id: "L3", text: "Built weekly sales reports in Exel and SQL" }] });
    expect(report.rows.filter((r) => "typo" in r).map((r) => r.id)).toEqual(["R1"]);
    expect(row("R2").status).toBe("missing");
    expect(row("R3").status).toBe("partly");
    expect(row("R4").status).toBe("cant_tell");
  });
  it("TP2: the report counts it by kind, and the verdict is as with the exact CV", async () => {
    const typo = await run(TYPO_LINES);
    const exact = await run(CV_LINES);
    expect(typo.typos).toEqual({ tool: 1 });
    expect(typo.report.verdict).toEqual(exact.report.verdict);
  });
  it("TP3: the exact CV has no typo field on any row and no count at all", async () => {
    const exact = await run(CV_LINES);
    expect(exact.report.rows.some((r) => "typo" in r)).toBe(false);
    expect("typos" in exact).toBe(false);
  });
  it("TP4: a quote the CV does not hold even with a typo is still refused (zero tolerance)", async () => {
    const wrong = { ...standIn({ script: { match: { results: [{ ...MATCH_ANSWER.results[0], quote: "Power BI and Tableau" }, ...MATCH_ANSWER.results.slice(1)] } } }) };
    const { report } = await runLiveCheck({ lines: TYPO_LINES, adText: AD_TEXT }, { generate: wrong.generate, modelId: "m" });
    expect(report.rows.find((r) => r.id === "R1")).toMatchObject({ status: "unconfirmed", lines: [] });
    expect(report.rows.some((r) => "typo" in r)).toBe(false);
  });
});

describe("CR-75 D: the log line and the page", () => {
  let logged: string[];
  beforeEach(() => {
    logged = [];
  });
  const post = (lines: string[]) =>
    handleCheck(new Request("http://localhost/api/v2/check", { method: "POST", headers: { "content-type": "application/json", [ACCESS_HEADER]: "invented-access-code-123" }, body: JSON.stringify({ lines, adText: AD_TEXT }) }), {
      env: { V2_ENABLED: "true", ACCESS_CODE: "invented-access-code-123", OPENROUTER_API_KEY: "test-key-not-real", NODE_ENV: "production" } as Record<string, string | undefined>,
      generate: standIn().generate,
      cap: new DailyCap(() => Date.UTC(2026, 11, 8)),
      access: checkAccess,
      log: (line) => logged.push(line),
      now: () => new Date("2026-12-08T10:00:00Z"),
    } as HandlerDeps);
  const summary = () => logged.filter((l) => !l.startsWith("{"));
  it("TP5: the summary line gets the count by kind and no text; without a typo it is exactly as before", async () => {
    await post(TYPO_LINES);
    expect(summary()).toEqual(["v2 check: 4 calls, 4300 tokens in, 1800 out, about $0.027, typo matches: tool 1"]);
    expect(summary()[0]).not.toMatch(/Exel|Excel|SQL/);
    logged = [];
    await post(CV_LINES);
    expect(summary()).toEqual(["v2 check: 4 calls, 4300 tokens in, 1800 out, about $0.027"]);
  });
  const ROW: LiveRow = { id: "R1", group: "must", type: "tool", quote: "Excel and SQL", summary: "Excel", status: "met", reason: "A reason.", reasonBy: "ai", rule: null, lines: [{ id: "L3", text: "Built weekly sales reports in Exel and SQL" }], hints: [], typo: "Exel and SQL" };
  it("TP6: a row with a typo shows the note with the CV's spelling; a row without shows none", () => {
    const out = renderToStaticMarkup(createElement("ul", null, createElement(LiveRowView, { row: ROW })));
    expect(out).toContain("Your CV spells this “Exel and SQL”. Check the spelling before you send it.");
    expect(L.LIVE_TYPO_NOTE("Exel and SQL")).toBe("Your CV spells this “Exel and SQL”. Check the spelling before you send it.");
    const plain: LiveRow = { ...ROW, typo: undefined };
    expect(renderToStaticMarkup(createElement("ul", null, createElement(LiveRowView, { row: plain })))).not.toContain("Check the spelling");
  });
  it("TP7: the result's footer counts the rows with a typo, in the singular and the plural, and is not there with none", async () => {
    const { report } = await run(TYPO_LINES);
    const html = (r: typeof report) => renderToStaticMarkup(createElement(ResultView, { report: r, onAgain: () => {} }));
    expect(html(report)).toContain("1 possible typo in your CV.");
    const two = { ...report, rows: report.rows.map((r) => (r.id === "R3" ? { ...r, status: "met" as const, typo: "Data analyst" } : r)) };
    expect(html(two)).toContain("2 possible typos in your CV.");
    const none = await run(CV_LINES);
    expect(html(none.report)).not.toContain("possible typo");
  });
});
