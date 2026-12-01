import { describe, expect, it } from "vitest";
import { INSTRUCTIONS_CHECK } from "@/lib/ai/checkEvidence";

// EC-13a (owner approved on 2026-12-01): three made-up lines are added to the example of the check's instructions (a sixth requirement R6, a seventh CV entry
// E7 and the answer to R6: "close work, but no line names the tool" as partly). Not one other character of the text changes. Why: the calibration run
// 2026-12-01T04-49-50-123Z still had 2 false met (pair-02 R7 and pair-04 R7, both nice-to-have rows where the key says partly); they stayed met after the
// EC-11a sentence and the EC-12a rule 3, so rules alone do not move them. The three example lines are made up and are not in any fixture. (The first wording of them was stopped by the hygiene test: four words overlapped with test material; this second wording was approved by the owner on 2026-12-01.) Everything here is worked
// out by hand.

const R5_REQ = 'R5 "Logs the tides and hangs a gale flag"';
const R6_REQ = "R6 \"Has used the quay's berth-booking app\"";
const E6 = 'E6 | Flag hoist | "Raised the yellow gale pennant when the glass dropped"';
const E7 = 'E7 | Berth desk | "Pencilled each arrival in the quay diary and gave skippers a berth slot"';
const R5_ANS =
  'R5: requirement 5, verdict met, entry 5, quote "Inked each high tide in the pier ledger", more: entry 6, quote "Raised the yellow gale pennant" (the tides are on one line and the flag on another)';
const R6_ANS = 'R6: requirement 6, verdict partly, entry 7, quote "Pencilled each arrival in the quay diary", more empty (berths were handled, but no line names an app)';
const RULE_2_SENTENCE = "A related thing is not enough: a different tool, system or field is not the one the requirement names.";
const RULE_3 =
  "3. partly: the lines show part of it: one of several things asked, no sign of the years, level or size the requirement names, or work close to it where no line names the tool, system or subject the requirement asks for (a clear other word for it counts as naming it).";

const count = (text: string, part: string) => text.split(part).length - 1;

describe("EC-13a the harbour example has a sixth requirement (EX)", () => {
  it("EX1: each of the three lines is in the text exactly once, and the line lengths are 42, 91 and 152 (counted by hand)", () => {
    for (const line of [R6_REQ, E7, R6_ANS]) expect(count(INSTRUCTIONS_CHECK, line), line).toBe(1);
    expect([R6_REQ.length, E7.length, R6_ANS.length]).toEqual([42, 91, 152]);
    // by hand: 42 + 91 + 152 = 285, plus one line break each = 288
    expect(R6_REQ.length + E7.length + R6_ANS.length + 3).toBe(288);
  });

  it("EX2: the order: R6 is right after R5 and before 'CV entries:'; E7 is right after E6 and before 'Answer:'; the R6 answer is right after the R5 answer", () => {
    expect(count(INSTRUCTIONS_CHECK, `${R5_REQ}\n${R6_REQ}\nCV entries:\n`)).toBe(1);
    expect(count(INSTRUCTIONS_CHECK, `${E6}\n${E7}\nAnswer:\n`)).toBe(1);
    expect(count(INSTRUCTIONS_CHECK, `${R5_ANS}\n${R6_ANS}`)).toBe(1);
    // the R5 answer line is the same as before, and the R6 answer is the last line of the text
    expect(INSTRUCTIONS_CHECK.endsWith(`\n${R6_ANS}`)).toBe(true);
    expect(INSTRUCTIONS_CHECK.split("\n").filter((l) => l.startsWith("R5: "))).toEqual([R5_ANS]);
  });

  it("EX3: rule 2 still ends with the EC-11a sentence, and the EC-12a rule 3 is in the text exactly once, as one line", () => {
    const rule2 = INSTRUCTIONS_CHECK.split("\n").find((l) => l.startsWith("2. met:"));
    expect(rule2!.endsWith(RULE_2_SENTENCE)).toBe(true);
    expect(count(INSTRUCTIONS_CHECK, RULE_3)).toBe(1);
    expect(INSTRUCTIONS_CHECK.split("\n").filter((l) => l.startsWith("3. partly"))).toEqual([RULE_3]);
  });

  it("EX4: the length is 4,166 (3,878 + 288), and without the three lines (each with its line break) it is 3,878 again", () => {
    expect(INSTRUCTIONS_CHECK.length).toBe(4166);
    let text = INSTRUCTIONS_CHECK;
    for (const line of [R6_REQ, E7, R6_ANS]) {
      const before = text.length;
      text = text.replace(`\n${line}`, "");
      expect(before - text.length, line).toBe(line.length + 1);
    }
    expect(text.length).toBe(3878);
  });
});
