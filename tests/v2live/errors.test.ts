import { describe, expect, it } from "vitest";
import { CREDITS_USED_UP } from "@/lib/v2/live/config";
import { liveFailure } from "@/lib/v2/live/errors";

// CR-54 part C: what a failed call of the AI service says to the person. By hand: 402 and 403 are the credits stop (the owner's words, status 503); 429 is busy; no status is the wrong shape;
// any other number is "had a problem" with that number.
describe("CR-54 C: the clean stops", () => {
  it("LE1: 402 and 403 say the credits are used up", () => {
    for (const status of [402, 403]) expect(liveFailure({ status })).toEqual({ status: 503, message: CREDITS_USED_UP, credits: true });
  });
  it("LE2: 429 is busy, with the sentence v1 uses", () => {
    expect(liveFailure({ status: 429 })).toEqual({ status: 429, message: "The AI service is busy right now. Please try again in a minute.", credits: false });
  });
  it("LE3: no status is the answer not in the expected shape; another status is named", () => {
    expect(liveFailure({ status: undefined })).toEqual({ status: 502, message: "The AI answered, but not in the expected shape. Please try again.", credits: false });
    expect(liveFailure({ status: 500 })).toEqual({ status: 502, message: "The AI service had a problem (status 500). Please try again.", credits: false });
    expect(liveFailure(new Error("boom"))).toEqual({ status: 502, message: "The AI answered, but not in the expected shape. Please try again.", credits: false });
  });
});
