// CR-145: the guard of this round's new words, as tests/cr140/wordsList.test.ts is for the night's: every sentence is on docs/WORDS-TO-APPROVE-1228B.md word for word, and nothing else is.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { YEARS_FROM_DATES, YEARS_LENGTH } from "@/lib/v2/live/yearsWording";

const listed = readFileSync("docs/WORDS-TO-APPROVE-1228B.md", "utf8")
  .split("\n")
  .filter((l) => /^\| W\d+ \|/.test(l))
  .map((l) => l.slice(1, -1).split("|").map((c) => c.trim()));

describe("CR-145: the new words and their list", () => {
  it("W1228B: word for word, both ways", () => {
    expect(listed.map((c) => c[1])).toEqual([YEARS_FROM_DATES("3 years", "Mar 2024 to Sep 2025", YEARS_LENGTH(19))]);
    expect(listed.filter((c) => !c[2])).toEqual([]);
  });
  it("the length in words", () => {
    expect([1, 6, 12, 13, 19, 24, 39].map(YEARS_LENGTH)).toEqual(["1 month", "6 months", "1 year", "1 year 1 month", "1 year 7 months", "2 years", "3 years 3 months"]);
  });
});
