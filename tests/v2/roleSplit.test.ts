import { describe, expect, it } from "vitest";
import { logicalLines } from "@/lib/v2/logicalLines";

// CR-115, part 1: the page's line maker joined two full-width CV lines and then a role line into one (H3, the career changer of the CR-105b run, line 7: "...wrote a one-page brief for it first Deputy Manager,
// Greenfield Grocers, 2014 - 2017"). The full-width rule (CR-45) takes a line that runs to the width of the CV and stops without a full stop for a wrapped one. It may not take a line that starts a new role
// (a title, a place, and a span of years) for the rest of the line above. Written BEFORE the code changed. Only the width rule is changed: the CR-44 lines (`byWidth: false`) are the same as before.
// The CV text below is H3's own (invented, fixtures/hard-cases/pairs.ts).

const H3 = [
  "Jane Sample",
  "Store manager moving into product work",
  "[email removed] | [phone removed]",
  "Experience",
  "Store Manager, Greenfield Grocers, 2017 - 2025",
  "Led a team of 18 and planned the weekly shifts",
  "Talked to customers every day and ran a monthly customer panel to hear what they wanted",
  "Built a shift-swap tool for 40 staff in Airtable and wrote a one-page brief for it first",
  "Deputy Manager, Greenfield Grocers, 2014 - 2017",
  "Education",
  "BA Geography, University of Northfield, 2013",
  "Product Management Certificate (online), 2025",
  "Skills",
  "Excel, Airtable, Trello",
].join("\n");

const view = (text: string, byWidth = true) => logicalLines(text, { byWidth }).lines.map((l) => [l.id, l.from.join("+"), l.text]);

describe("CR-115: a new role starts a new line, even under a full-width line", () => {
  it("R1: H3's three lines 7, 8 and 9: the role line is a line of its own (it was joined to the line above)", () => {
    const lines = logicalLines(H3).lines;
    const role = lines.find((l) => l.text.startsWith("Deputy Manager"))!;
    expect(role.text).toBe("Deputy Manager, Greenfield Grocers, 2014 - 2017");
    expect(role.from).toEqual([9]);
    // nothing of the old line 7 is lost. CR-146 (28 Dec, the morning's plan, this pair only): the two duties above are two lines now, because the second begins with a verb of doing
    const above = lines.filter((l) => l.from.includes(7) || l.from.includes(8));
    expect(above.map((l) => [l.from, l.text])).toEqual([
      [[7], "Talked to customers every day and ran a monthly customer panel to hear what they wanted"],
      [[8], "Built a shift-swap tool for 40 staff in Airtable and wrote a one-page brief for it first"],
    ]);
  });
  it("R2: the numbers of H3 after it: L7 and L8 are the two duties, L9 the role, then Education, the degree, the certificate, Skills, the skills line", () => {
    expect(view(H3).slice(6)).toEqual([
      ["L7", "7", "Talked to customers every day and ran a monthly customer panel to hear what they wanted"],
      ["L8", "8", "Built a shift-swap tool for 40 staff in Airtable and wrote a one-page brief for it first"],
      ["L9", "9", "Deputy Manager, Greenfield Grocers, 2014 - 2017"],
      ["L10", "10", "Education"],
      ["L11", "11", "BA Geography, University of Northfield, 2013"],
      ["L12", "12", "Product Management Certificate (online), 2025"],
      ["L13", "13", "Skills"],
      ["L14", "14", "Excel, Airtable, Trello"],
    ]);
  });
  it("R3: the CR-44 lines (byWidth off) are the same as before: the width rule is the only one changed", () => {
    const old = view(H3, false);
    expect(old).toHaveLength(14); // every physical line stands alone: no other rule joins anything in this CV
  });
  it.each([
    "Deputy Manager, Greenfield Grocers, 2014 - 2017",
    "Deputy Manager | Greenfield Grocers | 2014–2017",
    "Deputy Manager, Greenfield Grocers, Jan 2014 - Mar 2017",
    "Teamleiter, Muster GmbH, 03/2014 - heute",
    "Analyst, Example Ltd, 2021 - Present",
    "Deputy Manager (Greenfield Grocers) 2014 - 2017",
  ])("R4: %s starts a new line under a full-width line", (role) => {
    const above = "Built a shift-swap tool for 40 staff in Airtable and wrote a one-page brief for it first";
    const text = ["Experience", above, "Talked to customers every day and ran a monthly customer panel to hear what they wanted", role].join("\n");
    const lines = logicalLines(text).lines;
    expect(lines.at(-1)!.text).toBe(role);
    expect(lines.at(-1)!.from).toEqual([4]);
  });
  it("R5: a wrapped line is still joined: the next line starts with a capital word and holds no span of years", () => {
    const text = ["Experience", "Wrote the weekly sales report for three shops in SQL and presented it to the owners with Claude", "Code, every Monday morning in the shop"].join("\n");
    expect(logicalLines(text).lines.map((l) => l.from)).toEqual([[1], [2, 3]]);
  });
  it("R6: a year inside a sentence is not a role: the line that holds one but no span of years is still joined", () => {
    const text = ["Experience", "Wrote the weekly sales report for three shops in SQL and presented it to the owners at the end of the year", "Revenue grew after 2019 and the owners kept the report"].join("\n");
    expect(logicalLines(text).lines.map((l) => l.from)).toEqual([[1], [2, 3]]);
  });
});
