// CR-148 (the evening plan of 28 December, part 1): small things from the day's own proposals, written before the code. The reviewer (an AI) said yes to them as DRAFTS.
// 6: the next step names both missing things. 7: "can't be changed quickly". 8: the years row says that months two jobs share count once. 10: what "L7" means, and where the access code goes.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccessWhere } from "@/app/AccessBox";
import { CODE_WHERE } from "@/lib/ai/accessMessages";
import { nextStep } from "@/lib/v2/live/nextStep";
import { NEXT_STEP } from "@/lib/v2/live/nextStepWording";
import type { LiveRow } from "@/lib/v2/live/pipeline";
import { LINE_KEY } from "@/lib/v2/live/resultHelpWording";
import { yearsRule } from "@/lib/v2/live/yearsRule";
import { YEARS_SHARED } from "@/lib/v2/live/yearsWording";
import type { ReqType, Status } from "@/lib/v2/verdict";

let n = 0;
const row = (status: Status, type: ReqType, quote: string): LiveRow => {
  n += 1;
  return { id: `R${n}`, group: "must", type, quote, summary: quote, status, reason: "", reasonBy: null, rule: null as unknown as LiveRow["rule"], lines: [], hints: [] };
};

const BOTH = "“5 years of experience” and “Fluent German” are must-haves that can't be changed quickly. Ask the employer whether they are fixed before you spend time on the application.";

describe("CR-148 (6 and 7): the next step", () => {
  it("one missing thing that cannot be changed quickly: that one, in the new words", () => {
    const german = row("missing", "language", "Fluent German");
    expect(nextStep([row("met", "tool", "Excel"), german])).toEqual({ kind: "ask", row: german });
    expect(NEXT_STEP.ask("Fluent German")).toBe("“Fluent German” is a must-have that can't be changed quickly. Ask the employer whether it is fixed before you spend time on the application.");
  });
  it("two: both are named, in the ad's order", () => {
    const years = row("missing", "experience", "5 years of experience");
    const german = row("missing", "language", "Fluent German");
    const step = nextStep([row("met", "tool", "Excel"), years, row("partly", "tool", "SQL"), german])!;
    expect(step).toEqual({ kind: "ask", row: years, more: [german] });
    expect(NEXT_STEP.ask(step.row!.quote, ...step.more!.map((r) => r.quote))).toBe(BOTH);
  });
  it("three: all three", () => {
    expect(NEXT_STEP.ask("A", "B", "C")).toBe("“A”, “B” and “C” are must-haves that can't be changed quickly. Ask the employer whether they are fixed before you spend time on the application.");
  });
});

// By hand: Jan 2024 to Dec 2024 is 12 months, Jul 2024 to Mar 2025 is 9; six are shared, so together 15 months (1 year 3 months), under half of 5 years.
const TWO_JOBS = ["Experience", "Barista, Sample Cafe, Jan 2024 - Dec 2024", "Served customers", "Barista, Example Beans, Jul 2024 - Mar 2025", "Served customers"].map((text, i) => ({ id: `L${i + 1}`, text }));
const NOW = new Date("2026-12-28T10:00:00Z");
const asked = { type: "experience" as const, status: "partly" as const, quote: "5 years of experience serving customers", lines: [TWO_JOBS[2]] };
const FIRST = "The ad asks for 5 years. Your CV shows Jan 2024 to Dec 2024 and Jul 2024 to Mar 2025: 1 year 3 months, counted from these dates.";

describe("CR-148 (8): months two jobs share", () => {
  it("they overlap: the sentence says that shared months count once", () => {
    expect(yearsRule(asked, TWO_JOBS, NOW)?.sentence).toBe(`${FIRST} ${YEARS_SHARED}`);
    expect(YEARS_SHARED).toBe("Months that two jobs share count once.");
  });
  it("they do not overlap: nothing more is said", () => {
    const apart = TWO_JOBS.map((l) => ({ ...l, text: l.text.replace("Jul 2024 - Mar 2025", "Jan 2025 - Mar 2025") }));
    const sentence = yearsRule({ ...asked, lines: [apart[2]] }, apart, NOW)!.sentence;
    expect(sentence).not.toContain("count once");
  });
});

describe("CR-148 (10): what L7 means, and where the code goes", () => {
  it("the line numbers are explained with the first one on the page", () => {
    expect(LINE_KEY("L7")).toBe("“L7” means line 7 of your CV, as this check read it.");
  });
  it("before a code is typed, one sentence says where it goes", () => {
    expect(CODE_WHERE).toBe("No access code typed yet? Press “Check my fit” and a box for it opens below.");
    expect(renderToStaticMarkup(createElement(AccessWhere)).replace(/&#x27;/g, "'")).toContain(CODE_WHERE);
  });
  it("the word list holds every new sentence", () => {
    const listed = readFileSync("docs/WORDS-TO-APPROVE-1229.md", "utf8")
      .split("\n")
      .filter((l) => /^\| W\d+ \|/.test(l))
      .map((l) => l.slice(1, -1).split("|")[1].trim());
    for (const sentence of [BOTH.replace("5 years of experience", "…").replace("Fluent German", "…"), YEARS_SHARED, LINE_KEY("L7"), CODE_WHERE]) expect(listed).toContain(sentence);
  });
});
