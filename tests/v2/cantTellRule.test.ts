import { describe, expect, it } from "vitest";
import { checkMatch } from "@/lib/v2/check";
import { checkMatchWithRule, NOT_FOUND_ON_CV, readRequirementId, RULE_TYPES } from "@/lib/v2/cantTellRule";
import type { LogicalLine } from "@/lib/v2/logicalLines";
import type { MatchAnswer } from "@/lib/v2/schemas";
import { verdict } from "@/lib/v2/verdict";

// CR-47 part B: the can't-tell rule, worked out by hand on invented data. The rule was written after the Day 0 and Day 0B results were seen (CR-47).
//
// THE RULE: a "can't tell" is allowed only for a quality, and for logistics the CV does not state. For any other type (tool, experience, education, language) a
// "can't tell" with no cited line (or only a line that does not exist) becomes MISSING, with the reason "Not found on your CV.". A "can't tell" that cites a line that
// exists is KEPT as "can't tell" (for the reviewer) and marked "cited-kept", so the report can count it. A requirement the AI gave no result for is left as it was.
//
// THE CV: L1 "Sam Example, junior developer", L2 "Built a small web shop in TypeScript and React", L3 "Languages: English (native), German (B1)".
// THE REQUIREMENTS: R1 tool, R2 experience, R3 education, R4 language, R5 quality, R6 logistics (all answered cant_tell with no line);
//  R7 tool cant_tell citing L2; R8 quality cant_tell citing L3; R9 tool with no result at all; R10 tool met citing L2 ("TypeScript"); R11 tool cant_tell citing L9 (no such line).
// EXPECTED, by hand:
//  R1 R2 R3 R4: status missing, rule "not-found", reason "Not found on your CV.", asked still "cant_tell".
//  R5 (quality) and R6 (logistics): unchanged, cant_tell, rule null.
//  R7: cant_tell, rule "cited-kept", lines [L2]. R8: cant_tell, rule "cited-kept", lines [L3] (a quality's cited can't-tell is kept and counted too).
//  R9: cant_tell, asked "none", rule null (the AI said nothing: nothing to correct).
//  R10: met, rule null, lines [L2]. R11: missing, rule "not-found" (it cited only a line that does not exist: no evidence).

const line = (n: number, text: string): LogicalLine => ({ id: `L${n}`, text, from: [n] });
const CV = [line(1, "Sam Example, junior developer"), line(2, "Built a small web shop in TypeScript and React"), line(3, "Languages: English (native), German (B1)")];
const answered = (requirement: string, status: MatchAnswer["results"][number]["status"], lines: string[] = [], quote: string | null = null) => ({ requirement, status, lines, quote, reason: "x" });
const TYPES = { R1: "tool", R2: "experience", R3: "education", R4: "language", R5: "quality", R6: "logistics", R7: "tool", R8: "quality", R9: "tool", R10: "tool", R11: "tool" } as const;
const REQS = Object.entries(TYPES).map(([id, type]) => ({ id, type }));
const ANSWER: MatchAnswer = {
  results: [
    answered("R1", "cant_tell"),
    answered("R2", "cant_tell"),
    answered("R3", "cant_tell"),
    answered("R4", "cant_tell"),
    answered("R5", "cant_tell"),
    answered("R6", "cant_tell"),
    answered("R7", "cant_tell", ["L2"]),
    answered("R8", "cant_tell", ["L3"]),
    answered("R10", "met", ["L2"], "TypeScript"),
    answered("R11", "cant_tell", ["L9"]),
  ],
};

describe("CR-47 the can't-tell rule", () => {
  const out = checkMatchWithRule(ANSWER, REQS, CV);
  const of = (id: string) => out.find((r) => r.requirement === id)!;

  it("CT1: the rule's types are tool, experience, education and language", () => {
    expect([...RULE_TYPES].sort()).toEqual(["education", "experience", "language", "tool"]);
  });

  it("CT2: each of the four types with a can't-tell and no line becomes missing, with the reason", () => {
    for (const id of ["R1", "R2", "R3", "R4"]) {
      expect(of(id)).toMatchObject({ status: "missing", asked: "cant_tell", rule: "not-found", reason: NOT_FOUND_ON_CV, lines: [], refused: null });
    }
    expect(NOT_FOUND_ON_CV).toBe("Not found on your CV.");
  });

  it("CT3: a quality and a logistics requirement are untouched", () => {
    expect(of("R5")).toMatchObject({ status: "cant_tell", rule: null, reason: null });
    expect(of("R6")).toMatchObject({ status: "cant_tell", rule: null, reason: null });
  });

  it("CT4: a can't-tell that cites a line that exists is kept, with that line, and marked so it can be counted (a quality's too)", () => {
    expect(of("R7")).toMatchObject({ status: "cant_tell", rule: "cited-kept", lines: ["L2"] });
    expect(of("R8")).toMatchObject({ status: "cant_tell", rule: "cited-kept", lines: ["L3"] });
  });

  it("CT5: a requirement the AI gave no result for is left as it was", () => {
    expect(of("R9")).toMatchObject({ status: "cant_tell", asked: "none", rule: null });
  });

  it("CT6: a met stands as before; a can't-tell that cites only a line that does not exist counts as citing none", () => {
    expect(of("R10")).toMatchObject({ status: "met", rule: null, lines: ["L2"] });
    expect(of("R11")).toMatchObject({ status: "missing", rule: "not-found" });
  });

  it("CT7: apart from the rule the result is what checkMatch gives (the same ids, in the same order, the same statuses for everything the rule leaves alone)", () => {
    const plain = checkMatch(ANSWER, REQS.map((r) => r.id), CV);
    expect(out.map((r) => r.requirement)).toEqual(plain.map((r) => r.requirement));
    for (const id of ["R5", "R6", "R9", "R10"]) {
      const { rule, reason, ...rest } = of(id);
      void rule;
      void reason;
      expect(rest).toEqual(plain.find((p) => p.requirement === id));
    }
  });

  it("CT8: with the rule off the result is checkMatch's, with no rule marks", () => {
    const off = checkMatchWithRule(ANSWER, REQS, CV, { cantTell: false });
    expect(off.map((r) => r.status)).toEqual(checkMatch(ANSWER, REQS.map((r) => r.id), CV).map((r) => r.status));
    expect(off.every((r) => r.rule === null)).toBe(true);
  });

  it("CT9: the effect on the verdict: three must tools answered can't-tell are 'Not enough to judge' before and 'Long shot' after (three judged, none met)", () => {
    const three: MatchAnswer = { results: ["R1", "R2", "R3"].map((id) => answered(id, "cant_tell")) };
    const reqs = [
      { id: "R1", type: "tool" as const },
      { id: "R2", type: "tool" as const },
      { id: "R3", type: "tool" as const },
    ];
    const level = (rule: boolean) => verdict(checkMatchWithRule(three, reqs, CV, { cantTell: rule }).map((r, i) => ({ group: "must" as const, type: reqs[i].type, status: r.status }))).level;
    expect(level(false)).toBe("Not enough to judge");
    expect(level(true)).toBe("Long shot");
  });
});

describe("CR-47 reading the id when the model echoes the whole line", () => {
  it("CT10: the id is read from the start of the field: 'R3: [must, tool] words' is R3; a bare id, or anything else, is left alone", () => {
    expect(readRequirementId("R3")).toBe("R3");
    expect(readRequirementId("R3: [must, tool] strong Excel")).toBe("R3");
    expect(readRequirementId("  R12: [task, experience] x")).toBe("R12");
    expect(readRequirementId("R12 [must] x")).toBe("R12");
    expect(readRequirementId("R3.")).toBe("R3");
    expect(readRequirementId("R3x")).toBe("R3x");
    expect(readRequirementId("Requirement 3")).toBe("Requirement 3");
    expect(readRequirementId("see R3")).toBe("see R3");
  });

  it("CT11: with the id read, an echoed result is found; without it the check finds none and fills in can't tell", () => {
    const echoed: MatchAnswer = { results: [answered("R1: [must, tool] strong Excel", "met", ["L2"], "TypeScript"), answered("R2: [must, tool] SAP", "missing")] };
    const reqs = [
      { id: "R1", type: "tool" as const },
      { id: "R2", type: "tool" as const },
    ];
    const read = checkMatchWithRule(echoed, reqs, CV, { readIds: true });
    expect(read.map((r) => [r.requirement, r.asked, r.status])).toEqual([
      ["R1", "met", "met"],
      ["R2", "missing", "missing"],
    ]);
    const notRead = checkMatchWithRule(echoed, reqs, CV, { readIds: false });
    expect(notRead.map((r) => [r.requirement, r.asked, r.status])).toEqual([
      ["R1", "none", "cant_tell"],
      ["R2", "none", "cant_tell"],
    ]);
  });

  it("CT12: when two results give the same id the first one is used, as in checkMatch", () => {
    const twice: MatchAnswer = { results: [answered("R1: [must, tool] x", "missing"), answered("R1", "met", ["L2"], "TypeScript")] };
    expect(checkMatchWithRule(twice, [{ id: "R1", type: "tool" }], CV, { readIds: true })[0].status).toBe("missing");
  });
});
