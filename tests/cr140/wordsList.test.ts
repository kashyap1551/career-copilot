// CR-140 and CR-141: the guard of tests/wordsToApprove.test.ts, for this night's own list: every new sentence is on docs/WORDS-TO-APPROVE-1228.md word for word, and nothing else is.
// Sentences made from numbers: one example each, typed by hand.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { YEARS_GAP } from "@/lib/v2/live/yearsWording";
import * as P from "@/lib/v2/plan/wording";

const listed = readFileSync("docs/WORDS-TO-APPROVE-1228.md", "utf8")
  .split("\n")
  .filter((l) => /^\| W\d+ \|/.test(l))
  .map((l) => l.slice(1, -1).split("|").map((c) => c.trim()));

const strings = (value: unknown): string[] => (typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : []);
const inCode = new Set([YEARS_GAP("5 years", "1"), ...strings(Object.values(P))]);

describe("CR-140: tonight's words and their list", () => {
  it("W1228: word for word, both ways", () => {
    const words = new Set(listed.map((c) => c[1]));
    expect([...inCode].filter((s) => !words.has(s))).toEqual([]);
    expect([...words].filter((s) => !inCode.has(s))).toEqual([]);
    expect(listed.filter((c) => !c[2])).toEqual([]);
  });
});
