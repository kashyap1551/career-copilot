import { describe, expect, it } from "vitest";
import { RESCORED_HEADING, withRescoredSection } from "@/lib/v2/rescoreReport";

// CR-47 part B: the rescored section is added after the original text and never changes it.
describe("CR-47 the rescored section", () => {
  const ORIGINAL = "# Results\n\n| Bar | Result |\n|---|---|\n| status | 31.7% |\n";
  const SECTION = `${RESCORED_HEADING}\n\nnew numbers\n`;

  it("RS1: the original text stays, byte for byte, in front of the new section", () => {
    const out = withRescoredSection(ORIGINAL, SECTION);
    expect(out.startsWith(ORIGINAL.replace(/\n*$/, ""))).toBe(true);
    expect(out).toContain(`\n\n${RESCORED_HEADING}\n\nnew numbers\n`);
  });

  it("RS3: doing it again with the same section changes nothing, byte for byte (no blank lines pile up)", () => {
    const once = withRescoredSection(ORIGINAL, SECTION);
    expect(withRescoredSection(once, SECTION)).toBe(once);
    expect(withRescoredSection(withRescoredSection(once, SECTION), SECTION)).toBe(once);
  });

  it("RS2: doing it again replaces the earlier section and nothing else", () => {
    const once = withRescoredSection(ORIGINAL, SECTION);
    const twice = withRescoredSection(once, `${RESCORED_HEADING}\n\nnewer numbers\n`);
    expect(twice.startsWith(ORIGINAL.replace(/\n*$/, ""))).toBe(true);
    expect(twice).toContain("newer numbers");
    expect(twice).not.toContain("\nnew numbers");
    expect(twice.split(RESCORED_HEADING).length).toBe(2);
  });
});
