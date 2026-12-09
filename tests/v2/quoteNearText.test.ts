import { describe, expect, it } from "vitest";
import { quoteInText, quoteNearText } from "@/lib/v2/quoteInText";

// CR-75 B (docs/rounds/CR-75.md): a quote that differs from the cited CV line only by a small misspelling. Every line and quote here is invented. By hand, the rules: same number of words in the same order
// (each part of a quote with an ellipsis on its own, in order); at least 3 words in all, or one word of 6 letters or more; at least half of the words exact (a quote of one word may differ in that one);
// a differing word is within 1 edit of its pair (2 when both have 8 letters or more; two neighbouring letters swapped is 1), keeps its first letter, and is neither a number nor a word of 3 letters or fewer.
// What comes back is the CV's own words, cut from the line, never the quote's.

const near = (quote: string, line: string) => quoteNearText(quote, line);

describe("CR-75 B: accepted", () => {
  const ACCEPTED: [string, string, string, string][] = [
    ["QN1 two letters swapped inside a word", "Microsoft Excel", "Advanced Mircosoft Excel, SQL", "Mircosoft Excel"],
    ["QN2 two neighbouring letters swapped, one word of six", "Python", "Pyhton and R", "Pyhton"],
    ["QN3 a letter missing", "management", "Project managment and planning", "managment"],
    ["QN4 two parts with an ellipsis, one typo", "Led a team … in Microsoft Excel", "Led a team of four, reporting in Mircosoft Excel weekly", "Led a team … in Mircosoft Excel"],
    ["QN5 three words, one of them with a typo", "Excel and SQL", "Reports in Exel and SQL", "Exel and SQL"],
    ["QN6 two edits, both words of eight letters or more", "Administration", "Office Adminstraton duties", "Adminstraton"],
    ["QN7 capitals and punctuation do not matter", "microsoft excel", "TOOLS: MIRCOSOFT EXCEL.", "MIRCOSOFT EXCEL"],
    ["QN8 the typo is in the quote, not the line", "Mircosoft Excel", "Skills: Microsoft Excel, SQL", "Microsoft Excel"],
  ];
  for (const [name, quote, line, span] of ACCEPTED) {
    it(`${name}: the CV's own words come back`, () => {
      expect(quoteInText(quote, line), "it is a case for the tolerant match only").toBe(false);
      expect(near(quote, line)).toBe(span);
    });
  }
  it("QN9: what comes back is in the line word for word, so the zero-tolerance check passes on it", () => {
    for (const [, quote, line] of ACCEPTED) expect(quoteInText(near(quote, line)!, line)).toBe(true);
  });
});

describe("CR-75 B: refused", () => {
  const REFUSED: [string, string, string][] = [
    ["QN10 Java is not JavaScript", "Java", "Five years of JavaScript"],
    ["QN11 C# is not C++", "C#", "Worked in C++ daily"],
    ["QN12 a year is exact: 2018 is not 2019", "Founded in 2018", "Founded in 2019"],
    ["QN13 too short: one word of five letters", "Excel", "Exce"],
    ["QN14 a different word, not a typo", "Microsoft Word", "Microsoft Excel"],
    ["QN15 reordered", "Excel Microsoft", "Microsoft Excel"],
    ["QN16 one word added to the quote", "Microsoft Office Excel", "Mircosoft Excel"],
    ["QN17 one word missing from the quote", "Microsoft Excel Office", "Mircosoft Excel"],
    ["QN18 SQL is not SQLite", "SQL", "SQLite"],
    ["QN19 two edits in a word of seven: too many", "payroll processing", "paryol processing"],
    ["QN20 the first letter is kept", "Python", "Qython and R"],
    ["QN21 the first letter, dropped", "management", "Project anagement"],
    ["QN22 two short words in all, none of six letters", "Word Excel", "Wrod Excel"],
    ["QN23 a number inside a longer quote must be exact", "Excel 2019 skills", "Excel 2018 skills"],
    ["QN24 every word differs: fewer than half exact", "Microsoft Excel Reports", "Mircosoft Excl Reprots"],
    ["QN25 a word of three letters or fewer must be exact", "Use of SQL daily and Excel", "Use of SOL daily and Excel"],
    ["QN26 nothing like it", "Experience leading a team", "Built weekly sales reports in Excel and SQL"],
    ["QN27 an empty quote", "", "Built weekly sales reports in Excel and SQL"],
    ["QN28 a quote that is only an ellipsis", "…", "Built weekly sales reports in Excel and SQL"],
  ];
  for (const [name, quote, line] of REFUSED) it(`${name}: nothing`, () => expect(near(quote, line)).toBeNull());
  it("QN29: the second part of a quote with an ellipsis must come after the first", () => {
    expect(near("in Microsoft Excel … Led a team", "Led a team of four, reporting in Mircosoft Excel weekly")).toBeNull();
  });
});
