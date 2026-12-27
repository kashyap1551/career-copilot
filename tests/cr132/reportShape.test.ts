// CR-132, part 3 of the night (F58): an answer of the server that is only half a report took the whole page down ("This page couldn't load") and the pasted CV and ad with it.
import { describe, expect, it } from "vitest";
import { isReport } from "@/lib/v2/live/reportShape";

const verdict = { level: "Good", judged: 3, mustTotal: 3, mustJudged: 3, mustMet: 2, mustPartly: 0, points: 4, blocker: false, qualities: 0 };

describe("CR-132: the answer is a whole report or nothing", () => {
  it("RP1: a whole report passes", () => {
    expect(isReport({ title: null, company: null, verdict, rows: [], dropped: 0 })).toBe(true);
  });
  it("RP2: anything less does not", () => {
    for (const bad of [undefined, null, "report", 7, {}, { rows: [] }, { verdict }, { verdict, rows: "none" }, { verdict: {}, rows: [] }, { verdict: { level: "Good" }, rows: [] }, { verdict, rows: [null] }, { verdict, rows: [{}] }])
      expect(isReport(bad), JSON.stringify(bad)).toBe(false);
  });
});
