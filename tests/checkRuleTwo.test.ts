import { describe, expect, it } from "vitest";
import { INSTRUCTIONS_CHECK } from "@/lib/ai/checkEvidence";

// EC-11a (owner approved on 2026-12-01): ONE sentence is added at the end of rule 2 of the check's instructions, on the same line, after one space. Not one other
// character of the text changes. Why: the calibration run of 2026-12-01 had one false met (pair-02 R7: a related tool was taken for the one the requirement names).
// Everything here is worked out by hand.

const SENTENCE = "A related thing is not enough: a different tool, system or field is not the one the requirement names.";
const OLD_RULE_2 =
  "2. met: a hiring manager who reads only the cited line or lines would agree the person has done what the requirement asks. If the requirement lists several things, every one of them must be shown, by the one line or by the cited lines together.";

describe("EC-11a rule 2 of the check instructions (RT)", () => {
  it("RT1: the sentence has 102 characters (counted by hand: 'A related thing is not enough: ' is 31, 'a different tool, system or field ' is 34, 'is not the one the requirement names.' is 37)", () => {
    expect(SENTENCE.length).toBe(102);
  });

  it("RT2: the text contains the sentence exactly once, and rule 2 (one line of the text) ends with it", () => {
    expect(INSTRUCTIONS_CHECK.split(SENTENCE).length - 1).toBe(1);
    const rule2 = INSTRUCTIONS_CHECK.split("\n").find((l) => l.startsWith("2. met:"));
    expect(rule2).toBeDefined();
    expect(rule2!.endsWith(SENTENCE)).toBe(true);
  });

  it("RT3: rule 2 is the old rule 2, one space, and the sentence: nothing else in the rule changed", () => {
    const rule2 = INSTRUCTIONS_CHECK.split("\n").find((l) => l.startsWith("2. met:"));
    expect(rule2).toBe(`${OLD_RULE_2} ${SENTENCE}`);
  });

  it("RT4: the rule 2 sentence is one space and 102 characters of the text: without them the length is 103 less (EC-14a made the whole text 3,883, so 3,780 without them; it was 3,878 and 3,775 before EC-14a, 3,739 and 3,636 before EC-12a)", () => {
    expect(INSTRUCTIONS_CHECK.length).toBe(3883);
    expect(INSTRUCTIONS_CHECK.replace(` ${SENTENCE}`, "").length).toBe(3780); // 3,883 - 103
  });
});
