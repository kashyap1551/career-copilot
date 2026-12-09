import { describe, expect, it } from "vitest";
import { DEMO_V2_ADS } from "@/lib/v2/demo/data";
import { buildDemoChecks } from "@/lib/v2/demo/results";

// CR-75: the live check forgives a misspelling in a CV line, but the demo's own results are prepared by hand and never are. The first prepared result quotes "SQL queries" from the invented CV line
// "Wrote SQL queries to reconcile order data". With one letter changed ("SQL queires") it is NOT word for word, and the demo must still stop the build: no row of a prepared result may carry a typo.
describe("CR-75: the demo's gate stays word for word", () => {
  it("DT1: a prepared quote with a misspelling of the CV line stops the build, like any other quote that is not in the line", async () => {
    const [first, ...rest] = DEMO_V2_ADS;
    const typo = { ...first, requirements: first.requirements.map((r, i) => (i === 0 ? { ...r, cvQuote: "SQL queires" } : r)) };
    await expect(buildDemoChecks([typo, ...rest])).rejects.toThrow(/Insight Analyst/);
  });
  it("DT2: the ten prepared results as they are build clean, and none carries a typo", async () => {
    for (const report of await buildDemoChecks()) expect(report.rows.some((r) => r.typo !== undefined)).toBe(false);
  });
});
