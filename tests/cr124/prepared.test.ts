import { describe, expect, it } from "vitest";
import { DEMO_CV_LINES } from "@/lib/demo/data";
import { afterFor, checkPrepared, DEMO_AFTER_TITLES, type PreparedAfter } from "@/lib/v2/demo/after";
import preparedFile from "@/lib/v2/demo/preparedAfter.json";
import { buildDemoChecks } from "@/lib/v2/demo/results";

// CR-124 (docs/rounds/CR-124.md): the owner's run of 17 Dec 2026 is in the file now. Counts come from the reviewer's rating sheet (4 pieces of advice and 15 questions, by hand): D4 (BI Engineer) 2 advice and 8
// questions; D8 (Management Reporting Lead) 2 advice and 7 questions, Q3 dropped by the question check (the run asked 8, kept 7).
const prepared = preparedFile as PreparedAfter;
const by = (title: string) => prepared.ads.find((a) => a.title === title)!;

describe("CR-124 the prepared advice and interview prep of the demo", () => {
  it("P1: the file holds exactly the two ads, with the counts of the rated sheet: 4 pieces of advice and 15 questions, 19 pieces in all", () => {
    expect(prepared.ads.map((a) => a.title).sort()).toEqual([...DEMO_AFTER_TITLES].sort());
    expect(by("BI Engineer").plan.items).toHaveLength(2);
    expect(by("BI Engineer").prep.items.map((q) => q.id)).toEqual(["Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "Q8"]);
    expect(by("Management Reporting Lead").plan.items).toHaveLength(2);
    expect(by("Management Reporting Lead").prep.items.map((q) => q.id)).toEqual(["Q1", "Q2", "Q4", "Q5", "Q6", "Q7", "Q8"]);
    const pieces = prepared.ads.reduce((n, a) => n + a.plan.items.length + a.prep.items.length, 0);
    expect(pieces).toBe(19);
  });
  it("P2: D8 shows no Q3 because the run's question check dropped it: 8 asked, 1 dropped, 0 outline lines rejected", () => {
    const prep = by("Management Reporting Lead").prep;
    expect([prep.asked, prep.dropped, prep.rejected]).toEqual([8, 1, 0]);
    expect(by("BI Engineer").prep.dropped).toBe(0);
  });
  it("P3: the file passes the page's own checks against the demo's checks and CV, and exactly those two of the ten ads have it", async () => {
    const checks = await buildDemoChecks();
    expect(checkPrepared(prepared, checks, DEMO_CV_LINES)).toEqual([]);
    const shown = afterFor(checks, prepared);
    expect(shown).toHaveLength(10);
    expect(shown.filter((s) => s !== null).map((s) => s!.title).sort()).toEqual([...DEMO_AFTER_TITLES].sort());
  });
});
