import { describe, expect, it } from "vitest";
import { agreesOld, agreesRule2, scoreLabels } from "@/scripts/market/skillScore";

// CR-88: the skill-name check's rule 2 (docs/DECISIONS.md, 2026-12-13), worked by hand from the written rule before the code. Invented requirements.

const req = (summary: string, quote = summary) => ({ summary, quote });

describe("CR-88 N: the skill-name check", () => {
  it("N1: the old rule: the same name, ignoring capitals and spaces; no skill only with no skill", () => {
    expect(agreesOld("Power BI", "powerbi")).toBe(true);
    expect(agreesOld("", null)).toBe(true);
    expect(agreesOld("SQL", "Excel")).toBe(false);
    expect(agreesOld("SQL", null)).toBe(false);
    expect(agreesOld("", "SQL")).toBe(false);
  });
  it.each([
    ["Data visualisation", "Tableau"],
    ["Data visualisation", "Power BI"],
    ["Data visualisation", "Looker"],
    ["Microsoft Office", "PowerPoint"],
    ["Microsoft Office", "Excel"],
    ["Xactly", "Xactly Connect development"],
    ["Xactly", "Xactly Extend development"],
    ["Xactly", "Xactly Incent certification"],
    ["GPU clusters", "GPU cluster operations"],
    ["Payments", "Payments and settlements"],
  ])("N2: the same-thing list: where the owner said %s, %s counts", (mine, said) => {
    expect(agreesRule2(mine, said, req("an invented requirement"))).toBe(true);
    expect(agreesOld(mine, said)).toBe(false);
  });
  it("N3: the list goes one way only", () => {
    expect(agreesRule2("Tableau", "Data visualisation", req("an invented requirement"))).toBe(false);
    expect(agreesRule2("Excel", "Microsoft Office", req("an invented requirement"))).toBe(false);
  });
  it("N4: a requirement whose words name both skills accepts either", () => {
    expect(agreesRule2("Docker", "Linux", req("Linux and Docker on our servers"))).toBe(true);
    expect(agreesRule2("Italian", "English", req("fluent Italian", "You speak Italian and English fluently"))).toBe(true);
    expect(agreesRule2("C#", "C++", req("C++ or C# in production"))).toBe(true);
  });
  it("N5: not when the words name only one of them, or one only inside another word", () => {
    expect(agreesRule2("Italian", "English", req("fluent Italian"))).toBe(false);
    expect(agreesRule2("Java", "JavaScript", req("JavaScript in the browser"))).toBe(false);
    expect(agreesRule2("R", "SQL", req("Our SQL reports"))).toBe(false);
    // one name inside the other is one skill, unless the shorter one is also there on its own
    expect(agreesRule2("Sales planning", "Sales", req("3 years of sales planning"))).toBe(false);
    expect(agreesRule2("Sales", "Sales planning", req("3 years of sales planning"))).toBe(false);
    expect(agreesRule2("Sales planning", "Sales", req("Sales and sales planning"))).toBe(true);
  });
  it("N6: no skill agrees only with no skill, whatever the words say", () => {
    expect(agreesRule2("", "SQL", req("SQL and nothing else"))).toBe(false);
    expect(agreesRule2("SQL", null, req("SQL and nothing else"))).toBe(false);
    expect(agreesRule2("", null, req("anything"))).toBe(true);
  });
  it("N7: both numbers over the labelled rows; a row without a label is not counted; names are tidied as the app tidies them", () => {
    const items = [
      { key: "s2-01:R1", summary: "SQL", quote: "SQL" },
      { key: "s2-01:R2", summary: "charts", quote: "charts in Tableau" },
      { key: "s2-01:R3", summary: "planning", quote: "planning" },
      { key: "s2-01:R4", summary: "not labelled", quote: "not labelled" },
    ];
    const mine = { "s2-01:R1": "SQL", "s2-01:R2": "Data visualisation", "s2-01:R3": "Forecasting" };
    const said = [" sql ", "Tableau", "Budgeting", "Excel"];
    expect(scoreLabels(items, mine, said)).toEqual({
      labelled: 3,
      old: 1,
      rule2: 2,
      rows: [
        { key: "s2-01:R1", mine: "SQL", said: "SQL", old: true, rule2: true },
        { key: "s2-01:R2", mine: "Data visualisation", said: "Tableau", old: false, rule2: true },
        { key: "s2-01:R3", mine: "Forecasting", said: "Budgeting", old: false, rule2: false },
      ],
    });
  });
});
