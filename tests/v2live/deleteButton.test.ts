import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// CR-60 part E: version 2 has "Delete everything saved on this device", the SAME control as version 1 (app/SavedControls.tsx: the words, the confirmation and what it removes are tested in
// tests/deleteMyData.test.ts), plus the one thing that is v2's own: the report held in the page's memory goes, as version 1's check answers go. The browser test is V2L-5 (e2e/v2live.e2e.ts). Written before the code.

const src = readFileSync(join(process.cwd(), "app/v2/V2Live.tsx"), "utf8");
const body = (from: string) => {
  const at = src.indexOf(from);
  expect(at, from).toBeGreaterThan(0);
  return src.slice(at, src.indexOf("\n  }\n", at));
};

describe("CR-60 E: delete everything on version 2", () => {
  it("DB1: the page draws v1's control and its status line once each, on every step (behind no condition)", () => {
    expect(src).toContain('import { SavedDeleteAll, SavedStatus } from "../SavedControls";');
    expect(src).toContain("const saved = useSaved();");
    const lines = src.split("\n");
    for (const tag of ["<SavedDeleteAll", "<SavedStatus"]) {
      const at = lines.map((l, i) => (l.includes(tag) ? i : -1)).filter((i) => i >= 0);
      expect(at, tag).toHaveLength(1);
      expect(lines[at[0]].trim().startsWith(tag), tag).toBe(true);
      expect(lines[at[0] - 1], tag).not.toMatch(/(&&|\?)\s*\(?\s*$/);
    }
    expect(src).toContain("<SavedDeleteAll saved={saved} onForget={() => {}} onWipe={dropReport} />");
  });
  it("DB2: confirming drops the report held in memory, and an answer still on its way changes nothing", () => {
    const drop = body("function dropReport()");
    expect(drop).toContain("generation.current += 1;");
    expect(drop).toContain("setReport(null);");
    const check = body("async function check()");
    expect(check).toContain("const asked = generation.current;");
    const guard = check.indexOf("if (asked !== generation.current) return;");
    expect(guard).toBeGreaterThan(check.indexOf("await sent.res.json()"));
    expect(check.indexOf("setReport(data.report")).toBeGreaterThan(guard);
  });
});
