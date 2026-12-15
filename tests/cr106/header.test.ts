import { describe, expect, it } from "vitest";
import { withoutHeaderLines } from "@/lib/v2/check";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { CV_LINES, standIn } from "../v2live/standIns";
import { AD, COMPANY_LINE, MATCH, none, READ, req, TITLE_LINE } from "./material";

// CR-106 bug 1: a title, company or location line is never a requirement. Invented ad (invented firm; it is shaped like the owner's real one, with none of its words): the first line is a job title with
// "(all genders)" and a city, the second the company, then the real requirements. Expected values worked BY HAND:
//   After the fix the requirements are R1 "Experience with Excel" (tool, must) and R2 "Enrolled at a university" (education, must). The CV (standIns CV_LINES) shows Excel in L3 -> met; it shows no enrolment -> missing.
//   Verdict: 2 must-haves, 1 met, 1 missing: mustTotal 2, mustMet 1, mustJudged 2, points 2 (half points), judged 2 (below MIN_JUDGED 3) -> "Not enough to judge", but the counts are "1 of 2".
//   Before the fix the title row R1 was a third must-have: mustTotal 3 ("1 of 3").

describe("CR-106: withoutHeaderLines", () => {
  it("H1: the title line is dropped; the real requirements stay in the ad's order", () => {
    expect(withoutHeaderLines(READ, AD).map((r) => r.quote)).toEqual(["Experience with Excel", "Enrolled at a university", "A team player"]);
  });
  it("H2: a company line, and a piece of the title line (the city alone, the title without the city), are headers too", () => {
    const read = { ...READ, requirements: [req("must", "experience", COMPANY_LINE), req("must", "experience", "Hamburg"), req("must", "experience", "Working Student Customer Insights & Analytics"), req("must", "tool", "Experience with Excel")] };
    expect(withoutHeaderLines(read, AD).map((r) => r.quote)).toEqual(["Experience with Excel"]);
  });
  it("H3: a one-line ad is not touched (its only line is the requirements too)", () => {
    const one = "Junior Analyst at Exampleworks GmbH, Berlin. Your profile: Excel and SQL.";
    const read = { title: "Junior Analyst", company: "Exampleworks GmbH", requirements: [req("must", "tool", "Excel and SQL")] };
    expect(withoutHeaderLines(read, one)).toEqual(read.requirements);
  });
  it("H4: a reading with no title and no company is not touched", () => {
    const read = { title: none, company: none, requirements: [req("must", "experience", TITLE_LINE), req("must", "tool", "Experience with Excel")] };
    expect(withoutHeaderLines(read, AD)).toEqual(read.requirements);
  });
  it("H5: a requirement in the third line or later that holds the company's name stays", () => {
    const ad = `${TITLE_LINE}\n${COMPANY_LINE}\n\nWhat you bring\n- Experience with the Northwind Appliances GmbH shop system`;
    const read = { ...READ, requirements: [req("must", "experience", "Experience with the Northwind Appliances GmbH shop system")] };
    expect(withoutHeaderLines(read, ad)).toEqual(read.requirements);
  });
  it("H6: a requirement in the first line that holds neither the title nor the company stays", () => {
    const ad = `Experience with Excel, Hamburg\n${COMPANY_LINE}\n\nWhat you bring\n- Enrolled at a university`;
    const read = { ...READ, requirements: [req("must", "tool", "Experience with Excel")] };
    expect(withoutHeaderLines(read, ad)).toEqual(read.requirements);
  });
  it("H7: a requirement that only starts like the title (more words than the line has) is not inside it, so it stays", () => {
    const read = { ...READ, requirements: [req("must", "experience", "Working Student Customer Insights & Analytics (all genders), Hamburg, with two years of experience")] };
    expect(withoutHeaderLines(read, AD)).toEqual(read.requirements);
  });
});

describe("CR-106: the whole check on the invented ad", () => {
  it("H8: the title line is no row; the counts are 1 of 2; nothing is counted as left out", async () => {
    const { generate } = standIn({ script: { ad: READ, match: MATCH } });
    const { report } = await runLiveCheck({ lines: CV_LINES, adText: AD }, { generate, modelId: "m" });
    expect(report.rows.map((r) => [r.id, r.quote])).toEqual([
      ["R1", "Experience with Excel"],
      ["R2", "Enrolled at a university"],
      ["R3", "A team player"],
    ]);
    expect(report.rows.find((r) => r.id === "R1")?.status).toBe("met");
    expect(report.verdict).toMatchObject({ mustTotal: 2, mustMet: 1, mustJudged: 2 });
    expect(report.dropped).toBe(0);
  });
  it("H9: the matching prompt never shows the title line", async () => {
    const { generate, calls } = standIn({ script: { ad: READ, match: MATCH } });
    await runLiveCheck({ lines: CV_LINES, adText: AD }, { generate, modelId: "m" });
    expect(calls[3].prompt).not.toContain("Hamburg");
    expect(calls[3].prompt).toContain("Experience with Excel");
  });
});
