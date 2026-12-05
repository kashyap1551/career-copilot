import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GATES, lastLines, lintGate, MAX_LINT_WARNINGS, plainGate, testGate } from "@/scripts/verifySummary";

// AU-1: `npm run verify` runs tsc, lint, test and build and prints one line per gate. This is its reading of the tools' output (pure text). The
// sample outputs below are typed by hand in the shape eslint and vitest print them; the expected lines are the ones the owner asked for.

const LINT_CLEAN = "\n> career-copilot@0.1.0 lint\n> eslint\n\n";
const lintWith = (errors: number, warnings: number) =>
  `${LINT_CLEAN}/repo/tests/a.test.ts\n  15:1  warning  'x' is defined but never used\n\n✖ ${errors + warnings} problems (${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"})\n`;
const vitest = (files: string, tests: string) => `\n RUN  v5.1.0 /repo\n\n\n Test Files  ${files}\n      Tests  ${tests}\n   Start at  00:08:43\n   Duration  5.29s\n`;

describe("AU-1 verify: lint", () => {
  it("VS1: nothing printed and exit 0: no errors, no warnings", () => {
    expect(lintGate(LINT_CLEAN, 0)).toEqual({ ok: true, line: "lint OK 0 errors 0 warnings" });
  });

  it("VS2: no warning is allowed: one fails, even though eslint exits 0", () => {
    expect(MAX_LINT_WARNINGS).toBe(0);
    expect(lintGate(lintWith(0, 1), 0)).toEqual({ ok: false, line: "lint FAILED 0 errors 1 warnings" });
  });

  it("VS3: the three warnings that were allowed until CR-30 fail too", () => {
    expect(lintGate(lintWith(0, 3), 0)).toEqual({ ok: false, line: "lint FAILED 0 errors 3 warnings" });
  });

  it("VS4: one error fails", () => {
    expect(lintGate(lintWith(1, 3), 1)).toEqual({ ok: false, line: "lint FAILED 1 errors 3 warnings" });
  });

  it("VS5: a crash with no summary line fails; so does a summary line that cannot be read", () => {
    expect(lintGate("Oops: cannot find config", 2)).toEqual({ ok: false, line: "lint FAILED (no summary line)" });
    expect(lintGate("✖ many problems", 0)).toEqual({ ok: false, line: "lint FAILED (no summary line)" });
  });
});

describe("AU-1 verify: tests", () => {
  it("VS6: a passing run with skipped tests", () => {
    expect(testGate(vitest("165 passed (165)", "2361 passed | 2 skipped (2363)"), 0)).toEqual({ ok: true, line: "test OK 165 files 2361 passed 2 skipped" });
  });

  it("VS7: no skipped tests", () => {
    expect(testGate(vitest("2 passed (2)", "7 passed (7)"), 0)).toEqual({ ok: true, line: "test OK 2 files 7 passed 0 skipped" });
  });

  it("VS8: a failing run", () => {
    expect(testGate(vitest("1 failed | 159 passed (160)", "1 failed | 2319 passed | 2 skipped (2322)"), 1)).toEqual({ ok: false, line: "test FAILED 1 failed files, 1 failed tests, 2319 passed" });
  });

  it("VS9: a file that could not load fails although no test failed", () => {
    expect(testGate(vitest("1 failed | 1 passed (2)", "3 passed (3)"), 1)).toEqual({ ok: false, line: "test FAILED 1 failed files, 0 failed tests, 3 passed" });
  });

  it("VS10: no summary fails even with exit 0; a good summary with another exit code fails too", () => {
    expect(testGate("nothing here", 0)).toEqual({ ok: false, line: "test FAILED (no summary)" });
    expect(testGate(vitest("2 passed (2)", "7 passed (7)"), 1).ok).toBe(false);
    expect(testGate(vitest("2 passed (2)", "7 passed (7)"), null).ok).toBe(false);
  });

  it("VS11: colour codes do not hide the summary; a test's own output that looks like a summary does not count", () => {
    const e = "\u001b";
    const coloured = `\n Tests  99 passed (99)\n Test Files  9 passed (9)\n${vitest(`${e}[32m2 passed${e}[39m (2)`, `${e}[32m7 passed${e}[39m (7)`)}`;
    expect(testGate(coloured, 0).line).toBe("test OK 2 files 7 passed 0 skipped");
  });
});

describe("AU-1 verify: tsc, build and the tail of a failure", () => {
  it("VS12: exit 0 is OK, anything else fails", () => {
    expect(plainGate("tsc", 0)).toEqual({ ok: true, line: "tsc OK" });
    expect(plainGate("build", 1)).toEqual({ ok: false, line: "build FAILED" });
    expect(plainGate("build", null).ok).toBe(false);
  });

  it("VS13: the last 40 lines, without empty ones at the end", () => {
    const text = Array.from({ length: 50 }, (_, i) => `line ${i + 1}`).join("\n") + "\n\n";
    const tail = lastLines(text).split("\n");
    expect(tail).toHaveLength(40);
    expect([tail[0], tail[39]]).toEqual(["line 11", "line 50"]);
    expect(lastLines("one\ntwo\n")).toBe("one\ntwo");
  });
});

describe("AU-1 verify: the gates", () => {
  // A clean checkout has no generated route types, and two layouts use one (LayoutProps): found 2026-12-03 on a fresh worktree. Next's documented
  // way is `next typegen` before `tsc --noEmit` (node_modules/next/dist/docs, the CLI page).
  it("VS14: four gates in this order; the tsc gate generates Next's types first", () => {
    expect(GATES.map((g) => g.name)).toEqual(["tsc", "lint", "test", "build"]);
    expect(GATES.map((g) => g.commands.map((c) => c.join(" ")))).toEqual([["npx next typegen", "npx tsc --noEmit"], ["npm run lint"], ["npm test"], ["npm run build"]]);
  });
});

// After a browser run, lint also read the generated report (thousands of "problems" in minified files): found 2026-12-03. Output folders are not code.
describe("AU-4: lint leaves the browser tests' output alone", () => {
  it("VS15: the report and result folders are ignored by eslint", () => {
    const config = readFileSync("eslint.config.mjs", "utf8");
    for (const folder of ['"playwright-report/**"', '"test-results/**"']) expect(config, folder).toContain(folder);
  });
});
