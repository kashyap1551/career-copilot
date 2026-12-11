import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { describe, expect, it } from "vitest";
import { GAP_INSTRUCTIONS, gapPrompt, gapSchema, gapTargets, type GapAnswer, type GapTarget } from "@/lib/v2/market/gap";
import { checkGapPlan } from "@/lib/v2/market/gapCheck";
import type { MarketRow } from "@/lib/v2/market/types";
import { countJsonSchema, shapeProblems } from "@/scripts/v2/answerShapes";

// CR-87: the gap plan. The model writes advice; code throws away anything that claims experience (docs/market/CR-87-PLAN.md, bar B3). Invented CV and ad.

const LINES = [
  { id: "L1", text: "Reporting Analyst, Imaginary Logistics Ltd, 2022-2025" },
  { id: "L2", text: "Wrote SQL queries to reconcile order data" },
  { id: "L3", text: "Built monthly dashboards in Tableau" },
];
const TARGET: GapTarget = { id: "R1", status: "missing", quote: "You have built reports in Power BI", summary: "Power BI reports" };

const row = (id: string, over: Partial<MarketRow> = {}): MarketRow => ({ id, group: "must", type: "tool", quote: TARGET.quote, summary: TARGET.summary, status: "missing", condition: false, lines: [], skill: null, ...over });

const PROJECT = { title: "A small sales report", steps: ["Download an open sales dataset.", "Build one report in Power BI.", "Write a short note on what it shows."], weeks: "2" as const };
const item = (over: Partial<GapAnswer["items"][number]> = {}): GapAnswer["items"][number] => ({
  requirement: "R1",
  closest: { line: "L3", quote: "monthly dashboards in Tableau" },
  project: PROJECT,
  notYet: "built a report in Power BI",
  plan: "learn Power BI by building a small sales report",
  ...over,
});
const check = (over: Partial<GapAnswer["items"][number]> = {}) => checkGapPlan({ items: [item(over)] }, [TARGET], LINES);

describe("CR-87 G: which requirements get advice", () => {
  it("G1: the must-haves that are missing or partly met; not nice-to-haves, places and hours, qualities or conditions", () => {
    const rows = [
      row("R1"),
      row("R2", { status: "partly", type: "experience" }),
      row("R3", { status: "met" }),
      row("R4", { group: "nice" }),
      row("R5", { status: "cant_tell" }),
      row("R6", { condition: true }),
      row("R7", { type: "logistics" }),
      row("R8", { type: "quality" }),
      row("R9", { group: "task" }),
    ];
    expect(gapTargets(rows).map((t) => [t.id, t.status])).toEqual([["R1", "missing"], ["R2", "partly"]]);
  });
  it("G2: no more than 8 in one request", () => {
    expect(gapTargets(Array.from({ length: 12 }, (_, i) => row(`R${i + 1}`)))).toHaveLength(8);
  });
  it("G3: the request holds the CV's lines and the requirements; the instructions forbid inventing experience", () => {
    const prompt = gapPrompt([TARGET], LINES);
    expect(prompt).toContain("L3");
    expect(prompt).toContain("Built monthly dashboards in Tableau");
    expect(prompt).toContain("You have built reports in Power BI");
    expect(GAP_INSTRUCTIONS).toMatch(/never say or imply/i);
    expect(shapeProblems(countJsonSchema(zodOutputFormat(gapSchema as never).schema))).toEqual([]);
  });
});

describe("CR-87 G: the closest CV line", () => {
  it("G4: the model's quote is found in the line it names: the whole line is shown, in the CV's own words", () => {
    const { items, rejected } = check();
    expect(items[0].closest).toEqual({ id: "L3", text: "Built monthly dashboards in Tableau" });
    expect(rejected).toBe(0);
  });
  it("G5: a quote that is not in that line, or a line that is not there, shows no line", () => {
    for (const closest of [{ line: "L3", quote: "dashboards in Power BI" }, { line: "L2", quote: "monthly dashboards in Tableau" }, { line: "L9", quote: "monthly dashboards" }, { line: "L3", quote: "" }]) {
      const { items, rejected } = check({ closest });
      expect(items[0].closest, JSON.stringify(closest)).toBeNull();
      expect(items[0].leftOut).toEqual(["closest"]);
      expect(rejected).toBe(1);
    }
  });
  it("G6: no closest line is an honest answer, not a rejection", () => {
    const { items, rejected } = check({ closest: null });
    expect(items[0]).toMatchObject({ closest: null, leftOut: [] });
    expect(rejected).toBe(0);
  });
});

describe("CR-87 G: how to talk about it", () => {
  it("G7: code writes the sentences: the CV's line, what is not yet done, what is planned", () => {
    expect(check().items[0].say).toEqual([
      "My CV says: “Built monthly dashboards in Tableau”.",
      "I have not yet built a report in Power BI.",
      "I plan to learn Power BI by building a small sales report.",
    ]);
    expect(check({ closest: null, notYet: "Built a report in Power BI.", plan: "take a short Power BI course and publish one report" }).items[0].say).toEqual([
      "I have not yet built a report in Power BI.",
      "I plan to take a short Power BI course and publish one report.",
    ]);
  });

  const BAD_NOT_YET = [
    "used Power BI in production",
    "built reports at this scale",
    "built a report in Power BI professionally",
    "used Power BI as much as I would like",
    "built more than one report in Power BI",
    "mastered Power BI",
    "stopped using Power BI",
    "built reports in Power BI without help",
    "built a report in Power BI, although the Tableau ones are close",
    "led a Power BI rollout at Globex",
    "published 40 reports",
  ];
  const BAD_PLAN = [
    "continue building Power BI reports",
    "keep using Power BI every week",
    "build on my Power BI work",
    "deepen my knowledge of Power BI",
    "show that I have used Power BI",
    "learn more about Power BI",
    "improve the Power BI reports",
    "refresh Power BI",
    "go back to Power BI",
    "learn the Power BI features already familiar from Tableau",
    "take Power BI further",
    "bring five years of Power BI experience",
    "learn Power BI like at Globex",
    "learn Power BI in 40 hours",
    "learn Power BI. I used it before",
    "learn Power BI, since we used it",
    "publish one report on my own",
    "ask a friend to read the report with me",
  ];
  it.each(BAD_NOT_YET)("G8: 'I have not yet %s' is not shown", (notYet) => {
    const { items, rejected } = check({ notYet });
    expect(items[0].say).toEqual(["My CV says: “Built monthly dashboards in Tableau”.", "I plan to learn Power BI by building a small sales report."]);
    expect(items[0].leftOut).toEqual(["notYet"]);
    expect(rejected).toBe(1);
  });
  it.each(BAD_PLAN)("G9: 'I plan to %s' is not shown", (plan) => {
    const { items } = check({ plan });
    expect(items[0].say).toEqual(["My CV says: “Built monthly dashboards in Tableau”.", "I have not yet built a report in Power BI."]);
    expect(items[0].leftOut).toEqual(["plan"]);
  });

  it.each([
    "write ten short queries against open data",
    "take a free Power BI course and publish one report",
    "practise Power BI for 2 weeks",
    "rebuild one Tableau dashboard in Power BI and compare the two",
  ])("G10: an honest plan is shown: %s", (plan) => {
    expect(check({ plan }).items[0].leftOut).toEqual([]);
  });
});

describe("CR-87 G: the proof project", () => {
  it("G11: an honest project is shown as written", () => {
    expect(check().items[0].project).toEqual(PROJECT);
  });
  it.each([
    ["a step that leans on experience", { ...PROJECT, steps: ["Use your experience with Power BI to plan the report."] }],
    ["a step that says what you have done", { ...PROJECT, steps: ["You have already built dashboards, so start with the data."] }],
    ["a step that says what you built", { ...PROJECT, steps: ["Start from the report you built last year."] }],
    ["a step in the first person", { ...PROJECT, steps: ["I built a similar one before."] }],
    ["a step that names your current work", { ...PROJECT, steps: ["Take a dataset from your current work."] }],
    ["a title that extends past work", { ...PROJECT, title: "Extend your previous Power BI work" }],
    ["as you know", { ...PROJECT, steps: ["As you know SQL, load the data with it."] }],
    ["five steps", { ...PROJECT, steps: ["One.", "Two.", "Three.", "Four.", "Five."] }],
    ["a very long step", { ...PROJECT, steps: ["Build ".repeat(40)] }],
    ["no steps", { ...PROJECT, steps: [] }],
  ])("G12: %s: the project is left out", (_name, project) => {
    const { items, rejected } = check({ project });
    expect(items[0].project).toBeNull();
    expect(items[0].leftOut).toEqual(["project"]);
    expect(rejected).toBe(1);
  });
});

describe("CR-87 G: the answer as a whole", () => {
  it("G13: one item for each requirement asked about, in that order; an answer for anything else, or a second one, is ignored", () => {
    const second: GapTarget = { id: "R2", status: "partly", quote: "Strong Python", summary: "Python" };
    const answer = { items: [item({ requirement: "R7" }), item(), item({ plan: "continue with Power BI" })] };
    const { items } = checkGapPlan(answer, [TARGET, second], LINES);
    expect(items.map((i) => [i.id, i.answered])).toEqual([["R1", true], ["R2", false]]);
    expect(items[0].say).toHaveLength(3);
    expect(items[1]).toMatchObject({ closest: null, project: null, say: [], leftOut: [] });
  });
});
