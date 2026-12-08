import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, darkBlocks, tokensOf } from "@/scripts/contrast";

// CR-65 B1: the Product Family tokens in app/globals.css, light and dark, with Career Co-pilot's accent. Written BEFORE the stylesheet changed.
// HAND-COPIED from docs/design/product-family-tokens.css (the accent rows are its "career" rows):

const LIGHT = {
  canvas: "#f3f4f6", surface: "#ffffff", "surface-raised": "#ffffff", "surface-sunken": "#f8f9fa", "surface-hover": "#f1f2f4", "surface-selected": "#eaecf0",
  "border-subtle": "#ebedf0", border: "#dfe2e7", "border-control": "#848b98", ink: "#111318", "ink-secondary": "#4b5160", "ink-tertiary": "#646b78",
  accent: "#0f766e", "accent-soft": "#e5f4f1", "on-accent": "#ffffff",
  success: "#13743a", "success-soft": "#e8f6ec", warning: "#b45309", "warning-soft": "#fdf3e2", danger: "#b91c1c", "danger-soft": "#fdecec",
};
const DARK = {
  canvas: "#0a0b0d", surface: "#111216", "surface-raised": "#17181d", "surface-sunken": "#0d0e11", "surface-hover": "#1d1f24", "surface-selected": "#25272e",
  "border-subtle": "#202228", border: "#2b2e35", "border-control": "#6b7280", ink: "#eceef2", "ink-secondary": "#adb2bf", "ink-tertiary": "#8d93a1",
  accent: "#5ccbbd", "accent-soft": "#0f2a26", "on-accent": "#04201c",
  success: "#4ade80", "success-soft": "#0f2a19", warning: "#fbbf24", "warning-soft": "#2b1f06", danger: "#f87171", "danger-soft": "#2e1214",
};

// the pairs the new look uses: text 4.5 to 1; a control's edge, a focus ring and an icon 3 to 1 (WCAG AA)
const TEXT: [string, string][] = [
  ...["ink", "ink-secondary", "ink-tertiary"].flatMap((fg): [string, string][] => ["canvas", "surface-raised", "surface-sunken"].map((bg) => [fg, bg])),
  ["ink", "accent-soft"], ["ink-secondary", "accent-soft"],
  ["accent", "canvas"], ["accent", "surface-raised"], ["accent", "accent-soft"], ["on-accent", "accent"],
  ["success", "success-soft"], ["warning", "warning-soft"], ["danger", "danger-soft"], ["danger", "canvas"],
];
const EDGE: [string, string][] = [
  ["border-control", "canvas"], ["border-control", "surface-raised"], // a field, dropdown or toggle, on the grey canvas or on a card
  ["accent", "canvas"], ["accent", "surface-raised"],
];

const css = readFileSync("app/globals.css", "utf8");
const MODES = [["light", tokensOf(css), LIGHT], ["dark", darkBlocks(css).chosen, DARK], ["dark by the system", darkBlocks(css).system, DARK]] as const;

describe("CR-65 B1: the family's tokens", () => {
  it("FT1: every token has the approved value, light and dark", () => {
    for (const [mode, found, wanted] of MODES) expect(Object.fromEntries(Object.keys(wanted).map((k) => [k, found[k]])), mode).toEqual(wanted);
  });
  it("FT2: a control that stands on the grey canvas has a 3 to 1 edge in light: #848b98 is 3.11, the old #8a919e is 2.88", () => {
    expect(contrast("#848b98", "#f3f4f6")).toBeCloseTo(3.11, 2);
    expect(contrast("#8a919e", "#f3f4f6")).toBeCloseTo(2.88, 2);
    const t = tokensOf(css);
    expect(contrast(t["border-control"], t.canvas)).toBeGreaterThanOrEqual(3);
    expect(t["line-strong"]).toBe(t["border-control"]); // the edge the fields, dropdowns and the theme toggle are drawn with
  });
  it("FT3: the text and accent pairs reach WCAG AA, light and dark", () => {
    for (const [mode, found] of MODES) {
      for (const [fg, bg] of TEXT) expect(contrast(found[fg], found[bg]), `${mode}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      for (const [fg, bg] of EDGE) expect(contrast(found[fg], found[bg]), `${mode}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(3);
    }
  });
  it("FT4: the names the older pages use stand for the family's tokens", () => {
    for (const [mode, found] of MODES) {
      expect([found.bg, found.card, found.muted, found["line-soft"], found["accent-tint"]], mode).toEqual([found.canvas, found["surface-raised"], found["ink-secondary"], found["border-subtle"], found["accent-soft"]]);
    }
  });
});
