import { describe, expect, it } from "vitest";
import { hintOf } from "@/lib/v2/interview/hint";
import { wordsOf } from "@/lib/v2/market/gapCheck";

// CR-115, part 2: a hint that quotes only part of a CV line can start with, or end on, a word like "it" that has nothing to point at when read alone (CR-105b's rating, H3: "Talk about how you wrote a
// one-page brief for it first": "it" is the shift-swap tool, which the hint does not name). Code finds a leading or dangling it / this / them (and "that" where it stands for a thing) in what the hint quotes
// from its line and, when it finds one, writes the hint again from the CV line's own clause (or the whole line): the words are the CV's, so no claim is added. No AI instruction text changes.
// Written BEFORE the code. The lines are invented (H3 is fixtures/hard-cases/pairs.ts; the others are made up here). Expected texts are worked out by hand.

const REQ = "Experience writing user stories or product requirements";
const H3_L7 = "Talked to customers every day and ran a monthly customer panel to hear what they wanted Built a shift-swap tool for 40 staff in Airtable and wrote a one-page brief for it first";

describe("CR-115: a hint with a pronoun that points at nothing is written again from the line", () => {
  it("P1: H3's hint is written from the clause of the line that holds its subject", () => {
    expect(hintOf("Talk about how you wrote a one-page brief for it first", H3_L7, REQ)).toBe(
      "Talk about how you built a shift-swap tool for 40 staff in Airtable and wrote a one-page brief for it first",
    );
  });
  it("P2: a hint that starts with the pronoun: the whole line is named, because its clause starts with the pronoun too", () => {
    const line = "Cut reporting time by 3 hours a week with a new dashboard. It was used by 12 managers.";
    expect(hintOf("Say it was used by 12 managers", line, REQ)).toBe("Mention the line: Cut reporting time by 3 hours a week with a new dashboard. It was used by 12 managers");
  });
  it("P3: 'them' with its people earlier on the line: the clause is the whole line", () => {
    const line = "Interviewed 12 users and presented the findings to them weekly";
    expect(hintOf("Talk about how you presented the findings to them weekly", line, REQ)).toBe("Talk about how you interviewed 12 users and presented the findings to them weekly");
  });
  it("P4: the subject is in the line's other sentence: the whole line", () => {
    const line = "Built a shift-swap tool for 40 staff in Airtable. Wrote a one-page brief for it first.";
    expect(hintOf("Talk about how you wrote a one-page brief for it first", line, REQ)).toBe("Talk about how you built a shift-swap tool for 40 staff in Airtable. Wrote a one-page brief for it first");
  });
  it("P5: the clause stops where the next one starts", () => {
    const line = "Built a shift-swap tool for 40 staff and wrote a one-page brief for it first Led a pilot with 6 shops";
    expect(hintOf("Talk about how you wrote a one-page brief for it first", line, REQ)).toBe("Talk about how you built a shift-swap tool for 40 staff and wrote a one-page brief for it first");
  });
  it("P6: a clause that does not start with a verb is named as the line: 'Mention the line: …'", () => {
    const line = "Weekly sales report for three shops, read by the owners and used by them every Monday";
    expect(hintOf("Talk about how you read by the owners and used by them every Monday", line, REQ)).toBe("Mention the line: Weekly sales report for three shops, read by the owners and used by them every Monday");
    expect(hintOf("Say used by them every Monday", line, REQ)).toBe("Mention the line: Weekly sales report for three shops, read by the owners and used by them every Monday");
  });
  it("P7: too long once the whole line is used: the hint is dropped, not shown with a pronoun that points at nothing", () => {
    const line =
      "Built a shift-swap tool for 40 staff in Airtable and wrote a one-page brief for it first and trained every shift lead on it over several weeks with weekly check-ins and a short handbook that explained each step to all of the new starters across the shops";
    expect(line.length).toBeGreaterThan(200);
    expect(hintOf("Talk about how you wrote a one-page brief for it first", line, REQ)).toBeNull();
  });
  it("P8: nothing is added: every word of what comes out is a word of the line or an opener", () => {
    const out = hintOf("Talk about how you wrote a one-page brief for it first", H3_L7, REQ)!;
    const line = new Set(wordsOf(H3_L7).map((w) => w.toLowerCase()));
    const openers = new Set(wordsOf("Talk about how you").map((w) => w.toLowerCase()));
    expect(wordsOf(out).map((w) => w.toLowerCase()).filter((w) => !line.has(w) && !openers.has(w))).toEqual([]);
  });
  it("P9: the new hint stands as it is when it is checked again", () => {
    const out = hintOf("Talk about how you wrote a one-page brief for it first", H3_L7, REQ)!;
    expect(hintOf(out, H3_L7, REQ)).toBe(out);
  });
});

describe("CR-115: a hint without such a pronoun is left alone", () => {
  it.each([
    ["Talk about how you planned the weekly shifts", "Led a team of 18 and planned the weekly shifts"],
    ["Talk about how you built a tool that tracks shifts", "Built a tool that tracks shifts for 40 staff"],
    ["Talk about how you presented the findings to the team", "Interviewed 12 users and presented the findings to the team weekly"],
    ["Say Weekly sales report for three shops", "Weekly sales report for three shops, read by the owners"],
  ])("U%#: %s", (hint, line) => {
    const out = hintOf(hint, line, REQ);
    expect(out === hint || out === `Mention the line: ${hint.slice(4)}`).toBe(true);
  });
  it("U6: a hint that already holds the whole clause is left alone: what 'it' stands for is inside it (CR-93's own cases pass this way)", () => {
    const line = "Tidied the shared folder, then documented it";
    expect(hintOf("Talk about how you tidied the shared folder, then documented it", line, REQ)).toBe("Talk about how you tidied the shared folder, then documented it");
    expect(hintOf("Describe tidied the shared folder, then documented it", line, REQ)).toBe("Describe tidying the shared folder, then documenting it");
  });
  it("B1: a line with a bullet mark (N1 L11 of the CR-110 run): the clause starts after the mark, and the mark is not part of the hint", () => {
    const line = "- Designed an onboarding course for new volunteers of a food bank in Articulate Storyline, and tested it with six volunteers";
    const want = "Talk about how you designed an onboarding course for new volunteers of a food bank in Articulate Storyline, and tested it with six volunteers";
    expect(hintOf("Talk about how you tested it with six volunteers", line, REQ)).toBe(want);
    expect(hintOf("Explain how you tested it with six volunteers", line, REQ)).toBe(want);
    expect(hintOf(want, line, REQ)).toBe(want);
  });
  it("B2: a bullet before a clause that starts with the pronoun: the whole line, without the mark", () => {
    const line = "- Cut reporting time by 3 hours a week with a new dashboard. It was used by 12 managers.";
    expect(hintOf("Say it was used by 12 managers", line, REQ)).toBe("Mention the line: Cut reporting time by 3 hours a week with a new dashboard. It was used by 12 managers");
  });
  it("U5: a refused hint stays refused, with or without a pronoun", () => {
    expect(hintOf("Talk about how you built a dashboard and sold it to the board", H3_L7, REQ)).toBeNull();
    expect(hintOf("Talk about how you wrote a one-page brief for it first and led 20 people", H3_L7, REQ)).toBeNull();
  });
});
