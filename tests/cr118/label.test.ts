import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INTERVIEW_LABEL } from "@/lib/v2/interview/wording";

// CR-118: the label above the interview questions was 143 characters; the layout rule (e2e/support.ts goodLayout) allows a line of 110 at most. The reviewer (an AI) approved the
// shorter label at the owner's request on 16 Dec 2026, on condition that the meaning is unchanged. Written BEFORE the label changed.
const OLD = "Likely questions, written by AI. Nobody knows what you will really be asked. Every point rests on a line of your CV; read it before you use it.";
const read = (f: string) => readFileSync(f, "utf8");

describe("CR-118: the label above the interview questions fits one layout line and says the same", () => {
  it("L1: it is 110 characters or fewer", () => {
    expect(INTERVIEW_LABEL.length).toBeLessThanOrEqual(110);
  });
  it("L2: it keeps the four things the old label said, in plain words", () => {
    expect(INTERVIEW_LABEL).toMatch(/^Likely questions/);
    expect(INTERVIEW_LABEL).toMatch(/written by AI/);
    expect(INTERVIEW_LABEL).toMatch(/Nobody knows/);
    expect(INTERVIEW_LABEL).toMatch(/Each point rests on a CV line/);
    expect(INTERVIEW_LABEL).toMatch(/read it first/);
    expect(INTERVIEW_LABEL).not.toBe(OLD);
  });
  it("L3: the old sentence is gone from the code, and the list row I7 shows the new one with the approval on record", () => {
    expect(read("lib/v2/interview/wording.ts")).not.toContain(OLD);
    const list = read("docs/interview/WORDS-TO-APPROVE.md");
    expect(list.split(OLD).length - 1).toBe(1); // only the record line of the change shows the old words, beside the new
    const row = list.split("\n").find((l) => l.startsWith("| I7 |"));
    expect(row).toContain(INTERVIEW_LABEL);
    expect(row).not.toContain(OLD);
    expect(list).toContain("I7: shortened in CR-118 (143 to 106 characters), approved by the reviewer (an AI), at the owner's request, 16 Dec 2026");
  });
});
