import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// CR-74 F (docs/qa-kit/ui-polish-check.md): "transition: all" animates every property, including ones nobody meant to move (width, colour of a border, a shadow while the layout shifts). Name the properties that
// change. The same for "transition-property: all", the Tailwind class "transition-all" and "will-change: all". The files read: the style sheet and every page and component (app/), CSS and TSX.

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.(css|tsx|ts)$/.test(name) ? [path] : [];
  });
const files = walk("app");
const FORBIDDEN: [string, RegExp][] = [
  ["transition: all", /\btransition\s*:[^;{}]*\ball\b/],
  ["transition-property: all", /\btransition-property\s*:[^;{}]*\ball\b/],
  ["will-change: all", /\bwill-change\s*:[^;{}]*\ball\b/],
  ["the class transition-all", /(^|[\s"'`])transition-all(?=[\s"'`])/],
];

describe("CR-74 F: no transition of 'all'", () => {
  it("PO1: the files are really read", () => {
    expect(files).toContain("app/globals.css");
    expect(files.length).toBeGreaterThan(50);
  });
  for (const [name, pattern] of FORBIDDEN) {
    it(`PO2: nothing in app/ says ${name}`, () => {
      const found = files.filter((f) => pattern.test(readFileSync(f, "utf8")));
      expect(found).toEqual([]);
    });
  }
  it("PO3: the patterns do catch what they are for (a multi-line list, and a list with 'all' in the middle)", () => {
    expect(FORBIDDEN[0][1].test("a {\n  transition:\n    all 150ms ease;\n}")).toBe(true);
    expect(FORBIDDEN[0][1].test("a { transition: color 1s, all 2s; }")).toBe(true);
    expect(FORBIDDEN[0][1].test("a { transition: color 1s, background-color 2s; }")).toBe(false);
    expect(FORBIDDEN[3][1].test('<a className="px-2 transition-all duration-150">')).toBe(true);
    expect(FORBIDDEN[3][1].test('<a className="transition-colors">')).toBe(false);
  });
});
