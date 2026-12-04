import { describe, expect, it } from "vitest";
import { skills } from "@/fixtures/skills";
import { formatNumbered } from "@/lib/cv/numberLines";
import {
  commaPieces, firstLineOf, isListLike, lineEstimate, MAX_ITEMS_PER_PART, MAX_PART_CHARS, PART_GAP_MS, splitIntoParts, uncitedListLines,
} from "@/lib/cv/parts";
import { fromCv } from "@/lib/engine/fromCv";

// EC-7 part B1 and B3: how a CV's numbered lines are cut into parts of whole lines, which lines look like lists of skills, and which of those gave
// no skill. Pure code, invented lines made up here.
//
// HAND-WORKED EXPECTATIONS, from the owner's rules, written BEFORE lib/cv/parts.ts existed:
//   a comma piece: the text between commas that are outside a pair of brackets, trimmed, not empty. A bracket with no partner protects nothing.
//   list-like: 6 or more pieces, their average length at most 35 characters, and no full stop followed by a space.
//   estimate: a list-like line counts its pieces, any other line 0.5.
//   a part closes before the next line would push its estimate over 30 or its characters over 6,000.
//   heading-like: no comma, at most 60 characters, followed by a longer line. A part never ends directly after one: it moves on (at most 3 in a row).
//   a single line over a limit is its own part (with its heading, if it has one).

// Two letters for a number: 0 "aa", 1 "ab", ... 26 "ba". (Numbers in more than one piece would make a line no list: EC-7c.)
const letters = (i: number) => String.fromCharCode(97 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26));
// "kaa, kab, ..." — n invented pieces; the tag keeps lines apart.
const list = (n: number, tag = "k") => Array.from({ length: n }, (_, i) => `${tag}${letters(i)}`).join(", ");
// A line with no comma that is too long to be a heading (over 60 characters).
const PROSE = "Looked after the invented paper boats in the harbour museum every single week";
const shape = (lines: string[]) => splitIntoParts(lines).map((p) => [p.firstLine, p.lines.length]);

describe("EC-7 B1: pieces, list-like lines and estimates", () => {
  it("CP0: the first values", () => {
    expect([MAX_ITEMS_PER_PART, MAX_PART_CHARS, PART_GAP_MS]).toEqual([30, 6000, 25000]);
  });

  it("CP1: commas inside a pair of brackets do not cut; empty pieces are dropped; a bracket with no partner protects nothing", () => {
    expect(commaPieces("alpha (one, two), beta [x, y], gamma")).toEqual(["alpha (one, two)", "beta [x, y]", "gamma"]);
    expect(commaPieces("one,, two,")).toEqual(["one", "two"]);
    expect(commaPieces("a) one, b) two")).toEqual(["a) one", "b) two"]);
    expect(commaPieces("a (x, b, c")).toEqual(["a (x", "b", "c"]);
    expect(commaPieces("no comma here")).toEqual(["no comma here"]);
  });

  it("CP2: list-like needs 6 pieces", () => {
    expect(isListLike(list(5))).toBe(false);
    expect(isListLike(list(6))).toBe(true);
    expect(isListLike(`${list(4)}, big (one, two, three, four)`)).toBe(false); // 5 pieces outside brackets
  });

  it("CP3: the average piece is at most 35 characters", () => {
    const piece = "y".repeat(35);
    expect(isListLike(Array(6).fill(piece).join(", "))).toBe(true);
    expect(isListLike([...Array(5).fill(piece), "y".repeat(36)].join(", "))).toBe(false);
  });

  it("CP4: a full stop followed by a space makes it prose; a full stop at the very end does not", () => {
    expect(isListLike("a, b, c, d, e, f. g")).toBe(false);
    expect(isListLike("a, b, c, d, e, f.")).toBe(true);
  });

  it("CP5: the estimate", () => {
    expect(lineEstimate(list(10))).toBe(10);
    expect(lineEstimate(list(5))).toBe(0.5);
    expect(lineEstimate(PROSE)).toBe(0.5);
  });
});

describe("EC-7 B1: the parts", () => {
  it("CP6: 59 and 60 plain lines stay one part (29.5 and 30); the 61st opens a second", () => {
    expect(shape(Array(59).fill(PROSE))).toEqual([[1, 59]]);
    expect(shape(Array(60).fill(PROSE))).toEqual([[1, 60]]);
    expect(shape(Array(61).fill(PROSE))).toEqual([[1, 60], [61, 1]]);
  });

  it("CP7: list lines of 28, 12 and 23 make three parts; four lines of 10 make 30 and 10", () => {
    expect(shape([list(28, "a"), list(12, "b"), list(23, "c")])).toEqual([[1, 1], [2, 1], [3, 1]]);
    expect(shape([list(10, "a"), list(10, "b"), list(10, "c"), list(10, "d")])).toEqual([[1, 3], [4, 1]]);
  });

  it("CP8: six lines of 1,000 characters fit; the seventh opens a second part", () => {
    expect(shape(Array(6).fill("x".repeat(1000)))).toEqual([[1, 6]]);
    expect(shape(Array(7).fill("x".repeat(1000)))).toEqual([[1, 6], [7, 1]]);
  });

  it("CP9: a single line over the limit is its own part", () => {
    expect(shape([PROSE, list(45), PROSE])).toEqual([[1, 1], [2, 1], [3, 1]]);
    expect(shape([list(45)])).toEqual([[1, 1]]);
  });

  it("CP10: a part does not end after a heading: it moves on, also before an oversized line", () => {
    expect(shape([list(20, "a"), "Harbour chores", list(15, "b")])).toEqual([[1, 1], [2, 2]]);
    expect(shape([list(20, "a"), "Harbour chores", list(45, "b")])).toEqual([[1, 1], [2, 2]]);
  });

  it("CP11: two headings in a row both move", () => {
    expect(shape([list(20, "a"), "Kites", "Kites and paper boats", list(15, "b")])).toEqual([[1, 1], [2, 3]]);
  });

  it("CP12: a heading with nothing before it stays with its line, even over the limit", () => {
    expect(shape(["Kites", list(45)])).toEqual([[1, 2]]);
  });

  it("CP13: not headings: a line followed by a shorter line, a line with a comma, a line over 60 characters", () => {
    expect(shape([list(29, "a"), "A short ending line here", "a, b, c, d, e, f"])).toEqual([[1, 2], [3, 1]]);
    expect(shape([list(29, "a"), "Boats, sails", list(15, "b")])).toEqual([[1, 2], [3, 1]]);
    expect(shape([list(29, "a"), PROSE, list(25, "b")])).toEqual([[1, 2], [3, 1]]);
  });

  it("CP14: a long run of growing short lines cannot hold a part open: at most 3 move on", () => {
    // 40 lines with no comma, each longer than the one before (1 to 40 characters), then a list of 15 pieces (longer still): all 40 are
    // heading-like. 40 x 0.5 + 15 is over 30, so the part closes: 37 lines, then the last 3 with the list line.
    const run = Array.from({ length: 40 }, (_, i) => "z".repeat(i + 1));
    expect(shape([...run, list(15)])).toEqual([[1, 37], [38, 4]]);
  });

  it("CP15: every line is in exactly one part, in order, with the page's own numbers", () => {
    const lines = [PROSE, list(28, "a"), "Sails", list(12, "b"), PROSE, list(23, "c"), PROSE];
    const parts = splitIntoParts(lines);
    expect(parts.flatMap((p) => p.lines)).toEqual(lines);
    let next = 1;
    for (const p of parts) {
      expect(p.firstLine).toBe(next);
      next += p.lines.length;
    }
  });

  it("CP16: no lines, no parts", () => {
    expect(splitIntoParts([])).toEqual([]);
  });
});

describe("EC-7: the page's own line numbers", () => {
  it("CP17: formatNumbered starts at 1 unless told otherwise", () => {
    expect(formatNumbered(["a", "b"])).toBe("1: a\n2: b");
    expect(formatNumbered(["a", "b"], 41)).toBe("41: a\n42: b");
  });

  it("CP18: fromCv with a first line of 41: lines 41 and 42 exist, 2 and 43 do not; the label comes from the right line", () => {
    const lines = ["Wrote SQL queries", "Used Excel daily"];
    const r = fromCv(
      { skills: [
        { name: "Excel", line: 42, quote: "Used Excel daily" },
        { name: "SQL", line: 41, quote: "Wrote SQL queries" },
        { name: "Welding", line: 2, quote: "Used Excel daily" },
        { name: "Soldering", line: 43, quote: "Used Excel daily" },
      ] },
      lines, skills, 41,
    );
    expect(r.skills.map((s) => [s.name, s.line, s.label])).toEqual([["Excel", 42, "named"], ["SQL", 41, "named"]]);
    expect(r.removed.map((x) => [x.line, x.why])).toEqual([[2, "line-out-of-range"], [43, "line-out-of-range"]]);
  });

  it("CP19: the first line a request may name: absent is 1; a whole number from 1 whose last line is at most 400", () => {
    expect(firstLineOf({ lines: ["a"] }, 1)).toBe(1);
    expect(firstLineOf({ firstLine: 1 }, 2)).toBe(1);
    expect(firstLineOf({ firstLine: 399 }, 2)).toBe(399);
    for (const bad of [0, -1, 1.5, "3", null, 400]) expect(firstLineOf({ firstLine: bad }, 2)).toBeNull();
  });
});

describe("EC-7 B3: list lines from which no skill was taken", () => {
  const LIST_A = "sail mending, rope splicing, hull sanding, deck oiling, knot tying, tide reading";
  const LIST_B = "kite framing, paper folding, glue mixing, string winding, tail weighting, wind testing";
  const PUBLICATION = "Doe J., Roe A., Poe B., Loe C., Moe D., Noe E. (2020). A study of invented paper boats. Journal of Pretend Results, 4(2), 11-19.";
  const PUBLICATION_2 = "Roe A., Doe J. (2021). Seven invented knots, their uses, their limits, and their names. Pretend Letters, 2, 5-9.";
  const lines = ["Boat shed helper", LIST_A, PUBLICATION, LIST_B, PUBLICATION_2];

  it("CP20: publication-style lines are not list-like", () => {
    expect(isListLike(PUBLICATION)).toBe(false);
    expect(isListLike(PUBLICATION_2)).toBe(false);
    expect(isListLike(LIST_A)).toBe(true);
  });

  it("CP21: only list lines that no skill cites are named; publication lines never", () => {
    expect(uncitedListLines(lines, [])).toEqual([2, 4]);
    expect(uncitedListLines(lines, [{ line: 2 }])).toEqual([4]);
    expect(uncitedListLines(lines, [{ line: 2 }, { line: 4 }])).toEqual([]);
  });

  it("CP22: lines that were not read are not named here (they have their own message)", () => {
    expect(uncitedListLines(lines, [], 4)).toEqual([2]);
    expect(uncitedListLines(lines, [], 1)).toEqual([]);
  });
});
