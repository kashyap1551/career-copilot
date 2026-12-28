// CR-142, written before the repairs: what a fresh helper (an AI, pictures only) rated 3 or 4 on three invented people's walk to the plan. Expected values by hand.
//   1. A duty must not be glued to the role line above it because that one happens to be long. (Two long duties stay joined: CR-115's test expects it. See docs/rounds/CR-142.md.)
//   2. Where the result says to ask the employer first, the plan says it too.
//   3. A number of years, or a language level, is not something to "say clearer": the plan says so under it.
//   4. A missing language shows the CV's own line beside it.
import { describe, expect, it } from "vitest";
import { logicalLines } from "@/lib/v2/logicalLines";
import { cvPlan, planText, type PlanLine } from "@/lib/v2/plan/cvPlan";
import * as W from "@/lib/v2/plan/wording";
import { NEXT_STEP } from "@/lib/v2/live/nextStepWording";
import type { LiveRow } from "@/lib/v2/live/pipeline";
import type { Group, ReqType, Status } from "@/lib/v2/verdict";

const texts = (cv: string[]) => logicalLines(cv.join("\n")).lines.map((l) => l.text);

describe("CR-142: a pasted CV's own lines stay apart", () => {
  it("W1: a line that ends with a span of years is finished: the duty under it is its own line", () => {
    const cv = ["Experience", "1 year as a marketing assistant, Sample Media GmbH, 2024-2025", "Wrote two newsletters a month"];
    expect(texts(cv)).toEqual(cv);
  });
  it("W2: a line the page really wrapped between two capitalised words is still joined", () => {
    expect(texts(["Built a fit checker that reads a job advertisement together with Claude", "Code as the builder"])).toEqual(["Built a fit checker that reads a job advertisement together with Claude Code as the builder"]);
  });
});

const CV = ["Jane Sample", "Sorted the post for the whole building every morning", "Ordered goods for the kitchen", "Languages: English (A2), German (native)"];
const lines: PlanLine[] = CV.map((text, i) => ({ id: `L${i + 1}`, text }));
const row = (id: string, group: Group, type: ReqType, quote: string, status: Status, cited: number[] = [], extra: Partial<LiveRow> = {}): LiveRow => ({
  id, group, type, quote, summary: quote, status, reason: "", reasonBy: null, rule: null, lines: cited.map((n) => lines[n - 1]), hints: [], ...extra,
});

describe("CR-142: the plan does not invite a stretch", () => {
  const rows = [row("R1", "must", "experience", "2 years of experience in purchasing", "partly", [3]), row("R2", "must", "language", "English at B2", "missing"), row("R3", "nice", "tool", "Excel", "partly", [2])];
  const plan = cvPlan(rows, lines);
  it("W4: where the result's one step is to ask the employer first, the plan says it first, in the same words", () => {
    expect(plan.first).toBe(NEXT_STEP.ask("English at B2"));
    expect(planText(plan, null).split("\n").slice(0, 3)).toContain(plan.first);
    expect(cvPlan([row("R1", "must", "tool", "Excel", "partly", [2])], lines).first).toBeNull();
  });
  it("W5: years met only in part get the years advice, not only 'say it clearer'; a language level gets the level advice", () => {
    expect(plan.clearer.map((c) => [c.asks, c.advice])).toEqual([["2 years of experience in purchasing", "years"], ["Excel", null]]);
    expect(cvPlan([row("R1", "nice", "language", "English at C1", "partly", [4])], lines).clearer[0].advice).toBe("language");
    expect(planText(plan, null)).toContain(W.CLAIM_ADVICE.years);
  });
  it("W6: a missing language stands beside the CV's own line for it; one the CV never names stands alone", () => {
    expect(plan.dontClaim.map((d) => [d.asks, d.lines.map((l) => l.id)])).toEqual([["English at B2", ["L4"]]]);
    expect(cvPlan([row("R1", "must", "language", "Spanish at B1", "missing")], lines).dontClaim[0].lines).toEqual([]);
    expect(planText(plan, null)).toContain(`${W.PLAN_CV}: ${CV[3]}`);
  });
});

describe("CR-142, second walk: what the ad speaks of anywhere is not suggested away", () => {
  const cv: PlanLine[] = ["Kim Sample", "Made the weekly report on website visits", "Sang in the neighbourhood choir on Monday evenings"].map((text, i) => ({ id: `L${i + 1}`, text }));
  const ad = "Marketing Manager\nYou lead our campaigns from the idea to the report.\nWhat we ask\nGoogle Analytics.";
  it("W7: a line that shares a word with any line of the ad stays; a line the ad never touches is still suggested", () => {
    const rows = [row("R1", "must", "tool", "Google Analytics", "missing")];
    expect(cvPlan(rows, cv, ad).leaveOut.map((l) => l.id)).toEqual(["L3"]);
    expect(cvPlan(rows, cv).leaveOut.map((l) => l.id)).toEqual(["L2", "L3"]);
  });
});
