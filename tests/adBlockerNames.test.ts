import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// CR-64 B1: ad blockers hide elements by name, so no element of ours may carry such a name. The guard reads every .tsx file under app/ and looks at what ends up in id, htmlFor, className (token by token) and
// data-testid: strings, template strings, both sides of a choice, and constants of the same file. A name is blocked when it IS one of the words below, or starts with one followed by "-" or "_".
// Limit: a name handed in from another file, or put together while the page runs, is not seen.

const WORDS = ["ad", "ads", "advert", "advertisement", "banner", "sponsor", "sponsored", "promo"];
const BLOCKED = new RegExp(`^(${WORDS.join("|")})($|[-_])`);
const ATTRIBUTES = ["id", "htmlFor", "className", "data-testid"];
const UNKNOWN = "\u0000"; // a part of a template string that is only known while the page runs

function namesIn(file: string, source: string): { at: string; name: string }[] {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declared = new Map<string, ts.Expression[]>();
  const collect = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) declared.set(node.name.text, [...(declared.get(node.name.text) ?? []), node.initializer]);
    ts.forEachChild(node, collect);
  };
  collect(tree);

  const texts = (e: ts.Expression, seen: Set<string>): string[] => {
    if (ts.isStringLiteralLike(e)) return [e.text];
    if (ts.isTemplateExpression(e)) {
      const inside = e.templateSpans.flatMap((s) => texts(s.expression, seen));
      return [e.head.text + e.templateSpans.map((s) => UNKNOWN + s.literal.text).join(""), ...inside];
    }
    if (ts.isConditionalExpression(e)) return [...texts(e.whenTrue, seen), ...texts(e.whenFalse, seen)];
    if (ts.isBinaryExpression(e)) {
      const op = e.operatorToken.kind;
      if (op === ts.SyntaxKind.AmpersandAmpersandToken) return texts(e.right, seen);
      if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken || op === ts.SyntaxKind.PlusToken) return [...texts(e.left, seen), ...texts(e.right, seen)];
      return [];
    }
    if (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isNonNullExpression(e)) return texts(e.expression, seen);
    if (ts.isElementAccessExpression(e) || ts.isPropertyAccessExpression(e)) return texts(e.expression, seen);
    if (ts.isObjectLiteralExpression(e)) return e.properties.flatMap((p) => (ts.isPropertyAssignment(p) ? texts(p.initializer, seen) : []));
    if (ts.isArrayLiteralExpression(e)) return e.elements.flatMap((x) => texts(x, seen));
    if (ts.isCallExpression(e)) return [...(ts.isPropertyAccessExpression(e.expression) ? texts(e.expression.expression, seen) : []), ...e.arguments.flatMap((a) => texts(a, seen))];
    if (ts.isIdentifier(e) && !seen.has(e.text)) return (declared.get(e.text) ?? []).flatMap((x) => texts(x, new Set([...seen, e.text])));
    return [];
  };

  const found: { at: string; name: string }[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxAttribute(node) && ATTRIBUTES.includes(node.name.getText()) && node.initializer) {
      const value = ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer;
      const at = `${file}:${tree.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${node.name.getText()}`;
      for (const text of value ? texts(value as ts.Expression, new Set()) : []) for (const name of text.split(/\s+/)) if (name) found.push({ at, name });
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

const blockedIn = (file: string, source: string) => namesIn(file, source).filter((n) => BLOCKED.test(n.name)).map((n) => `${n.at} "${n.name.replaceAll(UNKNOWN, "…")}"`);

const ROOT = join(__dirname, "..");
const tsxFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tsxFiles(join(dir, e.name)) : e.name.endsWith(".tsx") ? [join(dir, e.name)] : []));

describe("CR-64: no name an ad blocker hides", () => {
  // Worked out by hand: lines 2 to 8 hold the names that must be found, line by line; line 9 holds names that only contain such a word, which a blocker's rule by name does not match.
  it("AB1: finds the blocked names, in every way a name is written, and nothing else", () => {
    const sample = [
      'const note = "muted banner-note";',
      'const a = <label htmlFor="ad-text" />;',
      '<section id="ad" className="card ads_list" />;',
      '<div data-testid="promo" />;',
      "<p className={note} />;",
      "<p className={`row sponsor-${kind}`} />;",
      '<p className={open ? "advert" : "sponsored-row"} />;',
      '<p className={open && "advertisement"} />;',
      '<p id={kind === "ad" ? "job-ad" : "load"} className="heading shadow-sm adText badge read-ads" data-pair="ad" />;',
    ].join("\n");
    expect(blockedIn("x.tsx", sample)).toEqual([
      'x.tsx:2 htmlFor "ad-text"',
      'x.tsx:3 id "ad"',
      'x.tsx:3 className "ads_list"',
      'x.tsx:4 data-testid "promo"',
      'x.tsx:5 className "banner-note"',
      'x.tsx:6 className "sponsor-…"',
      'x.tsx:7 className "advert"',
      'x.tsx:7 className "sponsored-row"',
      'x.tsx:8 className "advertisement"',
    ]);
  });

  it("AB2: no .tsx file under app/ gives an element a name an ad blocker hides", () => {
    const files = tsxFiles(join(ROOT, "app"));
    const names = files.flatMap((f) => namesIn(relative(ROOT, f), readFileSync(f, "utf8")));
    // the guard is really looking: the CV box's id is among the names it read
    expect(names.some((n) => n.at.startsWith("app/v2/V2Live.tsx:") && n.name === "cv-text")).toBe(true);
    expect(files.flatMap((f) => blockedIn(relative(ROOT, f), readFileSync(f, "utf8")))).toEqual([]);
  });
});
