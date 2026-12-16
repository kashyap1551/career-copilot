import { describe, expect, it } from "vitest";
import { checkInterview } from "@/lib/v2/interview/check";
import { planSlots, type InterviewAnswer, type PrepTarget } from "@/lib/v2/interview/plan";

// CR-90: what of the AI's answer may be shown. THE RULE: no outline line without a line of the CV. Invented CV; the expected results are worked out by hand.

const LINES = [
  { id: "L1", text: "Wrote SQL queries to reconcile order data" },
  { id: "L2", text: "Built monthly dashboards in Tableau for 12 managers" },
  { id: "L3", text: "Ran the weekly delivery review meeting" },
  { id: "L4", text: "Kept the complaint log" },
  { id: "L5", text: "Cleaned survey data with Python" },
];
const SQL: PrepTarget = { id: "R1", group: "must", status: "met", quote: "Good SQL", summary: "SQL" };
const POWER: PrepTarget = { id: "R2", group: "must", status: "missing", quote: "Reports in Power BI", summary: "Power BI reports" };
const SLOTS = planSlots([SQL, POWER]); // Q1 SQL, Q2 Power BI, Q3 SQL ... Q8 Power BI

const point = (line: string, quote: string, say = "Describe what it was for") => ({ line, quote, say });
const item = (slot: string, question: string, outline = [point("L1", "SQL queries")]) => ({ slot, question, outline });
const check = (...items: InterviewAnswer["items"]) => checkInterview({ items }, SLOTS, LINES, "Reporting Analyst");

describe("CR-90: outline lines", () => {
  it("L1: a line is shown only when the CV has it and holds the copied words, and what is shown is the CV's own line", () => {
    const out = check(item("Q1", "How do you check an SQL query?", [point("L1", "SQL queries"), point("L9", "led a team"), point("L2", "SQL queries"), point("L1", "order data")]));
    expect(out.items[0].outline).toEqual([{ id: "L1", text: "Wrote SQL queries to reconcile order data", say: "Describe what it was for" }]);
    expect(out.rejected).toBe(3); // an invented line, words that are not in the line, the same line twice
  });
  it("L2: at most 4 lines are shown", () => {
    const out = check(item("Q1", "How do you work with data?", [point("L1", "SQL"), point("L2", "dashboards"), point("L3", "review"), point("L4", "complaint"), point("L5", "survey")]));
    expect(out.items[0].outline.map((l) => l.id)).toEqual(["L1", "L2", "L3", "L4"]);
    expect(out.rejected).toBe(0);
  });
  it("L3: a question whose lines all fail is still shown, with an empty outline", () => {
    const out = check(item("Q2", "How would you learn Power BI?", [point("L7", "Power BI")]));
    expect(out.items[0]).toMatchObject({ id: "Q2", requirement: "R2", kind: "gap", status: "missing", quote: "Reports in Power BI", outline: [] });
    expect(out.rejected).toBe(1);
  });
});

// CR-91 (the owner's yes, 2026-12-14): a point whose hint fails was dropped WHOLE, its CV line too. CR-117 (the reviewer's decision, 16 Dec 2026) puts it back as it was before CR-91: the hint is left out and
// the CV line stays, with no hint. More on what a hint may say: hints.test.ts.
describe("CR-90: the points beside a line", () => {
  const said = (say: string) => check(item("Q1", "How do you check an SQL query?", [point("L2", "monthly dashboards", say)]));
  it.each([
    "Say what you built",
    "Mention that your dashboards were used",
    "I built these alone",
    "Mention the 40 reports",
    "Compare it with Power BI",
    "Explain it.\nThen add more",
    "Explain how the Tableau dashboards helped the 12 managers", // CR-91: "how" and "helped" are not on the line
  ])("T1: %j is left out; its CV line stays, with no hint (CR-117)", (say) => {
    const out = said(say);
    expect(out.items[0].outline.map((o) => [o.id, o.say])).toEqual([["L2", null]]);
    expect(out.rejected).toBe(0);
  });
  it("T2: a point that uses only the line's words is kept", () => {
    const out = said("Describe the Tableau dashboards built for 12 managers");
    expect(out.items[0].outline[0].say).toBe("Describe the Tableau dashboards built for 12 managers");
    expect(out.rejected).toBe(0);
  });
});

describe("CR-90: the questions", () => {
  const gap = (question: string) => check(item("Q2", question));
  it.each([
    "Tell me about your experience with Power BI.",
    "How did you build reports in Power BI?",
    "You mentioned Power BI, can you say more?",
    "Since you know SQL, is Power BI easy?",
    "Have you worked with Looker before?",
    "Can you build 30 reports a week?",
    "Power BI",
  ])("Q1: for a gap, %j is not shown", (question) => {
    const out = gap(question);
    expect(out.items).toEqual([]);
    expect(out.dropped).toBe(8);
  });
  it.each(["How would you learn Power BI in your first month?", "Have you ever built a report in Power BI?", "Imagine a report is late. What do you do?"])("Q2: for a gap, %j is shown", (question) => {
    expect(gap(question).items[0].question).toBe(question);
  });
  it("Q3: about a strength, a question may ask how it was done", () => {
    expect(check(item("Q1", "How did you check your SQL queries?")).items.map((i) => i.id)).toEqual(["Q1"]);
    expect(check(item("Q1", "Your CV says you led a team, why?")).items).toEqual([]);
  });
  it("Q4: a slot with no answer, or the same question twice, counts as not shown; a slot that was not asked for is ignored", () => {
    const out = check(item("Q1", "How do you check an SQL query?"), item("Q3", "How do you check an SQL query?"), item("Q9", "What is your plan?"), item("Q2", "How would you learn Power BI?"));
    expect(out.items.map((i) => i.id)).toEqual(["Q1", "Q2"]);
    expect([out.asked, out.dropped]).toEqual([8, 6]);
  });
});
