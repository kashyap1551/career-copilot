import { describe, expect, it } from "vitest";
import { runStandInCase, STAND_IN_CASES } from "@/scripts/v2/standInRun";

// CR-61b B.3: the stand-in (made-up texts, no network) runs the app's REAL check with answers of the sizes SET-2's numbers give, and an answer longer than its room is cut off, as the service would.
// Written before the script. HAND-WORKED answer sizes, rounded up:
//   cv = 2,258 x CV / 3,554          8,000: 5,083      3,554: 2,258
//   cvfacts = 202 x CV / 860         8,000: 1,880      3,554: 835
//   ad = 4,057 x AD / 6,664          8,000: 4,871      6,000: 3,653      4,000: 2,436
//   match = 2,988 x AD / 6,664      8,000: 3,588      6,000: 2,691      4,000: 1,794
// Each case must finish with the four calls and no repair, under the cap of 40,000.

const HAND = [
  { cv: 8000, ad: 8000, out: [5083, 1880, 4871, 3588] },
  { cv: 8000, ad: 6000, out: [5083, 1880, 3653, 2691] },
  { cv: 8000, ad: 4000, out: [5083, 1880, 2436, 1794] },
  { cv: 3554, ad: 8000, out: [2258, 835, 4871, 3588] },
];

describe("CR-61b B: the stand-in", () => {
  it("SI1: the four cases of the round", () => {
    expect(STAND_IN_CASES).toEqual(HAND.map(({ cv, ad }) => ({ cvChars: cv, adChars: ad })));
  });
  for (const hand of HAND) {
    it(`SI2: CV ${hand.cv}, ad ${hand.ad}: finishes with no repair`, async () => {
      const done = await runStandInCase({ cvChars: hand.cv, adChars: hand.ad });
      expect([done.cvChars, done.adChars]).toEqual([hand.cv, hand.ad]);
      expect(done.finished).toBe(true);
      expect(done.steps.map((s) => s.step)).toEqual(["cv", "cvfacts", "ad", "match"]);
      expect(done.steps.map((s) => s.tokensOut)).toEqual(hand.out);
      expect(done.steps.some((s) => s.repaired)).toBe(false);
      expect(done.steps[3].after).toBeLessThanOrEqual(40_000);
    });
  }
  it("SI3: it can say no: an ad of 20,000 characters writes more than the ad step's room, is cut off, and the check does not finish without a repair", async () => {
    const done = await runStandInCase({ cvChars: 8000, adChars: 20_000 });
    expect(done.finished && !done.steps.some((s) => s.repaired)).toBe(false);
  });
});
