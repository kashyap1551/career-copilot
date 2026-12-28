// CR-150, finding 4: "Fluent German (C1) and good English." with a row for German only: nothing on the result checked the English. Code now gives it its own row. Expectations worked out by hand.
import { describe, expect, it } from "vitest";
import { LANGUAGE_BELOW_REASON } from "@/lib/v2/languageRule";
import { unreadLanguages } from "@/lib/v2/live/secondLanguage";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { standIn } from "../v2live/standIns";

const german = (quote: string, group: "must" | "nice" = "must") => ({ type: "language" as const, quote, group });
const found = (ad: string, rows: ReturnType<typeof german>[]) => unreadLanguages(rows, ad).map((f) => [f.quote, f.group]);

describe("CR-150 (4): a language with its level that no row asks about", () => {
  it.each([
    ["Fluent German (C1) and good English.", "Fluent German (C1)", [["good English", "must"]]],
    ["Fließende Deutschkenntnisse (C1) und gute Englischkenntnisse.", "Fließende Deutschkenntnisse (C1)", [["gute Englischkenntnisse", "must"]]],
    ["Fluent German (C1), very good command of English.", "Fluent German (C1)", [["very good command of English", "must"]]],
    ["Fluent German (C1), good English is a plus.", "Fluent German (C1)", [["good English is a plus", "nice"]]],
    ["Fluent German (C1), good English and basic French.", "Fluent German (C1)", [["good English", "must"], ["basic French", "must"]]],
  ])("%s", (ad, row, expected) => {
    expect(found(`Your profile\n${ad}`, [german(row)])).toEqual(expected);
  });

  it("beside a nice-to-have it is a nice-to-have too", () => {
    expect(found("Nice to have: basic German and good English.", [german("basic German", "nice")])).toEqual([["good English", "nice"]]);
  });

  it.each([
    ["the row already quotes both", "Fluent German (C1) and good English.", ["Fluent German (C1) and good English"]],
    ["the other language has its own row", "Fluent German (C1) and good English.", ["Fluent German (C1)", "good English"]],
    ["either one will do", "Fluent German (C1) or good English.", ["Fluent German (C1)"]],
    ["either one will do, said after a comma", "Good English, or fluent German (C1).", ["fluent German (C1)"]],
    ["no level is asked for the other", "Fluent German (C1) and English.", ["Fluent German (C1)"]],
    ["the words are about something else", "Fluent German (C1) and you enjoy working with our excellent English-speaking colleagues.", ["Fluent German (C1)"]],
    ["another sentence, which this does not read", "Fluent German (C1). Good English.", ["Fluent German (C1)"]],
  ])("adds nothing: %s", (_why, ad, rows) => {
    expect(found(ad, rows.map((q) => german(q)))).toEqual([]);
  });

  it("adds nothing where the ad has no language row at all", () => {
    expect(found("Good English.", [])).toEqual([]);
  });
});

describe("CR-150 (4): in a whole check", () => {
  const AD = "Reporting Analyst, Beispiel Data GmbH\nYour profile\nFluent German (C1) and good English.\nSQL."; // three lines, so that there is enough to judge
  const run = async (languageLine: string, languages: { language: string; level: string | null }[]) => {
    const { generate } = standIn({
      script: {
        ad: { title: "Reporting Analyst", company: "Beispiel Data GmbH", requirements: [{ group: "must", type: "language", quote: "Fluent German (C1)", summary: "German C1", logistics: null }, { group: "must", type: "tool", quote: "SQL", summary: "SQL", logistics: null }] },
        match: { results: [{ requirement: "R1", status: "met", lines: ["L2"], quote: "German (C1)", reason: "German is listed at C1." }, { requirement: "R2", status: "met", lines: ["L3"], quote: "SQL", reason: "SQL is used." }] },
        cv: { location: { text: "Berlin", lines: ["L1"] }, languages: languages.map((l) => ({ ...l, lines: ["L2"] })), education: [], experience: [], projects: [], skills: [] },
        cvfacts: { place: { city: "Berlin", region: null, country: "DE", lines: ["L1"] }, availability: [], permits: [] },
      },
    });
    const { report } = await runLiveCheck({ lines: ["Jane Sample, Berlin", languageLine, "Wrote SQL queries"], adText: AD }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-28T10:00:00Z") });
    return report;
  };

  it("B2 or better: met, with the CV's line, and counted", async () => {
    const report = await run("Languages: German (C1), English (C2)", [{ language: "German", level: "C1" }, { language: "English", level: "C2" }]);
    expect(report.rows.map((r) => [r.quote, r.status])).toEqual([["Fluent German (C1)", "met"], ["good English", "met"], ["SQL", "met"]]);
    expect(report.rows[1].lines.map((l) => l.id)).toEqual(["L2"]);
    expect([report.verdict.mustMet, report.verdict.mustTotal]).toEqual([3, 3]);
    expect(new Set(report.rows.map((r) => r.id)).size).toBe(3);
  });

  it("below: missing, said by code, and the level says so", async () => {
    const report = await run("Languages: German (C1), English (B1)", [{ language: "German", level: "C1" }, { language: "English", level: "B1" }]);
    expect(report.rows[1]).toMatchObject({ status: "missing", reason: LANGUAGE_BELOW_REASON, reasonBy: "code", rule: "language-level", lines: [] });
    expect([report.verdict.mustMet, report.verdict.mustTotal, report.verdict.level]).toEqual([2, 3, "Long shot"]);
  });

  it("not on the CV at all: missing, as for any language row", async () => {
    const report = await run("Languages: German (C1)", [{ language: "German", level: "C1" }]);
    expect(report.rows[1]).toMatchObject({ status: "missing", reason: LANGUAGE_BELOW_REASON });
  });

  it("named without a level: not guessed", async () => {
    const report = await run("Languages: German (C1), English", [{ language: "German", level: "C1" }, { language: "English", level: null }]);
    expect(report.rows[1]).toMatchObject({ status: "unconfirmed", reason: "", reasonBy: null, lines: [] }); // the row's own note says to look at the CV
  });
});
