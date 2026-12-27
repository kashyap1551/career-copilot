// CR-137 (part 5 again, after the second walk), written before lib/v2/live/rowNote.ts. Four weight-3 findings of docs/rounds/CR-135.md: a "Met" or a "Couldn't confirm" stood bare, and a shortfall in
// years was not said beside the headline. NOTES ONLY: no status, no count and no AI instruction changes. THE RULE, by hand:
//   Couldn't confirm -> say what to do. A Met row (not a language, not place-and-hours): the ad asks how well ("confident", "sicherer", "very good"…) and no counted line says a level -> say so;
//   else a tool or skill whose counted lines only name things (at most three words, or a list of such names) -> say so. A must-have of N years met in part -> said under the headline.
import { describe, expect, it } from "vitest";
import { rowNote, yearsShort } from "@/lib/v2/live/rowNote";
import * as W from "@/lib/v2/live/rowNoteWording";
import type { LiveRow } from "@/lib/v2/live/pipeline";
import type { ReqType, Status } from "@/lib/v2/verdict";

const row = (status: Status, type: ReqType, quote: string, lines: string[] = [], group: LiveRow["group"] = "must"): LiveRow => ({
  id: "R1", group, type, quote, summary: quote, status, reason: "", reasonBy: null, rule: null as unknown as LiveRow["rule"], lines: lines.map((text, i) => ({ id: `L${i + 1}`, text })), hints: [],
});

describe("CR-137: what a bare status needs beside it", () => {
  it("RN1: couldn't confirm says what to do", () => {
    expect(rowNote(row("unconfirmed", "education", "A degree in engineering"))).toBe(W.NOTE_UNCONFIRMED);
  });
  it("RN2: a level the ad asks and no counted line says", () => {
    expect(rowNote(row("met", "tool", "Confident use of Excel", ["Kept the weekly sales sheet in Excel"]))).toBe(W.NOTE_LEVEL);
    expect(rowNote(row("met", "tool", "Sicherer Umgang mit SAP", ["Stücklisten in SAP gepflegt"]))).toBe(W.NOTE_LEVEL);
    expect(rowNote(row("met", "tool", "Very good knowledge of SolidWorks", ["SolidWorks (very good), CATIA"]))).toBeNull();
  });
  it("RN3: a line that only names the tool", () => {
    expect(rowNote(row("met", "tool", "Dashboards in Tableau", ["Tableau"]))).toBe(W.NOTE_BARE);
    expect(rowNote(row("met", "tool", "SQL", ["Skills: SQL, Python, Excel"]))).toBe(W.NOTE_BARE);
    expect(rowNote(row("met", "tool", "Dashboards in Tableau", ["Built a sales dashboard in Tableau for the shops"]))).toBeNull();
    expect(rowNote(row("met", "tool", "Dashboards in Tableau", ["Tableau", "Built a sales dashboard in Tableau for the shops"]))).toBeNull();
  });
  it("RN4: nothing beside a language, a place, a partly or a missing", () => {
    expect(rowNote(row("met", "language", "Fluent English", ["English (native)"]))).toBeNull();
    expect(rowNote(row("met", "logistics", "Based in Berlin", ["Berlin"]))).toBeNull();
    expect(rowNote(row("partly", "tool", "Confident use of Excel", ["Excel"]))).toBeNull();
    expect(rowNote(row("missing", "tool", "Excel"))).toBeNull();
  });
  it("RN5: years met only in part are named for the headline; a wish for them is not", () => {
    const years = row("partly", "experience", "5 years of experience as a data analyst", ["Working student, 2024 - 2025"]);
    expect(yearsShort([row("met", "tool", "SQL", ["SQL"]), years])).toBe(years);
    expect(yearsShort([row("partly", "experience", "3 Jahre Berufserfahrung", [], "nice")])).toBeNull();
    expect(yearsShort([row("met", "experience", "5 years of experience")])).toBeNull();
  });
  it("RN6: the sentences, letter for letter (DRAFT N37 to N40)", () => {
    expect(W.NOTE_UNCONFIRMED).toBe("Look at your CV yourself: a line that shows this still counts for an employer, even though this check could not confirm it.");
    expect(W.NOTE_LEVEL).toBe("The ad asks how well you know this. The line counted here does not say.");
    expect(W.NOTE_BARE).toBe("The line counted here only names it. Be ready to say what you did with it.");
    expect(W.YEARS_SHORT("5 years of experience")).toBe("The ad asks for a number of years that your CV shows only in part: “5 years of experience”.");
  });
});
