import { describe, expect, it } from "vitest";
import { skills } from "@/fixtures/skills";
import { fromCv } from "@/lib/engine/fromCv";

// EC-7c item 6: a skill whose name has one or two letters (R, C, Go) can never give a quote with a word of 3 letters, so it was always removed.
// Allowed in fromCv only: the name is a LISTED skill, the quote is the name or holds it as a whole word, and the cited line holds the quote.
// "As a whole word" here also means: not part of a longer token such as C++, R&D or go-to-market. Invented lines.
//
// HAND-WORKED, written before the code was changed:
//   line 1 "Charts in R and Go at the boat club"   R and Go stand alone
//   line 2 "Reporting rows for every crew"         no R stands alone (r only inside words)
//   line 3 "Wrote C++ tools"   line 4 "Ran R&D days"   line 5 "Planned the go-to-market week"
//   line 6 "Skills: R, C, Go"  line 7 "Skills: Q"  (Q is no skill on the list)   line 8 "We model in R."   line 9 "Waited for me"

const LINES = [
  "Charts in R and Go at the boat club",
  "Reporting rows for every crew",
  "Wrote C++ tools",
  "Ran R&D days",
  "Planned the go-to-market week",
  "Skills: R, C, Go",
  "Skills: Q",
  "We model in R.",
  "Waited for me",
];
const run = (name: string, line: number, quote: string) => fromCv({ skills: [{ name, line, quote }] }, LINES, skills);
const kept = (name: string, line: number, quote: string) => run(name, line, quote).skills.map((s) => [s.skillId, s.line, s.label]);
const why = (name: string, line: number, quote: string) => run(name, line, quote).removed.map((r) => r.why);

describe("EC-7c 6: listed skills with a name of one or two letters", () => {
  it("SN1: R and Go with the name as the quote, standing alone in the line: kept and named", () => {
    expect(kept("R", 1, "R")).toEqual([["r-language", 1, "named"]]);
    expect(kept("Go", 1, "Go")).toEqual([["go-language", 1, "named"]]);
  });

  it("SN2: a quote that holds the name as a whole word: kept (R, C and Go from one list line); a full stop at the end of a line is no obstacle", () => {
    const q = "R, C, Go";
    const r = fromCv({ skills: ["R", "C", "Go"].map((name) => ({ name, line: 6, quote: q })) }, LINES, skills);
    expect(r.skills.map((s) => s.skillId)).toEqual(["r-language", "c-language", "go-language"]);
    expect(r.removed).toEqual([]);
    expect(kept("R", 1, "in R")).toEqual([["r-language", 1, "named"]]);
    expect(kept("R", 8, "R")).toEqual([["r-language", 8, "named"]]);
  });

  it("SN3: the letter only inside another word: removed", () => {
    expect(why("R", 2, "R")).toEqual(["quote-too-short"]);
    expect(why("Go", 2, "Go")).toEqual(["quote-too-short"]);
    expect(why("R", 9, "r me")).toEqual(["quote-too-short"]); // "for me" holds "r me", but its r ends the word "for"
  });

  it("SN4: part of a longer token is not the skill: C++, R&D, go-to-market", () => {
    expect(why("C", 3, "C")).toEqual(["quote-too-short"]);
    expect(why("R", 4, "R")).toEqual(["quote-too-short"]);
    expect(why("Go", 5, "go")).toEqual(["quote-too-short"]);
  });

  it("SN5: a short name that is not on the list: removed", () => {
    expect(why("Q", 7, "Q")).toEqual(["quote-too-short"]);
  });

  it("SN6: a quote without the name, or one the line does not hold: removed", () => {
    expect(why("R", 6, "C")).toEqual(["quote-too-short"]);
    expect(why("R", 6, "in R")).toEqual(["quote-too-short"]);
  });

  it("SN7: a longer name keeps the old rule: a quote with no real word is still removed", () => {
    expect(why("SQL", 6, "a")).toEqual(["quote-too-short"]);
    expect(why("Excel", 6, "R, C")).toEqual(["quote-too-short"]);
  });

  // The rule is for one or two letters only. With a made-up list that holds a skill of THREE letters which is itself a filler word ("und"), the
  // quote has no real word and the exception must not apply.
  it("SN8: a three-letter name does not get the exception", () => {
    const made = [{ id: "und", name: "Und" }];
    const r = fromCv({ skills: [{ name: "Und", line: 1, quote: "und" }] }, ["Boats und sails"], made);
    expect(r.skills).toEqual([]);
    expect(r.removed.map((x) => x.why)).toEqual(["quote-too-short"]);
  });
});
