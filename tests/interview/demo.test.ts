import { describe, expect, it } from "vitest";
import { buildDemoInterview } from "@/lib/v2/interview/demo/build";
import { DEMO_MARKET_CV } from "@/lib/v2/market/demo/data";

// CR-90: the demo: the invented CV and three of the invented ads through the same code as a real answer. No AI.

describe("CR-90: the interview demo", () => {
  it("D1: three ads, 8 questions each, every outline line a line of the invented CV, nothing left out", async () => {
    const demo = await buildDemoInterview();
    expect(demo.ads.map((a) => a.ad.id)).toEqual(["demo-1", "demo-2", "demo-3"]);
    for (const { ad, prep } of demo.ads) {
      expect([prep.items.length, prep.dropped, prep.rejected]).toEqual([8, 0, 0]);
      const requirements = ad.rows.map((r) => r.id);
      for (const q of prep.items) {
        expect(requirements).toContain(q.requirement);
        expect(q.outline.length).toBeGreaterThan(0);
        for (const line of q.outline) expect(DEMO_MARKET_CV).toContain(line.text);
      }
    }
  });
  it("D2: the first ad has no gap among its must-haves, so its one gap (a nice-to-have) is asked about twice", async () => {
    const [first] = (await buildDemoInterview()).ads;
    expect(first.prep.items.map((q) => q.requirement)).toEqual(["R1", "R2", "R3", "R4", "R1", "R2", "R3", "R4"]);
    expect(first.prep.items.filter((q) => q.kind === "gap")).toHaveLength(2);
  });
});
