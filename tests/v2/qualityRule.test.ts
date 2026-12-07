import { describe, expect, it } from "vitest";
import { checkMatchWithRule, NOT_FOUND_ON_CV } from "@/lib/v2/cantTellRule";
import { QUALITY_REASON } from "@/lib/v2/qualityRule";
import type { LogicalLine } from "@/lib/v2/logicalLines";
import type { MatchAnswer } from "@/lib/v2/schemas";
import { verdict, type Judged, type ReqType } from "@/lib/v2/verdict";

// CR-53 part C: a requirement typed "quality" gets "can't tell" from code, whatever the model says. The lines the model cited stay as HINTS, shown apart and never scored.
// The option is `qualities` of checkMatchWithRule; it is OFF unless given, so every earlier run scores as it did.
//
// THE CV (invented): L1 "Sam Example, junior developer", L2 "Led the student football club for two years", L3 "Built a small web shop in TypeScript and React".
// THE REQUIREMENTS and what the model said:
//  R1 quality  met      cites L2 with a quote that is in L2
//  R2 quality  missing  no lines
//  R3 quality  partly   cites L2 and L3, quote in L2
//  R4 quality  (no result at all)
//  R5 quality  cant_tell cites L2 and L9 (L9 does not exist)
//  R6 tool     met      cites L3 ("TypeScript")
//  R7 quality  met      cites L2 with a quote that is NOT in L2 (the check alone would refuse it: "unconfirmed")
//  R8 tool     cant_tell no line (the can't-tell rule makes it missing)
//  R9 quality  cant_tell cites L3 twice ("L3", "L3")
// EXPECTED WITH { qualities: true }, by hand:
//  R1 R2 R3 R4 R5 R7 R9: status cant_tell, lines [] (nothing is evidence), refused null, rule "quality", reason QUALITY_REASON.
//  hints: R1 [L2]; R2 []; R3 [L2, L3]; R4 []; R5 [L2] (L9 is not a line); R7 [L2] (even a refused citation shows where the model looked); R9 [L3] (no repeat).
//  R6: met, lines [L3], rule null, no hints. R8: missing, rule "not-found" (the other rules stand).
// WITHOUT the option: R1 met, R2 missing, R3 partly, R4 cant_tell (asked "none"), R5 cant_tell cited-kept, R7 unconfirmed (quote-not-in-line), R9 cant_tell cited-kept; no row has hints.

const line = (n: number, text: string): LogicalLine => ({ id: `L${n}`, text, from: [n] });
const CV = [line(1, "Sam Example, junior developer"), line(2, "Led the student football club for two years"), line(3, "Built a small web shop in TypeScript and React")];
const answered = (requirement: string, status: MatchAnswer["results"][number]["status"], lines: string[] = [], quote: string | null = null) => ({ requirement, status, lines, quote, reason: "x" });
const TYPES: Record<string, ReqType> = { R1: "quality", R2: "quality", R3: "quality", R4: "quality", R5: "quality", R6: "tool", R7: "quality", R8: "tool", R9: "quality" };
const REQS = Object.entries(TYPES).map(([id, type]) => ({ id, type }));
const ANSWER: MatchAnswer = {
  results: [
    answered("R1", "met", ["L2"], "student football club"),
    answered("R2", "missing"),
    answered("R3", "partly", ["L2", "L3"], "Led the student"),
    answered("R5", "cant_tell", ["L2", "L9"]),
    answered("R6", "met", ["L3"], "TypeScript"),
    answered("R7", "met", ["L2"], "ran the whole club"),
    answered("R8", "cant_tell"),
    answered("R9", "cant_tell", ["L3", "L3"]),
  ],
};
const QUALITY_ROWS = ["R1", "R2", "R3", "R4", "R5", "R7", "R9"];
const HINTS: Record<string, string[]> = { R1: ["L2"], R2: [], R3: ["L2", "L3"], R4: [], R5: ["L2"], R7: ["L2"], R9: ["L3"] };

describe("CR-53 C: qualities are decided by code", () => {
  const on = checkMatchWithRule(ANSWER, REQS, CV, { qualities: true });
  const off = checkMatchWithRule(ANSWER, REQS, CV);
  const of = (rows: typeof on, id: string) => rows.find((r) => r.requirement === id)!;

  it("Q1: every quality row is can't tell, with no evidence, whatever the model said (met, partly, missing, no result, a refused citation)", () => {
    for (const id of QUALITY_ROWS) expect(of(on, id), id).toMatchObject({ status: "cant_tell", lines: [], refused: null, rule: "quality", reason: QUALITY_REASON });
  });

  it("Q2: the lines the model cited are kept as hints: only lines that exist, once each, in the model's order", () => {
    for (const id of QUALITY_ROWS) expect((of(on, id) as { hints?: string[] }).hints, id).toEqual(HINTS[id]);
  });

  it("Q3: what the model said is still on the record (`asked`), so the report can count it", () => {
    expect(of(on, "R1").asked).toBe("met");
    expect(of(on, "R2").asked).toBe("missing");
    expect(of(on, "R3").asked).toBe("partly");
    expect(of(on, "R4").asked).toBe("none");
    expect(of(on, "R7").asked).toBe("met");
  });

  it("Q4: a row that is not a quality is untouched by the option, and has no hints", () => {
    expect(of(on, "R6")).toMatchObject({ status: "met", lines: ["L3"], rule: null });
    expect(of(on, "R8")).toMatchObject({ status: "missing", rule: "not-found", reason: NOT_FOUND_ON_CV });
    expect("hints" in of(on, "R6")).toBe(false);
    expect("hints" in of(on, "R8")).toBe(false);
  });

  it("Q5: without the option nothing changes: the model's own answer and the check stand, and no row has hints", () => {
    expect(of(off, "R1")).toMatchObject({ status: "met", rule: null, lines: ["L2"] });
    expect(of(off, "R2")).toMatchObject({ status: "missing", rule: null });
    expect(of(off, "R3")).toMatchObject({ status: "partly", rule: null });
    expect(of(off, "R4")).toMatchObject({ status: "cant_tell", asked: "none", rule: null });
    expect(of(off, "R5")).toMatchObject({ status: "cant_tell", rule: "cited-kept", lines: ["L2"] });
    expect(of(off, "R7")).toMatchObject({ status: "unconfirmed", refused: "quote-not-in-line", rule: null });
    expect(of(off, "R9")).toMatchObject({ status: "cant_tell", rule: "cited-kept", lines: ["L3"] });
    for (const r of off) expect("hints" in r, r.requirement).toBe(false);
    expect(checkMatchWithRule(ANSWER, REQS, CV, { qualities: false })).toEqual(off);
  });

  it("Q6: the option works with the id read: a result whose field holds the whole line still gives the hints", () => {
    const answer: MatchAnswer = { results: [answered("R1: [must, quality] a team player", "met", ["L2"], "student football club")] };
    const out = checkMatchWithRule(answer, [{ id: "R1", type: "quality" }], CV, { qualities: true });
    expect(out[0]).toMatchObject({ status: "cant_tell", rule: "quality" });
    expect((out[0] as { hints?: string[] }).hints).toEqual(["L2"]);
  });

  it("Q7: the quality rule does not touch a language or logistics row, and a quality is not turned into 'missing' by the can't-tell rule", () => {
    const answer: MatchAnswer = { results: [answered("R1", "cant_tell"), answered("R2", "cant_tell"), answered("R3", "cant_tell")] };
    const reqs = [{ id: "R1", type: "quality" as const }, { id: "R2", type: "language" as const }, { id: "R3", type: "logistics" as const }];
    const out = checkMatchWithRule(answer, reqs, CV, { qualities: true });
    expect(out[0]).toMatchObject({ status: "cant_tell", rule: "quality" });
    expect(out[1]).toMatchObject({ status: "missing", rule: "not-found" });
    expect(out[2]).toMatchObject({ status: "cant_tell", rule: null });
  });

  it("Q8: qualities never count in the verdict, so the rule moves no verdict (a quality met, partly or missing counts for nothing, as before)", () => {
    // the same eight requirements as a judged list: three musts of tools (met, met, missing) and the qualities as the model said them, and as the code sets them
    const asModel: Judged[] = [
      { group: "must", type: "tool", status: "met" },
      { group: "must", type: "tool", status: "met" },
      { group: "must", type: "tool", status: "missing" },
      { group: "must", type: "quality", status: "met" },
      { group: "must", type: "quality", status: "missing" },
      { group: "nice", type: "quality", status: "partly" },
    ];
    const byCode = asModel.map((j) => (j.type === "quality" ? { ...j, status: "cant_tell" as const } : j));
    expect(verdict(byCode)).toEqual(verdict(asModel));
    expect(verdict(byCode).qualities).toBe(3);
    expect(verdict(byCode).mustTotal).toBe(3); // a must quality is not a must
  });
});
