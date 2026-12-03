import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { numberLines } from "@/lib/cv/numberLines";
import { commaPieces, isListLike, splitIntoParts, uncitedListLines } from "@/lib/cv/parts";
import { removeContactDetails } from "@/lib/cv/redact";

// EC-7c item 2, after the owner's page test: thousands separators, grant-style lines, and lines whose skills the cap cut. Invented lines.
//
// HAND-WORKED, written before the code was changed:
//   a comma between two digits does not cut ("85,000" is one piece); a comma followed by a space does, also between numbers.
//   a list-like line has at most ONE piece with a digit in it.
//   GRANT: pieces "Lead", "boat museum restoration", "2031-2035", "total budget 3.5 million shells", "harbour fund", "rope store": 6 short
//          pieces, no full stop followed by a space ("3.5" has none), but 2 pieces with a digit: not a list.
//   ONE_VERSION: 6 pieces, one of them with a digit: a list.
//   THOUSANDS: 6 pieces, the last "1,000 knots" (one piece with a digit): a list. Cut at that comma it would have 7 pieces, 2 with a digit.

const GRANT = "Lead, boat museum restoration, 2031-2035, total budget 3.5 million shells, harbour fund, rope store";
const ONE_VERSION = "rope splicing, knot tying, Sailmaker 3, hull sanding, deck oiling, tide reading";
const THOUSANDS = "alpha knots, beta knots, gamma knots, delta knots, epsilon knots, 1,000 knots";

describe("EC-7c 2a and 2b", () => {
  it("CQ1: a comma between two digits does not cut", () => {
    expect(commaPieces("total 85,000 shells, one fund")).toEqual(["total 85,000 shells", "one fund"]);
    expect(commaPieces("1,200,000 shells")).toEqual(["1,200,000 shells"]);
    expect(commaPieces("level 5, 6 boats")).toEqual(["level 5", "6 boats"]);
    expect(commaPieces("in 2031,and later")).toEqual(["in 2031", "and later"]);
  });

  it("CQ2: more than one piece with a digit: not a list; exactly one: still a list", () => {
    expect(commaPieces(GRANT)).toHaveLength(6);
    expect(isListLike(GRANT)).toBe(false);
    expect(isListLike(ONE_VERSION)).toBe(true);
    expect(commaPieces(THOUSANDS)).toHaveLength(6);
    expect(isListLike(THOUSANDS)).toBe(true);
  });
});

describe("EC-7c 2c: where the cap cut a line's skills, only the cap message speaks", () => {
  const lines = ["sail mending, rope splicing, hull sanding, deck oiling, knot tying, tide reading", "kite framing, paper folding, glue mixing, string winding, tail weighting, wind testing"];

  it("CQ3: a line cited by a skill cut by the cap is not named; a line cited only by a skill removed for another reason still is", () => {
    expect(uncitedListLines(lines, [], undefined, [{ line: 2, why: "too-many" }])).toEqual([1]);
    expect(uncitedListLines(lines, [], undefined, [{ line: 2, why: "quote-not-in-line" }])).toEqual([1, 2]);
    expect(uncitedListLines(lines, [{ line: 1 }], undefined, [{ line: 2, why: "too-many" }])).toEqual([]);
  });
});

describe("EC-7c: the parts of the ten accuracy pairs (numbers only; the owner's expected numbers of 2026-12-03)", () => {
  const ranges = (id: string) =>
    splitIntoParts(numberLines(removeContactDetails(readFileSync(join(process.cwd(), "fixtures/every-cv", id, "cv.txt"), "utf8")))).map((p) => [p.firstLine, p.firstLine + p.lines.length - 1]);

  it("CQ4: pair-08 is 6 parts", () => {
    expect(ranges("pair-08")).toEqual([[1, 53], [54, 55], [56, 57], [58, 59], [60, 79], [80, 96]]);
  });

  it("CQ5: the other nine pairs are one part each", () => {
    for (const n of ["01", "02", "03", "04", "05", "06", "07", "09", "10"]) expect(ranges(`pair-${n}`), `pair-${n}`).toHaveLength(1);
  });
});
