import { describe, expect, it } from "vitest";
import { CR50_HEADING, RESCORED_HEADING, withCr50Section, withRescoredSection } from "@/lib/v2/rescoreReport";

// CR-50 part B.4: the section "Rescored with the CR-50 rule and keys (no new call, post hoc)" is added AFTER everything else; the original table is never overwritten; a second rescoring replaces
// only the first one's CR-50 section; an earlier CR-47 section stays.

describe("CR-50 withCr50Section", () => {
  const original = "# Results\n\n| Bar | Result |\n|---|---|\n| status | 73.3% |\n";
  it("W1: appends the section after the original, which is kept exactly", () => {
    const out = withCr50Section(original, `${CR50_HEADING}\n\nnew numbers\n`);
    expect(out.startsWith(original.replace(/\n*$/, ""))).toBe(true);
    expect(out).toContain(`\n\n${CR50_HEADING}\n\nnew numbers\n`);
  });
  it("W2: a second rescoring replaces the first CR-50 section and nothing before it", () => {
    const once = withCr50Section(original, `${CR50_HEADING}\n\nfirst\n`);
    const twice = withCr50Section(once, `${CR50_HEADING}\n\nsecond\n`);
    expect(twice).not.toContain("first");
    expect(twice).toContain("second");
    expect(twice.split(CR50_HEADING)).toHaveLength(2);
    expect(twice.startsWith(original.replace(/\n*$/, ""))).toBe(true);
  });
  it("W3: a CR-47 section before it is untouched; a CR-47 rescoring still ends the file where it was", () => {
    const with47 = withRescoredSection(original, `${RESCORED_HEADING}\n\nold rescore\n`);
    const both = withCr50Section(with47, `${CR50_HEADING}\n\nnew\n`);
    expect(both).toContain("old rescore");
    expect(both.indexOf(RESCORED_HEADING)).toBeLessThan(both.indexOf(CR50_HEADING));
  });
});
