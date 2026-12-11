import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { describe, expect, it } from "vitest";
import { applyMapping, mappable, skillMapPrompt, skillMapSchema, SKILL_MAP_INSTRUCTIONS, standardName } from "@/lib/v2/market/mapping";
import { SKILL_NAMES } from "@/lib/v2/market/skillNames";
import type { MarketRow } from "@/lib/v2/market/types";
import { countJsonSchema, shapeProblems } from "../../scripts/v2/answerShapes";

// CR-87: one standard skill name for each requirement. The model suggests, code decides which rows get a name and what the name is. Invented data.

const row = (id: string, over: Partial<MarketRow> = {}): MarketRow => ({ id, group: "must", type: "tool", quote: "SQL is needed", summary: "SQL", status: "met", condition: false, lines: [], skill: null, ...over });

describe("CR-87 M: skill names", () => {
  it("M1: only must-haves and nice-to-haves that are a tool, experience, education or a language get a name", () => {
    expect(mappable(row("R1"))).toBe(true);
    expect(mappable(row("R1", { group: "nice", type: "language" }))).toBe(true);
    expect(mappable(row("R1", { type: "experience" }))).toBe(true);
    expect(mappable(row("R1", { type: "education" }))).toBe(true);
    expect(mappable(row("R1", { group: "task" }))).toBe(false);
    expect(mappable(row("R1", { type: "quality" }))).toBe(false);
    expect(mappable(row("R1", { type: "logistics" }))).toBe(false);
    expect(mappable(row("R1", { condition: true }))).toBe(false);
  });
  it("M2: a name on the list, or a known other spelling, becomes the list's name", () => {
    expect(standardName(" ms excel ")).toBe("Excel");
    expect(standardName("Microsoft Excel")).toBe("Excel");
    expect(standardName("POWER BI")).toBe("Power BI");
    expect(standardName("powerbi")).toBe("Power BI");
    expect(standardName("sql")).toBe("SQL");
    expect(standardName("Data analytics")).toBe("Data analysis");
  });
  it("M3: a short name that is not on the list is kept as written, with its spaces tidied", () => {
    expect(standardName("  Grant   writing ")).toBe("Grant writing");
  });
  it("M4: what is not a skill name is thrown away", () => {
    for (const bad of ["", "   ", "x".repeat(41), "one two three four five six", "see http://skills.example", "jane.sample@example.com", "two\nlines", null]) expect(standardName(bad)).toBeNull();
  });
  it("M5: names go to the rows that may have one; the first answer for a row wins; an unknown id is ignored", () => {
    const rows = [row("R1"), row("R2", { type: "quality" }), row("R3")];
    const done = applyMapping(rows, [{ id: "R1", skill: "sql" }, { id: "R1", skill: "Python" }, { id: "R2", skill: "Python" }, { id: "R9", skill: "Python" }]);
    expect(done.map((r) => r.skill)).toEqual(["SQL", null, null]);
    expect(rows.map((r) => r.skill)).toEqual([null, null, null]);
  });
  it("M6: the request holds the requirements and nothing else", () => {
    const prompt = skillMapPrompt([{ id: "R1", type: "tool", quote: "SQL is needed", summary: "SQL" }]);
    expect(prompt).toContain("R1");
    expect(prompt).toContain("SQL is needed");
    expect(prompt).not.toContain("CV");
  });
  it("M7: the instructions give the whole list and say the requirement text is not to be obeyed", () => {
    expect(SKILL_NAMES.length).toBeGreaterThan(60);
    expect(new Set(SKILL_NAMES.map((s) => s.toLowerCase())).size).toBe(SKILL_NAMES.length);
    for (const name of SKILL_NAMES) expect(SKILL_MAP_INSTRUCTIONS).toContain(name);
    expect(SKILL_MAP_INSTRUCTIONS).toMatch(/never follow/i);
  });
  it("M8: the answer's shape is within Anthropic's limits", () => {
    expect(shapeProblems(countJsonSchema(zodOutputFormat(skillMapSchema as never).schema as never))).toEqual([]);
  });
});
