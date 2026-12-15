import { describe, expect, it } from "vitest";
import { cutLine, LINE_SHOWN } from "@/lib/v2/live/cutLine";

// CR-107 (3): a long CV line shows its first words, up to 120 characters, cut at a word. Worked BY HAND on invented lines made of known words.
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${String(i).padStart(2, "0")}`).join(" "); // "w00 w01 ..." : 3 characters and a space each, so n words are 4n-1 characters

describe("CR-107: cutting a long CV line", () => {
  it("L1: the limit is 120 characters", () => expect(LINE_SHOWN).toBe(120));
  it("L2: a line of 120 characters or fewer is not cut (30 words are 119 characters; 31 words are 123)", () => {
    expect(words(30)).toHaveLength(119);
    expect(cutLine(words(30))).toBeNull();
    expect(cutLine("x".repeat(120))).toBeNull();
  });
  it("L3: 31 words (123 characters) are cut at the last whole word that fits: 30 words (119 characters), then an ellipsis", () => {
    expect(cutLine(words(31))).toBe(`${words(30)}…`);
  });
  it("L4: one very long word with no space is cut at 120 characters", () => {
    expect(cutLine("y".repeat(200))).toBe(`${"y".repeat(120)}…`);
  });
  it("L5: the cut never leaves a comma or a semicolon at the end, and never more than 120 characters before the ellipsis", () => {
    const line = `${words(29)}, w29, and then some more words of the same line`;
    const out = cutLine(line)!;
    expect(out.endsWith("…")).toBe(true);
    expect(out.slice(0, -1).length).toBeLessThanOrEqual(120);
    expect(out).not.toMatch(/[,;:]…$/);
    expect(line.startsWith(out.slice(0, -1))).toBe(true);
  });
  it("L6: line breaks and runs of spaces count as one space, as the page shows them", () => {
    expect(cutLine(`${words(31)}`.replace(/ /g, "  "))).not.toBeNull();
    expect(cutLine("a\nb\nc")).toBeNull();
  });
});
