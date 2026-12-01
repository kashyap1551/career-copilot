import { describe, expect, it } from "vitest";
import { INSTRUCTIONS_CHECK } from "@/lib/ai/checkEvidence";

// EC-14a (owner decided on 2026-12-01): ONE word is inserted in the first sentence of rule 2 of the check's instructions: "reads the cited line or lines"
// becomes "reads only the cited line or lines". Not one other character of the text changes. Why: the two rows pair-02 R7 and pair-04 R7 were answered met in
// every saved run since EC-10a, and not met in all three saved runs with the old text; in the instructions the first sentence of rule 2 is the only change to how
// ONE line is judged (before EC-10a it said "reads only that line"). Everything here is worked out by hand.

const OLD_FIRST = "2. met: a hiring manager who reads the cited line or lines would agree the person has done what the requirement asks.";
const NEW_FIRST = "2. met: a hiring manager who reads only the cited line or lines would agree the person has done what the requirement asks.";
const RULE_2_SENTENCE = "A related thing is not enough: a different tool, system or field is not the one the requirement names.";
const RULE_3 =
  "3. partly: the lines show part of it: one of several things asked, no sign of the years, level or size the requirement names, or work close to it where no line names the tool, system or subject the requirement asks for (a clear other word for it counts as naming it).";

const count = (text: string, part: string) => text.split(part).length - 1;

describe("EC-14a rule 2 says 'reads only the cited line or lines' (RO)", () => {
  it("RO1: the new first sentence is in the text exactly once, and the old wording 'reads the cited line' is gone", () => {
    expect(count(INSTRUCTIONS_CHECK, NEW_FIRST)).toBe(1);
    expect(INSTRUCTIONS_CHECK).not.toContain("reads the cited line");
    expect(INSTRUCTIONS_CHECK.split("\n").find((l) => l.startsWith("2. met:"))!.startsWith(NEW_FIRST)).toBe(true);
    // the new sentence is the old one with "only " (o, n, l, y and a space: 5 characters) after "reads "
    expect(NEW_FIRST.length - OLD_FIRST.length).toBe(5);
    expect(NEW_FIRST.replace("reads only the", "reads the")).toBe(OLD_FIRST);
  });

  it("RO2: rule 2 still ends with the EC-11a sentence, and rule 3 is the EC-12a rule 3 word for word, once", () => {
    const rule2 = INSTRUCTIONS_CHECK.split("\n").find((l) => l.startsWith("2. met:"));
    expect(rule2!.endsWith(` ${RULE_2_SENTENCE}`)).toBe(true);
    expect(count(INSTRUCTIONS_CHECK, RULE_2_SENTENCE)).toBe(1);
    expect(count(INSTRUCTIONS_CHECK, RULE_3)).toBe(1);
    expect(INSTRUCTIONS_CHECK.split("\n").filter((l) => l.startsWith("3. partly"))).toEqual([RULE_3]);
  });

  it("RO3: the length is 3,883 (3,878 + 5), and 3,878 without the five characters 'only '", () => {
    expect(INSTRUCTIONS_CHECK.length).toBe(3883);
    expect(INSTRUCTIONS_CHECK.replace("reads only the cited", "reads the cited").length).toBe(3878);
  });
});
