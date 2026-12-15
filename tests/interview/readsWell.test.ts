import { describe, expect, it } from "vitest";
import { checkInterview } from "@/lib/v2/interview/check";
import { hintOf } from "@/lib/v2/interview/hint";
import { INTERVIEW_INSTRUCTIONS, planSlots, type PrepTarget } from "@/lib/v2/interview/plan";

// CR-93: hints that read well. A past-tense verb straight after "Describe" is turned into its -ing form, and so is a second one joined to it. The openings are the reviewer's (by pair and question in
// docs/rounds/CR-93.md); the CV lines beside them are INVENTED here, not the fixtures'. Expected results are worked out by hand.

describe("CR-93: 'Describe wrote …' is repaired", () => {
  it.each([
    ["Wrote SQL queries on the orders table", "Describe wrote SQL queries on the orders table", "Describe writing SQL queries on the orders table"],
    ["Automated the invoice export in Python", "Describe automated the invoice export in Python", "Describe automating the invoice export in Python"],
    ["Side project: built and shipped a booking app", "Describe built and shipped a booking app", "Describe building and shipping a booking app"],
    ["Ran 6 user surveys and wrote up the findings", "Describe ran 6 user surveys and wrote up the findings", "Describe running 6 user surveys and writing up the findings"],
    ["Planned the weekly rota", "Describe planned the weekly rota", "Describe planning the weekly rota"],
    ["Tidied the shared folder, then documented it", "Describe tidied the shared folder, then documented it", "Describe tidying the shared folder, then documenting it"],
    ["Written reports for the board", "Describe wrote reports for the board", "Describe writing reports for the board"],
    ["Used Excel for the budget", "Describe Used Excel for the budget", "Describe using Excel for the budget"],
    ["Wrote tests, fixed bugs and documented them", "Describe wrote tests, fixed bugs and documented them", "Describe writing tests, fixing bugs and documenting them"],
    ["Automated the price list and cut errors by half", "Describe automated the price list and cut errors by half", "Describe automating the price list and cutting errors by half"],
    ["Built a tracker app, used by 40 people", "Describe built a tracker app, used by 40 people", "Describe building a tracker app, used by 40 people"],
  ])("from %j, %j becomes %j", (line, say, expected) => {
    expect(hintOf(say, line, "")).toBe(expected);
  });

  it("a past-tense helper that has no -ing form to stand in for it is dropped", () => {
    expect(hintOf("Describe was responsible for the export", "Was responsible for the export", "")).toBeNull();
    expect(hintOf("Describe had written the export", "Had written the export", "")).toBeNull();
  });

  it("the repaired hint is what the screen gets, and it is not counted as left out", () => {
    const target: PrepTarget = { id: "R1", group: "must", status: "met", quote: "SQL", summary: "SQL" };
    const line = "Wrote SQL queries on the orders table";
    const out = checkInterview({ items: [{ slot: "Q1", question: "How would you describe this work?", outline: [{ line: "L1", quote: "SQL queries", say: "Describe wrote SQL queries." }] }] }, planSlots([target]), [{ id: "L1", text: line }], "Analyst");
    expect([out.items[0].outline.map((l) => l.say), out.rejected]).toEqual([["Describe writing SQL queries"], 0]);
  });

  it("a repaired hint still has to pass the claim rule", () => {
    expect(hintOf("Describe wrote SQL queries for the team", "Wrote SQL queries", "")).toBeNull();
  });
});

describe("CR-93: what is left as it is", () => {
  it.each([
    ["Wrote SQL queries on the orders table", "Describe the SQL queries on the orders table"],
    ["Ran the weekly review meeting", "Describe running the weekly review meeting"],
    ["Wrote automated tests for the export", "Describe automated tests for the export"],
    ["Kept a shared calendar", "Describe the shared calendar kept"],
    ["Labelled red bins", "Describe red bins"],
    ["Fixed bugs as a software intern", "If asked how the order was decided, say how you would decide"],
    ["Bed planning for the ward", "Describe bed planning for the ward"], // a short word ending in "ed" is no past tense
    ["Shed repairs for the depot", "Describe shed repairs for the depot"],
  ])("from %j, %j", (line, say) => {
    expect(hintOf(say, line, "")).toBe(say);
  });
  it("a participle after a comma is not a second verb", () => {
    expect(hintOf("Describe built an app, based in Python", "Built an app, based in Python", "")).toBe("Describe building an app, based in Python");
  });
});

describe("CR-93: the instruction", () => {
  it("N1: asks for a noun phrase after Describe, and for a Name hint that says why, in at most 12 words from the line", () => {
    for (const words of ['After "Describe", write a noun phrase', "never a past-tense verb", "Describe the SQL queries on the sales database", 'A "Name …" hint', "why it matters for the requirement", "at most 12 words"]) {
      expect(INTERVIEW_INSTRUCTIONS).toContain(words);
    }
  });
  it("N2: its own example of a Name hint passes the check, on a line it could come from", () => {
    const say = "Name the booking app, for the Python course project";
    expect(INTERVIEW_INSTRUCTIONS).toContain(say);
    expect(say.split(" ").length).toBeLessThanOrEqual(12);
    expect(hintOf(say, "Built a booking app in Python for a course project", "")).toBe(say);
  });
});
