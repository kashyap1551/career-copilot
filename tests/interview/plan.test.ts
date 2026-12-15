import { describe, expect, it } from "vitest";
import { interviewDailyCap, interviewEnabled } from "@/lib/v2/interview/config";
import { askable, interviewPrompt, interviewSchema, interviewTargets, planSlots, type PrepTarget } from "@/lib/v2/interview/plan";
import type { MarketRow } from "@/lib/v2/market/types";
import { countShape, shapeProblems } from "@/scripts/v2/answerShapes";

// CR-90: which requirements the 8 questions are about is decided by code. Invented rows; every expected list is worked out by hand.

const row = (id: string, group: MarketRow["group"], status: MarketRow["status"], over: Partial<MarketRow> = {}): MarketRow => ({ id, group, type: "tool", quote: `quote ${id}`, summary: `summary ${id}`, status, condition: false, lines: [], skill: null, ...over });
const target = (id: string, status: PrepTarget["status"], group: PrepTarget["group"] = "must"): PrepTarget => ({ id, group, status, quote: `quote ${id}`, summary: `summary ${id}` });
const many = (letter: string, n: number, status: PrepTarget["status"]) => Array.from({ length: n }, (_, i) => target(`${letter}${i + 1}`, status));
const asked = (targets: PrepTarget[]) => planSlots(targets).map((s) => s.requirement);

describe("CR-90: the switches", () => {
  const on = { V2_ENABLED: "true", MARKET_ENABLED: "true", INTERVIEW_ENABLED: "true" };
  // CR-101 (changed with the owner's round: interview prep no longer needs the Market view): it needs its own switch and V2_ENABLED
  it("S1: interview prep needs its own switch and the one below it", () => {
    expect(interviewEnabled(on)).toBe(true);
    expect(interviewEnabled({ ...on, INTERVIEW_ENABLED: undefined })).toBe(false);
    expect(interviewEnabled({ ...on, MARKET_ENABLED: undefined })).toBe(true);
    expect(interviewEnabled({ ...on, V2_ENABLED: "false" })).toBe(false);
  });
  it("S2: the daily cap is 40 unless a whole number says otherwise", () => {
    expect(interviewDailyCap({})).toBe(40);
    expect(interviewDailyCap({ INTERVIEW_DAILY_CAP: "3" })).toBe(3);
    expect(interviewDailyCap({ INTERVIEW_DAILY_CAP: "many" })).toBe(40);
  });
});

describe("CR-90: what can be asked about", () => {
  it("A1: judged requirements only, no conditions and no places or hours; must-haves first, then nice-to-haves, then tasks", () => {
    const rows = [
      row("R1", "nice", "met"),
      row("R2", "must", "missing"),
      row("R3", "must", "cant_tell"),
      row("R4", "must", "met", { condition: true }),
      row("R5", "must", "met", { type: "logistics" }),
      row("R6", "task", "partly"),
      row("R7", "must", "unconfirmed"),
    ];
    expect(askable(rows).map((t) => t.id)).toEqual(["R2", "R1", "R6"]);
    expect(askable(rows)[0]).toEqual({ id: "R2", group: "must", status: "missing", quote: "quote R2", summary: "summary R2" });
  });
});

describe("CR-90: the 8 question slots", () => {
  it("P1: with plenty of both, the first 4 strengths and the first 4 gaps", () => {
    const slots = planSlots([...many("G", 6, "missing"), ...many("S", 6, "met")]);
    expect(slots.map((s) => s.id)).toEqual(["Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "Q8"]);
    expect(slots.map((s) => s.requirement)).toEqual(["S1", "S2", "S3", "S4", "G1", "G2", "G3", "G4"]);
    expect(slots.map((s) => s.kind)).toEqual([...Array(4).fill("strength"), ...Array(4).fill("gap")]);
  });
  it("P2: a short side is filled from the other", () => {
    expect(asked([...many("S", 9, "met"), target("G1", "partly")])).toEqual(["S1", "S2", "S3", "S4", "S5", "S6", "S7", "G1"]);
    expect(asked([...many("G", 9, "missing"), target("S1", "met")])).toEqual(["S1", "G1", "G2", "G3", "G4", "G5", "G6", "G7"]);
  });
  it("P3: fewer than 8 requirements are asked about a second time, in the same order", () => {
    expect(asked([target("A", "met"), target("B", "met"), target("C", "met"), target("D", "missing")])).toEqual(["A", "B", "C", "D", "A", "B", "C", "D"]);
    expect(asked([target("A", "partly")])).toEqual(Array(8).fill("A"));
  });
  it("P4: nothing judged, no questions", () => {
    expect(planSlots([])).toEqual([]);
  });
  it("P5: what the browser sends is only the chosen requirements, and they make the same slots on the server", () => {
    const rows = [...Array.from({ length: 6 }, (_, i) => row(`G${i + 1}`, "must", "missing")), ...Array.from({ length: 6 }, (_, i) => row(`S${i + 1}`, "nice", "met"))];
    const sent = interviewTargets(rows);
    expect(sent.map((t) => t.id)).toEqual(["S1", "S2", "S3", "S4", "G1", "G2", "G3", "G4"]);
    expect(planSlots(sent)).toEqual(planSlots(askable(rows)));
  });
});

describe("CR-90: what is sent", () => {
  it("M1: the role, the CV lines and the slots, each on its own line", () => {
    const slots = planSlots([{ id: "R1", group: "must", status: "missing", quote: "Reports in\nPower BI", summary: "Power BI" }]).slice(0, 2);
    expect(interviewPrompt("Reporting Analyst", slots, [{ id: "L1", text: "Wrote SQL\n queries" }])).toBe(
      'Role: Reporting Analyst\n\nCV lines:\nL1: Wrote SQL queries\n\nSlots:\nQ1 (gap: the CV does not show this): Power BI | The ad says: "Reports in Power BI"\nQ2 (gap: the CV does not show this): Power BI | The ad says: "Reports in Power BI"',
    );
    expect(interviewPrompt(null, planSlots([target("R1", "partly")]).slice(0, 1), [])).toBe('Role: not stated\n\nCV lines:\n\n\nSlots:\nQ1 (gap: the CV shows this only in part): summary R1 | The ad says: "quote R1"');
    expect(interviewPrompt(null, planSlots([target("R1", "met")]).slice(0, 1), [])).toContain("Q1 (strength: the CV shows this)");
  });
});

describe("CR-90: the answer's shape", () => {
  // by hand: items, slot, question, outline, line, quote, say = 7 fields; nothing nullable and nothing optional
  it("G1: stays within Claude's limits, as every shape the app sends must (tests/v2/answerShapes.test.ts)", () => {
    expect(countShape(interviewSchema)).toEqual({ eitherOr: 0, optional: 0, fields: 7 });
    expect(shapeProblems(countShape(interviewSchema))).toEqual([]);
  });
});
