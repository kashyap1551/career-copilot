import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import InterviewView from "@/app/v2/market/InterviewView";
import PlanView from "@/app/v2/market/PlanView";
import LiveRowView from "@/app/v2/LiveRowView";
import * as I from "@/lib/v2/interview/wording";
import * as L from "@/lib/v2/live/wording";
import * as M from "@/lib/v2/market/wording";
import type { LiveRow } from "@/lib/v2/live/pipeline";

// CR-107: help first, proof on demand. Worked BY HAND from the invented data below: 3 questions and 3 points (Q1 one, Q2 two, Q3 none: it has no CV line).
const LINE_A = "Built weekly sales reports in Excel and SQL";
const LINE_B = "Ran the weekly review meeting with warehouse leads";
const LINE_C = "Prepared monthly cost-centre reports in Excel, using pivot tables and lookups";
const prep = {
  asked: 3,
  dropped: 0,
  rejected: 0,
  items: [
    { id: "Q1", requirement: "R1", kind: "strength" as const, status: "met" as const, quote: "Experience with Excel", summary: "Excel", question: "How is a weekly forecast built in Excel?", outline: [{ id: "L3", text: LINE_A, say: "Describe the weekly sales reports built in Excel and SQL" }] },
    { id: "Q2", requirement: "R2", kind: "gap" as const, status: "partly" as const, quote: "Experience leading a team of ten", summary: "Team", question: "Tell me about leading people.", outline: [{ id: "L6", text: LINE_B, say: "Describe running the weekly review meeting with warehouse leads" }, { id: "L7", text: LINE_C, say: "Explain the monthly cost-centre reports kept in Excel" }] },
    { id: "Q3", requirement: "R3", kind: "gap" as const, status: "missing" as const, quote: "Experience with Power BI", summary: "Power BI", question: "How would you learn Power BI?", outline: [] },
  ],
};
const draw = (node: React.ReactElement) => renderToStaticMarkup(node).replaceAll("<!-- -->", "");
const outsideDetails = (html: string) => html.replace(/<details[\s\S]*?<\/details>/g, "");
const count = (html: string, what: string) => html.split(what).length - 1;
const textOf = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");

describe("CR-107: interview prep, help first", () => {
  const html = draw(createElement(InterviewView, { prep, label: I.INTERVIEW_LABEL, level: "h3" }));
  it("U1a: 'Use your own words; this is a starting point.' is said once, above the first question", () => {
    expect(count(html, I.INTERVIEW_OWN_WORDS)).toBe(1);
    expect(html.indexOf(I.INTERVIEW_OWN_WORDS)).toBeLessThan(html.indexOf(prep.items[0]!.question));
  });
  it("U1b: each question has its tag and the requirement's text on one small line; the old sentences are gone", () => {
    expect(I.INTERVIEW_TAG_STRENGTH).toBe("Strength");
    expect(I.INTERVIEW_TAG_PARTLY).toBe("Partly");
    expect(I.INTERVIEW_TAG_GAP).toBe("Gap");
    const text = textOf(html);
    expect(text).toMatch(/Strength\s*Experience with Excel/);
    expect(text).toMatch(/Partly\s*Experience leading a team of ten/);
    expect(text).toMatch(/Gap\s*Experience with Power BI/);
    for (const old of [I.INTERVIEW_STRENGTH, I.INTERVIEW_PARTLY, I.INTERVIEW_MISSING, `${I.INTERVIEW_ASKS}:`]) expect(text).not.toContain(old);
  });
  it("U1c: every hint is visible; no CV line shows outside a toggle", () => {
    for (const q of prep.items) for (const p of q.outline) expect(html).toContain(p.say);
    const open = textOf(outsideDetails(html));
    for (const l of [LINE_A, LINE_B, LINE_C]) expect(open).not.toContain(l);
    expect(open).not.toMatch(/CV line \d/);
  });
  it("U1d: each hint has ONE toggle 'From your CV', closed, a real details element; opened it holds the line's number and its words", () => {
    expect(I.INTERVIEW_FROM_CV).toBe("From your CV");
    const toggles = html.match(/<details[^>]*>[\s\S]*?<\/details>/g) ?? [];
    expect(toggles).toHaveLength(3); // by hand: Q1 has one point, Q2 two, Q3 none
    for (const t of toggles) {
      expect(t).not.toMatch(/<details[^>]*\sopen/);
      expect(t).toMatch(/<summary[^>]*>[^<]*From your CV[^<]*<\/summary>/);
    }
    expect(textOf(toggles[0]!)).toContain(`CV line 3: “${LINE_A}”`);
    expect(textOf(toggles[2]!)).toContain(`CV line 7: “${LINE_C}”`);
  });
  it("U1e: a question with no CV line says so and has no toggle", () => {
    const third = html.slice(html.indexOf(prep.items[2].question));
    expect(third).toContain(I.INTERVIEW_NO_LINE);
    expect(third).not.toContain("<details");
  });
  it("U1f: with no question there is no own-words sentence either", () => {
    expect(draw(createElement(InterviewView, { prep: { ...prep, items: [] }, label: I.INTERVIEW_LABEL }))).not.toContain(I.INTERVIEW_OWN_WORDS);
  });
});

describe("CR-107: advice, the quoted line behind a toggle", () => {
  const item = { id: "R2", status: "missing" as const, quote: "Power BI", summary: "Power BI reports", answered: true, closest: { id: "L4", text: LINE_A }, say: ["I have not yet built a report in Power BI."], project: { title: "A small report", steps: ["Build one report."], weeks: "1" as const }, leftOut: [] };
  const html = draw(createElement(PlanView, { plan: { items: [item], rejected: 0 }, label: "Advice" }));
  it("U3: the closest line sits behind 'From your CV', closed; the project and the sentences stay visible", () => {
    expect(M.MARKET_FROM_CV).toBe("From your CV");
    expect(count(html, "<details")).toBe(1);
    expect(html).not.toMatch(/<details[^>]*\sopen/);
    expect(textOf(outsideDetails(html))).not.toContain(LINE_A);
    expect(textOf(html.match(/<details[\s\S]*?<\/details>/)![0])).toContain(LINE_A);
    expect(textOf(outsideDetails(html))).toContain("A small report");
    expect(textOf(outsideDetails(html))).toContain("I have not yet built a report in Power BI.");
  });
  it("U3b: with no closest line there is no toggle", () => {
    const none = draw(createElement(PlanView, { plan: { items: [{ ...item, closest: null }], rejected: 0 }, label: "Advice" }));
    expect(none).not.toContain("<details");
    expect(none).toContain(M.MARKET_NO_CLOSEST);
  });
});

describe("CR-107: the fit check shows its proof, a long line cut", () => {
  const row = (lines: LiveRow["lines"]): LiveRow => ({ id: "R1", group: "must", type: "experience", quote: "Reporting experience", summary: "Reports", status: "met", reason: "", reasonBy: null, rule: null, lines, hints: [] });
  const SHORT = "Built weekly sales reports in Excel and SQL";
  const LONG = `${Array.from({ length: 31 }, (_, i) => `w${String(i).padStart(2, "0")}`).join(" ")}`; // 123 characters
  it("U4a: a line of 120 characters or fewer is whole, with no toggle", () => {
    const html = draw(createElement(LiveRowView, { row: row([{ id: "L3", text: SHORT }]) }));
    expect(textOf(html)).toContain(SHORT);
    expect(html).not.toContain("<details");
  });
  it("U4b: a longer line shows its first words, an ellipsis and 'Show the full line'; the whole line is behind it", () => {
    expect(L.LIVE_SHOW_FULL_LINE).toBe("Show the full line");
    const html = draw(createElement(LiveRowView, { row: row([{ id: "L5", text: LONG }]) }));
    expect(count(html, "<details")).toBe(1);
    expect(html).not.toMatch(/<details[^>]*\sopen/);
    const shown = textOf(outsideDetails(html));
    expect(shown).toContain("L5:");
    expect(shown).toContain(`${LONG.slice(0, 119)}…`);
    expect(shown).not.toContain("w30");
    expect(textOf(html.match(/<details[\s\S]*?<\/details>/)![0])).toContain(LONG);
    expect(textOf(html)).toContain(L.LIVE_SHOW_FULL_LINE);
  });
  it("U4c: the proof is on the page without a click for every requirement that has one: the line number and its first words", () => {
    const html = draw(createElement(LiveRowView, { row: row([{ id: "L3", text: SHORT }, { id: "L5", text: LONG }]) }));
    expect(textOf(outsideDetails(html))).toContain("L3:");
    expect(textOf(outsideDetails(html))).toContain("L5:");
    expect(textOf(outsideDetails(html))).toContain(L.LIVE_CITED);
  });
});
