import { describe, expect, it } from "vitest";
import { checkInterview } from "@/lib/v2/interview/check";
import { hintOf } from "@/lib/v2/interview/hint";
import { planSlots, type PrepTarget } from "@/lib/v2/interview/plan";

// The reviewer's finding on CR-94-B (S06 Q7): "Say <words of the CV line>" is not a hint a person can read. A "Say" hint that goes straight on with a capitalised phrase of its line is written
// "Mention the line: …". No "you" is added. The CV lines here are INVENTED, not the fixtures'. Expected results are worked out by hand.

const DESK = "Office manager with 4 years in a dental practice, moving into bookkeeping";

describe("'Say <CV phrase>' is repaired to 'Mention the line: …'", () => {
  it.each([
    [DESK, `Say ${DESK}`, `Mention the line: ${DESK}`],
    [DESK, `Say ${DESK}.`, `Mention the line: ${DESK}`],
    [DESK, "Say Office manager, then the dental practice", "Mention the line: Office manager, then the dental practice"],
    ["Built Power BI reports for the sales team", "Say Power BI reports for the sales team", "Mention the line: Power BI reports for the sales team"],
    ["Booked rooms in Outlook", "Say Outlook", "Mention the line: Outlook"],
    ["Tools: C++ Builder, Git", "Say C++ Builder", "Mention the line: C++ Builder"],
  ])("from %j, %j becomes %j", (line, say, expected) => {
    expect(hintOf(say, line, "")).toBe(expected);
  });

  it("the repaired hint is what the screen gets, and it is not counted as left out", () => {
    const target: PrepTarget = { id: "R1", group: "must", status: "met", quote: "Office work", summary: "Office work" };
    const out = checkInterview({ items: [{ slot: "Q1", question: "How would you describe this work?", outline: [{ line: "L1", quote: "Office manager", say: `Say ${DESK}` }] }] }, planSlots([target]), [{ id: "L1", text: DESK }], "Bookkeeper");
    expect([out.items[0].outline.map((l) => l.say), out.rejected]).toEqual([[`Mention the line: ${DESK}`], 0]);
  });

  it("a long line that was short enough to show is still shown: the longer opening does not count against it", () => {
    const long = `Office manager ${"and the weekly rota ".repeat(9)}`.trim(); // 14 + 9 × 20 = 194 characters; "Say " makes 198, under the 200 a hint may have
    expect(long).toHaveLength(194);
    expect(hintOf(`Say ${long}`, long, "")).toBe(`Mention the line: ${long}`);
  });
});

describe("what is left as it is", () => {
  it.each([
    ["Tools: Excel, Word, Outlook", "Say the tools: Excel, Word, Outlook"], // "Say the …" is English
    ["Built a booking app used by 30 people", "Say the booking app was used by 30 people"],
    ["Used Excel for the rota", "Say Excel was used"], // a capital first word, but "Excel was" is not on the line
    ["Ran a booking desk", "Say Booking desk"], // the line has "booking desk": not the same phrase, capital and all
    ["Wrote the rota in Excel", "Describe the rota in Excel"],
  ])("from %j, %j", (line, say) => {
    expect(hintOf(say, line, "")).toBe(say);
  });

  it("a hint that claims more than its line is still dropped, not repaired", () => {
    expect(hintOf("Say Office manager for 9 people", DESK, "")).toBeNull();
  });
});
