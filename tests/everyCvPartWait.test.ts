import { describe, expect, it } from "vitest";
import { CV_FRAMING_CHARS, flaggedCalls, nextPartEstimate, PART_OUTPUT_TOKENS_PER_SKILL, partWaitMs, splitCvEstimates, type PairInput } from "@/lib/engine/evalEveryCvRun";

// EC-7c item 4 (the owner's rule): the baseline waits before a part for the LARGER of (a) the most tokens a part of this CV has used so far and
// (b) a conservative estimate for the next part: the instructions and framing and the part's characters at 4 a token, plus 170 output tokens (EC-7d; it was 40) for each
// expected skill (a list line: its pieces; any other line: 0.5). Never expected above 7,800. Then waitForTokens, from the LAST answer's limits, at
// least the minimum gap. Fake limits, invented lines.
//
// HAND-WORKED, written before the code. Instructions 1,496 characters, framing 1,000. Groq refills 8,000 a minute: 7.5 ms for each missing token,
// and waitForTokens adds 500 ms.
//   L20  = 20 pieces of 5 letters: 20 x 5 + 19 x 2 = 138 characters: ceil(2,634 / 4) = 659, + 20 x 170 = 3,400: 4,059.
//   L100 = 100 such pieces: 698 characters: ceil(3,194 / 4) = 799, + 17,000: cut to 7,800.
//   two plain lines of 100 characters: ceil(2,696 / 4) = 674, + 1 skill x 170: 844.

const letters = (i: number) => String.fromCharCode(97 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26));
const list = (n: number) => Array.from({ length: n }, (_, i) => `zvx${letters(i)}`).join(", ");
const answer = (used: number, remaining: number | null) => ({
  usage: { inputTokens: used - Math.floor(used / 2), outputTokens: Math.floor(used / 2) },
  ...(remaining === null ? {} : { limits: { "x-ratelimit-remaining-tokens": String(remaining), "x-ratelimit-limit-tokens": "8000" } }),
});
const wait = (answers: ReturnType<typeof answer>[], next: string[]) => partWaitMs({ answers, next, instructionsLength: 1496, minGapMs: 3000 });

describe("EC-7c 4: the estimate of the next part", () => {
  it("EW1: named constants", () => {
    expect([PART_OUTPUT_TOKENS_PER_SKILL, CV_FRAMING_CHARS]).toEqual([170, 1000]);
  });

  it("EW2: a list line, plain lines, and never above 7,800", () => {
    expect(list(20)).toHaveLength(138);
    expect(nextPartEstimate(1496, [list(20)])).toBe(4059);
    expect(nextPartEstimate(1496, [list(100)])).toBe(7800);
    expect(nextPartEstimate(1496, ["a".repeat(100), "a".repeat(100)])).toBe(844);
    expect(nextPartEstimate(1496, [list(200)])).toBe(7800);
  });
});

describe("EC-7c 4: the wait before a part", () => {
  it("PW1: the tokens used are more than the next part's estimate: they decide: 6,000 with 5,000 left: 1,000 missing: 8,000 ms", () => {
    expect(wait([answer(6000, 5000)], [list(20)])).toBe(8000);
  });

  it("PW2: a much bigger next part decides: 1,000 used so far, next 7,800, 1,799 left: 6,001 missing: 45,007.5 up to 45,008, + 500 = 45,508 ms (by the tokens used alone: only the 3,000 gap)", () => {
    expect(wait([answer(1000, 1799)], [list(100)])).toBe(45508);
  });

  it("PW3: the MOST used so far counts, not the last: 6,000 then 1,000, 3,000 left: 3,000 missing: 23,000 ms", () => {
    expect(wait([answer(6000, 5000), answer(1000, 3000)], [list(20)])).toBe(23000);
  });

  it("PW4: the LAST answer's limits count: 8,000 left, then 1,000: the next part's 4,059 is more than the 3,000 used: 3,059 missing: 22,942.5 up to 22,943, + 500 = 23,443 ms", () => {
    expect(wait([answer(3000, 8000), answer(3000, 1000)], [list(20)])).toBe(23443);
  });

  it("PW5: enough left: the minimum gap; no limits in the last answer: 30,000 ms", () => {
    expect(wait([answer(3000, 8000)], [list(20)])).toBe(3000);
    expect(wait([answer(3000, null)], [list(20)])).toBe(30000);
  });

  it("PW6: never expected above 7,800: 9,000 used, 800 left: 7,000 missing: 53,000 ms", () => {
    expect(wait([answer(9000, 800)], [list(20)])).toBe(53000);
  });
});

// The 7,000-token flag looks at the LARGEST SINGLE PART. HAND-WORKED:
//   80 plain lines of 10 characters are two parts (60 lines, 20 lines). Part 1: ceil(3,096 / 4) = 774 + max(3,000, 60 x 100) = 6,774. Part 2:
//   ceil(2,696 / 4) = 674 + max(3,000, 2,000) = 3,674. Together 10,448. Read whole it would have been estimated at the 7,800 cap: flagged before.
//   96 lines of 100 characters are two parts (60 lines of 6,000 characters, 36 of 3,600): 2,124 + 6,000 = 8,124, cut to 7,800; 1,524 + 3,600 =
//   5,124; together 12,924.
describe("EC-7c 4: the flag and the two numbers", () => {
  const lines = (n: number, chars: number) => Array.from({ length: n }, () => "a".repeat(chars));
  const pairs: PairInput[] = [
    { id: "pair-a", cvLines: lines(80, 10), adText: "x".repeat(1000) },
    { id: "pair-b", cvLines: lines(96, 100), adText: "x".repeat(1000) },
    { id: "pair-c", cvLines: lines(21, 66), adText: "x".repeat(1000) },
  ];

  it("FL1: only the CV whose largest single part is over 7,000 is flagged, with that part's estimate", () => {
    expect(flaggedCalls(pairs, 1496, 3347)).toEqual([{ pair: "pair-b", kind: "cv", estimate: 7800 }]);
  });

  it("FL2: for every CV read in parts, the largest part and all parts together", () => {
    expect(splitCvEstimates(pairs, 1496)).toEqual([
      { pair: "pair-a", parts: 2, largest: 6774, total: 10448 },
      { pair: "pair-b", parts: 2, largest: 7800, total: 12924 },
    ]);
  });
});
