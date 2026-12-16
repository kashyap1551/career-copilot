import { describe, expect, it } from "vitest";
import { bothReport, headerReport, logisticsOnlyReport } from "../../e2e/cr106Material";
import { liveReport } from "../../e2e/v2liveMaterial";
import { blockerKinds } from "@/lib/v2/verdict";

// CR-106: the reports the browser tests use, worked BY HAND (so that the browser test checks the page, not the material):
//   header ad: R1 Excel (must tool) met, R2 enrolment (must education) missing, R3 team player (nice quality); 2 must-haves, 1 met; nothing left out (dropped 0).
//   both: the stand-in ad (R2 German C1 must language, CV has B1: missing by the language rule; R5 "20 hours a week" must logistics): the CV states 5 to 10 hours, which shares no hour with 20: missing (logistics rule 2).
//   logistics only: the ad without the language row: R1 Excel and SQL met (model), R3 team leading: no answer from the stand-in (can't tell), R4 quality; R5 (now R4 or so) the hours: missing. The language is not asked.
const kindsOf = (r: Awaited<ReturnType<typeof headerReport>>) => blockerKinds(r.rows.filter((x) => x.rule !== "condition").map((x) => ({ group: x.group, type: x.type, status: x.status })));

describe("CR-106: the browser tests' reports", () => {
  it("M1: the header ad: 1 of 2, no title row, nothing left out", async () => {
    const r = await headerReport();
    expect(r.rows.map((x) => [x.id, x.type, x.group, x.status])).toEqual([["R1", "tool", "must", "met"], ["R2", "education", "must", "missing"], ["R3", "quality", "nice", "cant_tell"]]);
    expect([r.verdict.mustTotal, r.verdict.mustMet, r.dropped]).toEqual([2, 1, 0]);
  });
  it("M2: a language only is missing (the standard stand-in report)", async () => {
    const r = await liveReport();
    expect(kindsOf(r)).toEqual({ language: true, logistics: false });
  });
  it("M3: both are missing", async () => {
    const r = await bothReport();
    expect(r.rows.find((x) => x.type === "logistics")?.status).toBe("missing");
    expect(r.rows.find((x) => x.type === "language")?.status).toBe("missing");
    expect(kindsOf(r)).toEqual({ language: true, logistics: true });
  });
  it("M4: only a logistics requirement is missing", async () => {
    const r = await logisticsOnlyReport();
    expect(r.rows.some((x) => x.type === "language")).toBe(false);
    expect(r.rows.find((x) => x.type === "logistics")?.status).toBe("missing");
    expect(kindsOf(r)).toEqual({ language: false, logistics: true });
  });
});
