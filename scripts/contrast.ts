import { readFileSync } from "node:fs";

// ST-1: the contrast of the colours of the look (WCAG 2). The colours live in ONE place, :root in app/globals.css; this reads them from there.
// `npx tsx scripts/contrast.ts` prints one line for each pair the page uses. Tests: tests/contrast.test.ts.

export type Pair = { kind: "text" | "edge"; fg: string; bg: string; min: number };
const text = (fg: string, bg: string): Pair => ({ kind: "text", fg, bg, min: 4.5 });
const edge = (fg: string, bg: string): Pair => ({ kind: "edge", fg, bg, min: 3 }); // edges of controls and callouts, and the focus ring

// Every pair the page uses. (The soft 1px edge of a card, --line-soft, is decoration and is not listed.)
export const PAIRS: Pair[] = [
  text("ink", "bg"),
  text("ink", "card"),
  text("ink", "accent-tint"),
  text("ink", "warn-bg"),
  text("muted", "bg"),
  text("muted", "card"),
  text("muted", "accent-tint"),
  text("accent", "bg"),
  text("accent", "card"),
  text("accent", "accent-tint"),
  text("on-accent", "accent"),
  text("on-accent", "accent-hover"),
  text("good-ink", "good-bg"),
  text("part-ink", "part-bg"),
  text("gap-ink", "gap-bg"),
  text("unsure-ink", "unsure-bg"),
  text("danger", "bg"),
  text("error-ink", "error-bg"),
  edge("line-strong", "card"),
  edge("line-strong", "bg"),
  edge("accent", "card"),
  edge("accent", "bg"),
  edge("accent", "accent-tint"),
  edge("good-ink", "accent-tint"), // the outline of the verdict chip on the report's teal band
  edge("part-ink", "accent-tint"),
  edge("gap-ink", "accent-tint"),
  edge("unsure-ink", "accent-tint"),
  edge("warn-line", "warn-bg"),
  edge("warn-line", "card"),
  edge("error-line", "error-bg"),
  edge("error-line", "card"),
];

// The colour tokens of the first :root block: --name: #rrggbb.
const hexes = (body: string): Record<string, string> => Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2].toLowerCase()]));

// CR-65: the older names stand for the family's tokens (--bg: var(--canvas)), written once in a plain :root block. Each is looked up in the colours of the mode asked for, as the browser does.
function withAliases(css: string, colours: Record<string, string>): Record<string, string> {
  const aliases = [...css.matchAll(/:root\s*\{([^}]*)\}/g)].flatMap((block) => [...block[1].matchAll(/--([a-z0-9-]+):\s*var\(--([a-z0-9-]+)\)\s*;/g)]);
  const found = { ...colours };
  for (const [, name, target] of aliases) if (found[target]) found[name] = found[target];
  return found;
}

export function tokensOf(css: string): Record<string, string> {
  return withAliases(css, hexes(/:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? ""));
}

// ST-8: the dark colours, as written for a dark system and for "Dark" chosen by hand.
export function darkBlocks(css: string): { system: Record<string, string>; chosen: Record<string, string> } {
  return {
    system: withAliases(css, hexes(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/.exec(css)?.[1] ?? "")),
    chosen: withAliases(css, hexes(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/.exec(css)?.[1] ?? "")),
  };
}

const channel = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

export function pairLines(tokens: Record<string, string>): string[] {
  return PAIRS.map((p) => {
    const ratio = contrast(tokens[p.fg], tokens[p.bg]);
    return `${p.kind} ${p.fg} on ${p.bg} ${ratio.toFixed(2)} (needs ${p.min}) ${ratio >= p.min ? "OK" : "TOO LOW"}`;
  });
}

if (process.argv[1]?.endsWith("contrast.ts")) {
  const css = readFileSync("app/globals.css", "utf8");
  for (const [mode, tokens] of [["light", tokensOf(css)], ["dark", darkBlocks(css).chosen]] as const) {
    console.log(`== ${mode}`);
    console.log(pairLines(tokens).join("\n"));
    console.log(`decoration only, no minimum: card edge line-soft on bg ${contrast(tokens["line-soft"], tokens.bg).toFixed(2)}`);
  }
}
