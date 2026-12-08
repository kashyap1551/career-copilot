import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, darkBlocks, PAIRS, tokensOf } from "@/scripts/contrast";

// ST-8: the dark colours. Written BEFORE they exist. They are written twice in app/globals.css (the system's dark mode, and "Dark" chosen by hand),
// so the two blocks must be the same. HAND-WORKED:
//  D1  darkBlocks reads the two blocks and nothing else.
//  D2  both blocks are equal, and they name exactly the colour tokens the light :root names.
//  D3  every pair the page uses reaches its minimum in dark mode too (4.5 text, 3 edges and the focus ring).
//  D4  the dark page is dark, the dark card is a step lighter than the page, and the neutrals are the family's cool greys (CR-65: blue channel not below red; before: warm).
// COUNTS: this file has 4 tests.

const css = readFileSync("app/globals.css", "utf8");

describe("ST-8: the dark colours", () => {
  it("D1: the two dark blocks are read", () => {
    const sample = ':root { --a: #ffffff; }\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n    --a: #000001;\n  }\n}\n:root[data-theme="dark"] {\n  --a: #000002;\n}';
    expect(darkBlocks(sample)).toEqual({ system: { a: "#000001" }, chosen: { a: "#000002" } });
    expect(tokensOf(sample)).toEqual({ a: "#ffffff" });
  });
  it("D2: system dark and chosen dark are the same colours, one for every light colour", () => {
    const { system, chosen } = darkBlocks(css);
    expect(system).toEqual(chosen);
    expect(Object.keys(chosen).sort()).toEqual(Object.keys(tokensOf(css)).sort());
  });
  it("D3: every pair reaches its minimum in dark mode", () => {
    const t = darkBlocks(css).chosen;
    for (const p of PAIRS) expect(contrast(t[p.fg], t[p.bg]), `dark: ${p.fg} on ${p.bg}`).toBeGreaterThanOrEqual(p.min);
  });
  it("D4: dark and cool", () => {
    const t = darkBlocks(css).chosen;
    expect(contrast(t.bg, "#000000")).toBeLessThan(1.5);
    expect(contrast(t.card, "#000000")).toBeGreaterThan(contrast(t.bg, "#000000"));
    for (const name of ["bg", "card", "ink", "muted", "line-soft", "line-strong"]) {
      expect(parseInt(t[name].slice(5, 7), 16), name).toBeGreaterThanOrEqual(parseInt(t[name].slice(1, 3), 16));
    }
  });
});
