import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, PAIRS, pairLines, tokensOf } from "@/scripts/contrast";

// ST-1: every text colour on its background reaches 4.5 to 1, every control edge and the focus ring 3 to 1. The colours are read from the one
// place that holds them (:root in app/globals.css). Written before that file was changed.
//
// KNOWN VALUES (WCAG 2): black on white 21; a colour on itself 1; #767676 on white 4.54 (the well-known lightest grey that passes).

const css = readFileSync("app/globals.css", "utf8");

describe("ST-1: the contrast of the colours", () => {
  it("CO1: the formula, on known values", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#0f766e", "#0f766e")).toBeCloseTo(1, 5);
    expect(contrast("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    expect(contrast("#ffffff", "#767676")).toBeCloseTo(4.54, 2);
  });

  it("CO2: the tokens are read from :root only", () => {
    expect(tokensOf(":root {\n  --a: #010203;\n  --b: 12px;\n}\n.x { --a: #ffffff; }")).toEqual({ a: "#010203" });
  });

  it("CO3: the accent is the deep teal, and the page background is not white", () => {
    const t = tokensOf(css);
    expect(t.accent).toBe("#0f766e");
    expect(t.card).toBe("#ffffff");
    expect(t.bg).not.toBe("#ffffff");
  });

  it("CO4: text pairs ask for 4.5, edge and ring pairs for 3; every pair reaches it", () => {
    expect(PAIRS.filter((p) => p.kind === "text").every((p) => p.min === 4.5)).toBe(true);
    expect(PAIRS.filter((p) => p.kind === "edge").every((p) => p.min === 3)).toBe(true);
    expect(PAIRS.filter((p) => p.kind === "text").length).toBeGreaterThanOrEqual(14);
    expect(PAIRS.filter((p) => p.kind === "edge").length).toBeGreaterThanOrEqual(8);
    const t = tokensOf(css);
    for (const p of PAIRS) {
      expect(t[p.fg], p.fg).toBeDefined();
      expect(t[p.bg], p.bg).toBeDefined();
      expect(contrast(t[p.fg], t[p.bg]), `${p.fg} on ${p.bg}`).toBeGreaterThanOrEqual(p.min);
    }
  });

  it("CO5: one line for each pair", () => {
    const lines = pairLines(tokensOf(css));
    expect(lines).toHaveLength(PAIRS.length);
    expect(lines[0]).toMatch(/^(text|edge) \S+ on \S+ \d+\.\d\d \(needs (4\.5|3)\) OK$/);
  });
});
