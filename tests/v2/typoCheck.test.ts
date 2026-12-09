import { describe, expect, it } from "vitest";
import { checkMatch } from "@/lib/v2/check";
import { checkMatchWithRule } from "@/lib/v2/cantTellRule";
import type { LogicalLine } from "@/lib/v2/logicalLines";
import type { MatchAnswer } from "@/lib/v2/schemas";

// CR-75 C1: lib/v2/check.ts keeps its zero-tolerance gate. A met or partly needs a real line, and the quote must be in that line word for word. A misspelling in the CV line lets the AI's corrected quote
// through ONLY by replacing it with the CV's own words, and the gate then runs on those. Invented lines. By hand: L1 has a typo ("Mircosoft Excel"), L2 has none, L3 is another skill.

const lines: LogicalLine[] = [
  { id: "L1", text: "Skills: Mircosoft Excel, SQL" },
  { id: "L2", text: "Built weekly sales reports in Excel" },
  { id: "L3", text: "Managed a team of four" },
] as LogicalLine[];
const answer = (...results: Partial<MatchAnswer["results"][number]>[]): MatchAnswer => ({
  results: results.map((r, i) => ({ requirement: `R${i + 1}`, status: "met", lines: ["L1"], quote: "Microsoft Excel", reason: "r", ...r })),
}) as MatchAnswer;

describe("CR-75 C1: the typo goes through the gate as the CV's own words", () => {
  it("TC1: the AI's corrected quote against a typo in the CV line: met stays met, and the CV's own words are kept", () => {
    expect(checkMatch(answer({}), ["R1"], lines)).toEqual([{ requirement: "R1", asked: "met", status: "met", refused: null, lines: ["L1"], typo: "Mircosoft Excel" }]);
  });
  it("TC2: partly the same", () => {
    expect(checkMatch(answer({ status: "partly" }), ["R1"], lines)[0]).toMatchObject({ status: "partly", typo: "Mircosoft Excel" });
  });
  it("TC3: a quote that is in the line word for word has no typo field at all (the result is as it was before)", () => {
    expect(checkMatch(answer({ lines: ["L2"], quote: "weekly sales reports in Excel" }), ["R1"], lines)).toEqual([{ requirement: "R1", asked: "met", status: "met", refused: null, lines: ["L2"] }]);
  });
  it("TC4: a quote that is not a misspelling of the line is refused as before", () => {
    expect(checkMatch(answer({ quote: "Microsoft Word" }), ["R1"], lines)[0]).toMatchObject({ status: "unconfirmed", refused: "quote-not-in-line" });
    expect(checkMatch(answer({ quote: "Microsoft Excel" }), ["R1"], lines)[0]).not.toMatchObject({ refused: "quote-not-in-line" });
  });
  it("TC5: a met with no line, an unknown line or no quote is refused as before, typo or not", () => {
    expect(checkMatch(answer({ lines: [] }), ["R1"], lines)[0]).toMatchObject({ status: "unconfirmed", refused: "no-line" });
    expect(checkMatch(answer({ lines: ["L9"] }), ["R1"], lines)[0]).toMatchObject({ status: "unconfirmed", refused: "unknown-line" });
    expect(checkMatch(answer({ quote: null as never }), ["R1"], lines)[0]).toMatchObject({ status: "unconfirmed", refused: "quote-not-in-line" });
  });
  it("TC6: a typo in ANOTHER line than the one cited does not help", () => {
    expect(checkMatch(answer({ lines: ["L3"] }), ["R1"], lines)[0]).toMatchObject({ status: "unconfirmed", refused: "quote-not-in-line" });
  });
  it("TC7: the quote is matched against one cited line at a time, and the line that holds it is the one whose words come back", () => {
    expect(checkMatch(answer({ lines: ["L2", "L1"] }), ["R1"], lines)[0]).toMatchObject({ status: "met", typo: "Mircosoft Excel", lines: ["L2", "L1"] });
  });
  it("TC8: the rule layer keeps the typo of a row the model decided, and a requirement the model gave no result for has none", () => {
    const ruled = checkMatchWithRule(answer({}), [{ id: "R1", type: "tool", quote: "Microsoft Excel" }, { id: "R2", type: "tool", quote: "Python" }], lines);
    expect(ruled[0]).toMatchObject({ status: "met", typo: "Mircosoft Excel", rule: null });
    expect(ruled[1]).not.toHaveProperty("typo");
  });
});
