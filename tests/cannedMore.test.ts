import { describe, expect, it } from "vitest";
import { answersFromKey } from "@/lib/engine/evalEveryCvCheckCanned";
import { checkEveryCvKey } from "@/lib/engine/evalEveryCvKey";
import { checkAnswerSchema } from "@/lib/schemas/check";

// EC-10b: the fake model of the dry run answers in the SHAPE of the answer schema (it found out that the dry run was refused by the schema after EC-10a added
// the field `more`). Invented data: one requirement met on CV line 2, one none. By hand: two answers, both with `more` empty.
const KEY = 'R1 [must] "You write SQL queries."\nverdict: met\ncv line(s): 2\nunsure:\nwhy:\n\nR2 [must] "You hold a forklift licence."\nverdict: none\ncv line(s):\nunsure:\nwhy:';
const AD = "You write SQL queries.\nYou hold a forklift licence.";
const LINES = ["Jane Sample", "Wrote SQL queries for the weekly report"];
const PROMPT = 'Requirements:\nR1 "You write SQL queries."\nR2 "You hold a forklift licence."\nCV entries:\nE1 | CV line 1 | "Jane Sample"\nE2 | CV line 2 | "Wrote SQL queries for the weekly report"';

describe("EC-10b the dry run's fake model (CM)", () => {
  it("CM1: every canned answer has `more` (empty) and the whole reply passes the answer schema", () => {
    const answers = answersFromKey(PROMPT, checkEveryCvKey(KEY, AD, LINES.length), LINES);
    expect(answers).toEqual([
      { requirement: 1, verdict: "met", entry: 2, quote: "Wrote SQL queries", more: [] },
      { requirement: 2, verdict: "none", entry: null, quote: null, more: [] },
    ]);
    expect(checkAnswerSchema.safeParse({ answers }).success).toBe(true);
  });
});
