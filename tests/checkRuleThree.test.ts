import { describe, expect, it } from "vitest";
import { INSTRUCTIONS_CHECK } from "@/lib/ai/checkEvidence";

// EC-12a (owner approved on 2026-12-01): rule 3 of the check's instructions is replaced; nothing else in the text changes by one character (the sentence EC-11a
// added to rule 2 stays). Why: the calibration run 2026-12-01T03-07-42-030Z had 2 false met (pair-02 R7 and pair-04 R7, both nice-to-have rows where the key
// says partly); rule 3 had no place for "close to it, but the thing itself is not named". Everything here is worked out by hand.

const OLD_RULE_3 = "3. partly: the lines show part of it: one of several things asked, or no sign of the years, level or size the requirement names.";
const NEW_RULE_3 =
  "3. partly: the lines show part of it: one of several things asked, no sign of the years, level or size the requirement names, or work close to it where no line names the tool, system or subject the requirement asks for (a clear other word for it counts as naming it).";
const RULE_2_SENTENCE = "A related thing is not enough: a different tool, system or field is not the one the requirement names.";

describe("EC-12a rule 3 of the check instructions (RR)", () => {
  it("RR1: the new rule 3 is in the text exactly once, as one line, and the old rule 3 is gone", () => {
    expect(INSTRUCTIONS_CHECK.split(NEW_RULE_3).length - 1).toBe(1);
    expect(INSTRUCTIONS_CHECK.split("\n").filter((l) => l.startsWith("3. partly"))).toEqual([NEW_RULE_3]);
    expect(INSTRUCTIONS_CHECK).not.toContain(OLD_RULE_3);
  });

  it("RR2: rule 2 still ends with the sentence EC-11a added", () => {
    const rule2 = INSTRUCTIONS_CHECK.split("\n").find((l) => l.startsWith("2. met:"));
    expect(rule2!.endsWith(RULE_2_SENTENCE)).toBe(true);
  });

  it("RR3: the length is 4,166 (EC-13a added 288 characters to the example; it was 3,878): 4,027 with the old rule 3 (4,166 - 139), 3,739 with the old rule 3 and without the EC-13a lines", () => {
    expect(NEW_RULE_3.length - OLD_RULE_3.length).toBe(139);
    expect(INSTRUCTIONS_CHECK.length).toBe(4166);
    expect(INSTRUCTIONS_CHECK.replace(NEW_RULE_3, OLD_RULE_3).length).toBe(4027); // 4,166 - 139
  });
});
