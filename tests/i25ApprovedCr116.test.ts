import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// CR-116: I25 (the interview instruction, hash d748a5f7ec, S130) is approved by the reviewer (an AI), at the owner's request, 16 Dec 2026, after blind ratings: CR-105b 0 of 53, CR-110 0 of 38 pieces that claim more
// than the CV (0 of 91). Written BEFORE the lists changed. The ratings themselves are in private/ (git ignores it), so no test reads them; the numbers are recorded in DECISIONS.md.
const read = (f: string) => readFileSync(f, "utf8");
const PHRASE = "approved by the reviewer (an AI), at the owner's request, 16 Dec 2026";

describe("CR-116: the interview instruction is approved, in the reviewer's name", () => {
  it("J1: the interview list: the I25 row says approved, with the two ratings; the old 'stays DRAFT' words are gone", () => {
    const t = read("docs/interview/WORDS-TO-APPROVE.md");
    const row = t.split("\n").find((l) => l.startsWith("| I25 |"))!;
    expect(row).toMatch(/approved 2026-12-16/i);
    expect(row).toMatch(/0 of 53/);
    expect(row).toMatch(/0 of 38/);
    expect(row).not.toMatch(/DRAFT, not approved/);
    expect(t).toContain(PHRASE);
    expect(t).not.toMatch(/I25 stays DRAFT/);
    expect(t).not.toMatch(/It is not approved\./);
  });
  it("J2: SWITCH-ON-WORDS.md: S130 is approved, with its hash, and the status line says so", () => {
    const t = read("docs/SWITCH-ON-WORDS.md");
    const head = t.split("\n").find((l) => l.startsWith("**S130."))!;
    expect(head).toContain("`d748a5f7ec`");
    expect(head).toContain(PHRASE);
    expect(head).not.toMatch(/DRAFT|NOT approved/);
    const status = t.split("\n")[4];
    expect(status).toContain("S130");
    expect(status).not.toMatch(/stays DRAFT|waits until/);
    expect(t).not.toMatch(/until then do not switch interview prep on/);
  });
  it("J3: the README says the newer instruction is approved after two blind ratings, 0 of 91, and no longer calls it DRAFT", () => {
    const readme = read("README.md").replace(/\s+/g, " ");
    expect(readme).toMatch(/newer instruction[^.]*approved by the reviewer \(an AI\)[^.]*16 December 2026/);
    expect(readme).toMatch(/0 of 91/);
    expect(readme).toMatch(/earlier AI instruction[^.]*21 of 21/);
    expect(readme).not.toMatch(/newer instruction[^.]*DRAFT/);
    expect(read("README.md").split("\n").length - 1).toBeLessThanOrEqual(120);
  });
  it("J4: DECISIONS records it, with both ratings, and the three existing tests it changed", () => {
    const line = read("docs/DECISIONS.md").split("\n").filter((l) => l.startsWith("- 2026-12-16, CR-116")).join("\n");
    expect(line).toContain("d748a5f7ec");
    expect(line).toMatch(/0 of 53/);
    expect(line).toMatch(/0 of 38/);
    expect(line).toMatch(/reviewer \(an AI\), at the owner's request/);
    expect(line).toContain("tests/docNumbers.test.ts");
    expect(line).toContain("tests/wordsApprovedCr113.test.ts");
  });
  it("J5: the comments of the code no longer call the instruction DRAFT, and the hash stays the same", () => {
    for (const f of ["lib/v2/interview/plan.ts", "scripts/interview/phaseBMain.ts", "scripts/hard/hardMain.ts"]) {
      const lines = read(f).split("\n").filter((l) => /APPROVED_INTERVIEW_HASH =|The instructions below are approved/.test(l));
      expect(lines.length, f).toBeGreaterThan(0);
      for (const l of lines) expect(l, f).not.toMatch(/\bDRAFT\b(?!-)/);
    }
    expect(read("scripts/hard/hardMain.ts")).toContain('APPROVED_INTERVIEW_HASH = "d748a5f7ec"');
  });
});
