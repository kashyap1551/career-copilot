import { describe, expect, it } from "vitest";
import { cvReadSchemaC, cvReadSchema } from "@/lib/v2/schemas";
import { CV_INSTRUCTIONS, instructionsHash } from "@/lib/v2/prompts";
import { instructionsHashB } from "@/lib/v2/promptsB";
import { CV_INSTRUCTIONS_C, cvInstructionsHashC } from "@/lib/v2/promptsC";

// CR-45c part C.1: the CV prompt of CV-2 is the first text with one rule changed. The first texts and the Day 0B hash do not move (Day 0B goes on with the answers it saved).
describe("CR-45c the CV prompt of CV-2", () => {
  it("C1: the first prompts and the Day 0B prompts are untouched", () => {
    expect(instructionsHash()).toBe("fddb66ae19");
    expect(instructionsHashB()).toBe("005a88c15d");
  });

  it("C2: the new text names the rule: each skill its own item, a level in its own field", () => {
    expect(CV_INSTRUCTIONS_C).toContain("Each skill or tool is its own item");
    expect(CV_INSTRUCTIONS_C).toContain("A level goes in the level field, not in the name");
    expect(CV_INSTRUCTIONS_C).not.toBe(CV_INSTRUCTIONS);
  });

  it("C3: everything else of the first text stays, line for line", () => {
    const rest = (t: string) => t.split("\n").filter((l) => !/skill|level|Excel, tool/i.test(l)).join("\n");
    expect(rest(CV_INSTRUCTIONS_C)).toBe(rest(CV_INSTRUCTIONS));
  });

  it("C4: its hash is pinned: a changed text fails here until the plan says why", () => {
    expect(cvInstructionsHashC()).toBe("e514ead2ab");
  });

  it("C5: the answer of CV-2 has a level for every skill (null if none); the answer of Day 0 does not", () => {
    const base = { location: null, languages: [], education: [], experience: [], projects: [] };
    expect(cvReadSchemaC.safeParse({ ...base, skills: [{ name: "SQL", group: "tool", level: "basics", lines: ["L3"] }] }).success).toBe(true);
    expect(cvReadSchemaC.safeParse({ ...base, skills: [{ name: "SQL", group: "tool", level: null, lines: ["L3"] }] }).success).toBe(true);
    expect(cvReadSchemaC.safeParse({ ...base, skills: [{ name: "SQL", group: "tool", lines: ["L3"] }] }).success).toBe(false);
    expect(cvReadSchema.safeParse({ ...base, skills: [{ name: "SQL", group: "tool", lines: ["L3"] }] }).success).toBe(true);
  });
});
