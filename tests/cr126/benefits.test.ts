import { describe, expect, it } from "vitest";
import { withoutBenefitLines } from "@/lib/v2/benefitsRule";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { CV_LINES, standIn } from "../v2live/standIns";
import type { AdReadE } from "@/lib/v2/schemasE";
import type { MatchAnswer } from "@/lib/v2/schemas";

// CR-126 bug 1 (docs/rounds/CR-126.md): a line in the benefits part of an ad ("We offer hybrid work ...") was read as a must-have and marked met, so the headline said 5 of 6 where it is 4 of 5.
// Lines under "We offer" or another benefits heading, and sentences that begin "We offer", are never requirements. Pure code in lib/v2/benefitsRule.ts; the AI's instruction text is not touched.
// Invented ad (invented firm, invented words; it shares none of the owner's real ad). Expected values worked BY HAND, before the code existed:
//   The model reads six requirements: R1 "Excel", R2 "SQL", R3 "weekly sales reports", R4 "Data analyst" (experience), R5 "Power BI" are the five real musts; R6 is the offer line, read as a logistics must-have
//   (hybrid, Berlin). The CV (standIns CV_LINES) shows Excel and SQL in L3, "Data analyst" in L2; it shows no Power BI.
//   After the fix: five rows R1..R5 (the offer line is no row, and is not counted as left out); statuses met, met, met, met, missing -> mustTotal 5, mustMet 4, mustJudged 5 ("4 of 5").
//   Before the fix: the sixth row is a must-have too: mustTotal 6 ("x of 6").
const OFFER = "We offer hybrid work from our Berlin office, 30 vacation days and a learning budget.";
const AD = `Data Analyst (all genders)
Exampleworks GmbH

Your profile
- Excel
- SQL
- Experience writing weekly sales reports
- Experience as a data analyst
- Power BI

${OFFER}`;

const q = (type: "tool" | "experience" | "logistics", quote: string, logistics: AdReadE["requirements"][number]["logistics"] = null) => ({ group: "must" as const, type, quote, summary: quote, logistics });
const READ: AdReadE = {
  title: "Data Analyst (all genders)",
  company: "Exampleworks GmbH",
  requirements: [
    q("tool", "Excel"),
    q("tool", "SQL"),
    q("experience", "weekly sales reports"),
    q("experience", "Experience as a data analyst"),
    q("tool", "Power BI"),
    q("logistics", "hybrid work from our Berlin office", { kinds: ["place"], mode: "hybrid", places: [{ city: "Berlin", region: null, country: "DE", nearby: false }], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null }),
  ],
};
const MATCH: MatchAnswer = {
  results: [
    { requirement: "R1", status: "met", lines: ["L3"], quote: "Excel", reason: "Excel is used." },
    { requirement: "R2", status: "met", lines: ["L3"], quote: "SQL", reason: "SQL is used." },
    { requirement: "R3", status: "met", lines: ["L3"], quote: "weekly sales reports", reason: "Weekly reports are built." },
    { requirement: "R4", status: "met", lines: ["L2"], quote: "Data analyst", reason: "A data analyst role." },
    { requirement: "R5", status: "missing", lines: [], quote: null, reason: "No line names Power BI." },
    { requirement: "R6", status: "met", lines: ["L1"], quote: "Berlin", reason: "The CV is based in Berlin." },
  ],
};

const req = (quote: string) => ({ quote });
const kept = (quotes: string[], ad: string) => withoutBenefitLines(quotes.map(req), ad).map((r) => r.quote);

describe("CR-126: withoutBenefitLines", () => {
  it("B1: a quote inside a sentence that begins 'We offer' is dropped; the profile lines stay", () => {
    expect(kept(["Excel", "hybrid work from our Berlin office", "30 vacation days"], AD)).toEqual(["Excel"]);
  });
  it("B2: lines under a 'We offer' heading are benefits, down to the next heading; the next section stays", () => {
    const ad = "Data Analyst\nExampleworks GmbH\n\nWe offer\n- Hybrid work in Berlin\n- 30 vacation days\n\nYour profile\n- Excel\n- Fluent German";
    expect(kept(["Hybrid work in Berlin", "30 vacation days", "Excel", "Fluent German"], ad)).toEqual(["Excel", "Fluent German"]);
  });
  it("B3: the other benefit headings count: Benefits, What we offer, Perks, Wir bieten", () => {
    for (const heading of ["Benefits", "What we offer:", "Our perks", "Wir bieten", "Compensation & benefits"]) {
      const ad = `Data Analyst\nExampleworks GmbH\n\n${heading}\n- Free coffee\n\nYour profile\n- Excel`;
      expect(kept(["Free coffee", "Excel"], ad), heading).toEqual(["Excel"]);
    }
  });
  it("B4: a sentence that begins 'Wir bieten' or 'We provide' is a benefit as well", () => {
    expect(kept(["30 Urlaubstage", "Excel"], "Wir bieten 30 Urlaubstage und Homeoffice.\nIhr Profil: Excel")).toEqual(["Excel"]);
    expect(kept(["a laptop", "Excel"], "We provide a laptop and a phone.\nYour profile: Excel")).toEqual(["Excel"]);
  });
  it("B5: a quote that also stands in a requirement line stays (when in doubt it is kept)", () => {
    const ad = "Data Analyst\nExampleworks GmbH\n\nYour profile\n- Based in Berlin\n\nWe offer\n- Work in Berlin";
    expect(kept(["Berlin"], ad)).toEqual(["Berlin"]);
  });
  it("B6: a line under a benefits heading that asks for experience is not a benefit", () => {
    const ad = "Data Analyst\nExampleworks GmbH\n\nBenefits\n- 30 vacation days\n- 3 years of experience in Excel";
    expect(kept(["30 vacation days", "3 years of experience in Excel"], ad)).toEqual(["3 years of experience in Excel"]);
  });
  it("B7: a sentence that begins 'We offer' but says what the person must bring is kept", () => {
    expect(kept(["Excel"], "We offer a team of ten, and you must bring Excel.")).toEqual(["Excel"]);
  });
  it("B8: a quote that spans two lines is kept; an ad with no benefits part is not touched", () => {
    expect(kept(["Excel and SQL"], "Your profile\n- Excel\n- SQL")).toEqual(["Excel and SQL"]);
    const plain = ["Excel", "SQL"];
    expect(kept(plain, "Your profile\n- Excel\n- SQL")).toEqual(plain);
  });
  it("B9: the section ends at a heading even without an empty line when the heading is a known job heading", () => {
    const ad = "Benefits\n- Free coffee\nWhat you bring\n- Excel";
    expect(kept(["Free coffee", "Excel"], ad)).toEqual(["Excel"]);
  });
});

describe("CR-126: the whole check on the invented ad", () => {
  it("B10: the offer line is no row; the counts are 4 of 5; nothing is counted as left out", async () => {
    const { generate } = standIn({ script: { ad: READ, match: MATCH } });
    const { report } = await runLiveCheck({ lines: CV_LINES, adText: AD }, { generate, modelId: "m" });
    expect(report.rows.map((r) => [r.id, r.quote, r.status])).toEqual([
      ["R1", "Excel", "met"],
      ["R2", "SQL", "met"],
      ["R3", "weekly sales reports", "met"],
      ["R4", "Experience as a data analyst", "met"],
      ["R5", "Power BI", "missing"],
    ]);
    expect(report.verdict).toMatchObject({ mustTotal: 5, mustMet: 4, mustJudged: 5 });
    expect(report.dropped).toBe(0);
  });
  it("B11: the matching prompt never shows an offer line (here read as an experience requirement, which the matcher would see)", async () => {
    const read: AdReadE = { ...READ, requirements: [...READ.requirements.slice(0, 5), q("experience", "30 vacation days")] };
    const { generate, calls } = standIn({ script: { ad: read, match: MATCH } });
    await runLiveCheck({ lines: CV_LINES, adText: AD }, { generate, modelId: "m" });
    expect(calls[3].prompt).not.toContain("vacation");
    expect(calls[3].prompt).toContain("Power BI");
  });
});
