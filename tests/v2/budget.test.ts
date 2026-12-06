import { describe, expect, it } from "vitest";
import { Budget, estimateInput, MODEL_CAP, TOTAL_CAP } from "@/lib/v2/budget";

// CR-44 part D: at most 320,000 tokens in all and 170,000 for each model; the run stops BEFORE a call that would pass either.

describe("CR-44 budget", () => {
  it("BU1: the caps are the plan's", () => {
    expect([TOTAL_CAP, MODEL_CAP]).toEqual([320_000, 170_000]);
  });

  it("BU2: a call is allowed while model use plus the call's worst case is at most 170,000; one more token is not", () => {
    const b = new Budget();
    b.add("A", 160_000);
    expect(b.allows("A", 10_000)).toBe(true);
    expect(b.allows("A", 10_001)).toBe(false);
    expect(b.allows("B", 10_001)).toBe(true); // the other model has its own cap
  });

  it("BU3: the total cap holds even when each model is under its own", () => {
    const b = new Budget();
    b.add("A", 165_000);
    b.add("B", 150_000); // 315,000 in all
    expect(b.allows("B", 5_000)).toBe(true);
    expect(b.allows("B", 5_001)).toBe(false); // would make 320,001 in all
    expect(b.usedTotal()).toBe(315_000);
  });

  it("BU4: the estimate of the input is 3 characters a token and 300 more", () => {
    expect(estimateInput(0)).toBe(300);
    expect(estimateInput(3000)).toBe(1300);
    expect(estimateInput(3001)).toBe(1301);
  });
});
