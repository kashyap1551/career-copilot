import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast } from "@/scripts/contrast";

// CR-66 D: text on every glass surface, against the darkest AND the lightest ground that can sit behind it, light and dark; the canvas; and white on the fit card's gradient at its lightest point. Written
// BEFORE the stylesheet. The colours are read from app/globals.css; a see-through colour is laid over its ground by hand here (each channel: top x alpha + under x (1 - alpha)), as a browser paints it.
//  - the APP's glass (sidebar, top bars): content can scroll under it, so the grounds are pure black and pure white: nothing on a screen is darker or lighter.
//  - the WEBSITE band (top of "/"): the ground behind its words is the band's own near-black, at darkest, and its two glows and grid line on top of each other, at lightest. The ribbons are masked away from
//    the words and the navigation (CR66-D6 pins the mask).

const css = readFileSync("app/globals.css", "utf8");

type Colour = { rgb: [number, number, number]; a: number };
const parse = (v: string): Colour => {
  const hex = /^#([0-9a-f]{6})$/i.exec(v.trim());
  if (hex) return { rgb: [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)) as Colour["rgb"], a: 1 };
  const rgb = /^rgb\((\d+) (\d+) (\d+)(?: \/ ([0-9.]+))?\)$/.exec(v.trim());
  if (!rgb) throw new Error(`not a colour this test reads: "${v}"`);
  return { rgb: [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])], a: rgb[4] === undefined ? 1 : Number(rgb[4]) };
};
const toHex = (c: number[]) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;
const over = (top: string, under: string): string => {
  const t = parse(top);
  const u = parse(under);
  return toHex(t.rgb.map((x, i) => x * t.a + u.rgb[i] * (1 - t.a)));
};
const vars = (body: string): Record<string, string> => Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*((?:#[0-9a-fA-F]{6}|rgb\([^)]*\)))\s*;/g)].map((m) => [m[1], m[2]]));

const light = vars([...css.matchAll(/^:root \{([^}]*)\}/gm)].map((m) => m[1]).join("\n"));
const dark = { ...light, ...vars(/^:root\[data-theme="dark"\] \{([^}]*)\}/m.exec(css)![1]) };
const system = { ...light, ...vars(/:root:not\(\[data-theme="light"\]\) \{([^}]*)\}/.exec(css)![1]) };
const MODES = [["light", light], ["dark", dark], ["dark by the system", system]] as const;

const BLACK = "#000000";
const WHITE = "#ffffff";
const at = (fg: string, bg: string, min: number, what: string) => expect(contrast(over(fg, bg), bg), `${what}: ${over(fg, bg)} on ${bg}`).toBeGreaterThanOrEqual(min);

describe("CR-66 D: the app's glass", () => {
  it("CR66-D1: words 4.5 to 1, the focus ring and icons 3 to 1, over black and over white, in light and dark", () => {
    for (const [mode, t] of MODES) {
      for (const ground of [BLACK, WHITE]) {
        const glass = over(t.glass, ground);
        for (const ink of ["ink", "ink-secondary"]) at(t[ink], glass, 4.5, `${mode} ${ink} on glass over ${ground}`);
        at(t.accent, glass, 3, `${mode} accent on glass over ${ground}`);
      }
    }
  });
  it("CR66-D2: the sidebar and the top bars are drawn with that glass and blur what is behind", () => {
    for (const rule of [/\.side-wide \{[^}]*background: var\(--glass\)[^}]*backdrop-filter/, /\.app-top,\s*\.side-bar \{[^}]*background: var\(--glass\)[^}]*backdrop-filter/, /body:has\(\.v2-head\) \.topbar-inner \{[^}]*background: var\(--glass\)[^}]*backdrop-filter/]) {
      expect(css).toMatch(rule);
    }
  });
});

describe("CR-66 D: the canvas and the rows", () => {
  it("CR66-D3: text on the canvas, with and without its one glow, light and dark", () => {
    for (const [mode, t] of MODES) {
      for (const ground of [t["ground-from"], t["ground-to"]].flatMap((g) => [g, over(t["ground-glow"], g)])) {
        for (const ink of ["ink", "ink-secondary", "ink-tertiary", "accent", "danger"]) at(t[ink], ground, 4.5, `${mode} ${ink}`);
        at(t["border-control"], ground, 3, `${mode} a control's edge`);
      }
      for (const ink of ["ink", "ink-secondary"]) at(t[ink], t.surface, 4.5, `${mode} ${ink} on a requirement row`);
    }
  });
});

describe("CR-66 D: the website band", () => {
  const darkest = light["site-ground"];
  const lightest = over(light["site-grid"], over(light["site-glow-two"], over(light["site-glow"], darkest)));
  it("CR66-D4: the headline (both ends of its gradient), the line and the glass navigation, on the darkest and the lightest ground", () => {
    for (const ground of [darkest, lightest]) {
      for (const [what, g] of [["the band", ground], ["the glass", over(light["site-glass"], ground)]] as const) {
        for (const ink of ["site-ink", "site-muted", "site-title-end"]) at(light[ink], g, 4.5, `${ink} on ${what}`);
        at(WHITE, g, 4.5, `white on ${what}`);
        at(light["site-ink"], over(light["site-ghost"], g), 4.5, `the second button on ${what}`);
        at(light["site-accent"], g, 3, `the focus ring on ${what}`);
      }
    }
  });
  it("CR66-D5: the first button's words on both ends of its fill", () => {
    for (const fill of ["site-button-from", "site-button-to"]) at(light["site-button-ink"], light[fill], 4.5, fill);
  });
  it("CR66-D6: the ribbons are masked away from the words and the navigation", () => {
    expect(css).toMatch(/\.v2-ribbons \{[^}]*mask-image:/);
    expect(css).toMatch(/\.v2-light \{[^}]*mask-image:/);
  });
});

describe("CR-66 D: the fit card", () => {
  it("CR66-D7: white on the gradient at its lightest point: each stop, the corner glow on it and a dot of the pattern on that", () => {
    for (const [mode, t] of MODES) {
      for (const stop of ["fit-from", "fit-mid", "fit-to"]) {
        const lightest = over(t["fit-dot"], over(t["fit-glow"], t[stop]));
        at(WHITE, t[stop], 4.5, `${mode} ${stop}`);
        at(WHITE, lightest, 4.5, `${mode} ${stop} at its lightest`);
      }
    }
    expect(css).toMatch(/\.figure-fit \{[^}]*color: #fff/);
    expect(css).toMatch(/\.figure-fit \{[^}]*var\(--fit-glow\)[^}]*var\(--fit-from\)[^}]*var\(--fit-mid\)[^}]*var\(--fit-to\)/);
    expect(css).toMatch(/\.figure-fit::after \{[^}]*var\(--fit-dot\)/);
  });
});
