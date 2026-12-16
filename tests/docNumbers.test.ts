import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MIN_CODE_CHARS } from "@/lib/ai/accessMessages";
import { DEMO_V2_ADS } from "@/lib/v2/demo/data";
import { buildDemoChecks } from "@/lib/v2/demo/results";
import { QUESTIONS } from "@/lib/v2/interview/plan";
import { LINE_KINDS } from "@/lib/v2/market/lineTypes";
import { MIN_JUDGED, THRESHOLD } from "@/lib/v2/verdict";
import { checkPdf } from "@/lib/v2/ats/check";
import type { PdfDoc } from "@/lib/v2/ats/types";

// CR-111: the numbers a reader of the README and the PRD can check, tied to the place that makes each true (docs/rounds/CR-111.md holds the whole table). Written BEFORE the documents changed. The numbers the code
// can produce are asked of the code; the results of paid runs are asked of the records that hold them (DECISIONS.md, the round reports), so that a number in the README that no record holds turns this red.
const read = (f: string) => readFileSync(f, "utf8");
const readme = read("README.md");
const prd = read("docs/V2-PRD.md");
const decisions = read("docs/DECISIONS.md");
const flat = (s: string) => s.replace(/\s+/g, " ");

describe("CR-111: the numbers of the README and the PRD that the code can produce", () => {
  it("N1: the README's counts: seven checks, eight questions, ten demo ads, a first ad that meets 3 of 4 musts, six types of Market line, a code of at least 16 characters", async () => {
    const doc: PdfDoc = { pages: [{ width: 595, items: [{ str: "x", x: 50, y: 700, width: 5, size: 10, eol: true }], picture: false, drawing: false, fonts: [], links: [] }] };
    expect(checkPdf(doc).checks.length).toBe(7);
    expect(readme).toMatch(/seven checks/);
    expect(QUESTIONS).toBe(8);
    expect(readme).toMatch(/eight likely questions/);
    expect(DEMO_V2_ADS.length).toBe(10);
    expect(readme).toMatch(/ten invented job ads/);
    const first = (await buildDemoChecks())[0] as unknown as { verdict: { mustMet: number; mustTotal: number } };
    expect([first.verdict.mustMet, first.verdict.mustTotal]).toEqual([3, 4]);
    expect(readme).toContain("You meet 3 of 4 must-have requirements");
    expect(LINE_KINDS.length).toBe(6);
    expect(readme).toMatch(/\(skill, years, degree, language, trait, other\)/);
    expect(MIN_CODE_CHARS).toBe(16);
    expect(readme).toMatch(/at least 16 characters/);
  });

  it("N2: the PRD's verdict numbers are the code's: levels from 40, 65 and 85 percent, and fewer than 3 judged is not enough", () => {
    expect(THRESHOLD).toEqual({ stretch: 40, good: 65, strong: 85 });
    expect(prd).toContain("**Stretch** from 40%, **Good** from 65%, **Strong** from 85%");
    expect(MIN_JUDGED).toBe(3);
    expect(prd).toContain("fewer than 3 judged requirements gives");
  });
});

describe("CR-111: the README's results of paid runs are in the records", () => {
  it("N3: 32 of 50 (bar 45), 21 of 50 and 7 really wrong (bar 3), four of the seven not skills, 21 of 21 on topic", () => {
    expect(flat(readme)).toContain("named 32 of 50 test requirements right (bar 45)");
    expect(decisions).toContain("32 of 50 as the app counts (29 before");
    expect(flat(readme)).toContain("named about 21 of 50 right, and a reviewer judged 7 really wrong (bar at most 3); four of the seven were lines that are not skills at all");
    expect(decisions).toContain("21 of 50 as the app counts (bar 45), and the reviewer (an AI model) judged 7 of the 50 really wrong (bar 3)");
    expect(read("docs/rounds/CR-102.md")).toContain("4 of the 7 were lines that are not skills");
    expect(read("docs/rounds/CR-95-report.md")).toContain("on topic 21 of 21");
    expect(readme).toContain("21 of 21 questions on topic");
  });

  it("N4: the README keeps the two instructions apart: the 21 of 21 rating is of the earlier text; the newer text (CR-107) is approved only after the two blind ratings of CR-116 (CR-116 changed this line from DRAFT)", () => {
    const line = flat(readme).split(". ").filter((s) => s.includes("21 of 21"))[0];
    expect(flat(readme)).toMatch(/earlier AI instruction[^.]*21 of 21/);
    expect(flat(readme)).toMatch(/newer instruction[^.]*approved by the reviewer \(an AI\)[^.]*0 of 91/);
    expect(line).toBeDefined();
  });
});

describe("CR-111: the PRD says where the plan and the build differ", () => {
  it("N5: a note names the budget (15,000 tokens failed at 21,750 and became a cap of 35,000), the model built (Claude Sonnet 5.5) and the top of the report as built", () => {
    expect(prd).toMatch(/## Numbers that moved/);
    for (const part of ["15,000", "21,750", "35,000", "Claude Sonnet 5.5", "3 strengths"]) expect(prd, part).toContain(part);
    expect(read("docs/v2/SET-2-RESULTS.md")).toContain("| Budget: most tokens in a pair | 21750 | at most 15000 | NO |");
    expect(read("docs/rounds/CR-60.md")).toContain("a hard cap of 35,000 tokens per check");
    // the PRD's own text stays: the note is added, nothing is rewritten
    expect(prd).toContain("- **Budget:** at most 15,000 tokens and 90 seconds a pair on the free plan.");
  });
});
