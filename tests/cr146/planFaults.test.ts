// CR-146, written before the repairs: two faults of the plan page. Expected values by hand. Invented CVs.
//   (a) a line that begins with a verb of doing is never taken for the rest of the line above, however full that line is.
//   (b) "Leave out or shorten" never names the only line under a job, and never one of the last two lines under the newest job.
import { describe, expect, it } from "vitest";
import { logicalLines } from "@/lib/v2/logicalLines";
import { cvPlan, type PlanLine } from "@/lib/v2/plan/cvPlan";

const texts = (cv: string[]) => logicalLines(cv.join("\n")).lines.map((l) => l.text);

describe("CR-146 a: two long duties stay two lines", () => {
  it("A1: English, both full width and without a full stop", () => {
    const cv = ["Experience", "Talked to customers every day and ran a monthly customer panel to hear what they wanted", "Built a shift-swap tool for 40 staff in Airtable and wrote a one-page brief for it first"];
    expect(texts(cv)).toEqual(cv);
  });
  it("A2: German", () => {
    const cv = ["Berufserfahrung", "Betreute die Stammkunden im Innendienst und beantwortete alle Fragen am Telefon und per Mail", "Erstellte die Angebote und Auftragsbestätigungen für das ganze Team im Außendienst"];
    expect(texts(cv)).toEqual(cv);
  });
  it.each(["Prepared", "Answered", "Managed", "Organised", "Answering", "Führte", "Pflegte", "Unterstützte"])("A3: a full line, then one that begins with %s", (verb) => {
    const cv = ["Wrote the weekly sales report for all three shops and presented it to the owners each week", `${verb} the lists for the team`];
    expect(texts(cv)).toEqual(cv);
  });
  it.each([
    ["Kept the lists for the sales team and for the two people who look after our events and the", "Marketing calendar"],
    ["Set up the shared calendar for the sales team and for the people who look after all of our", "Marketing events"],
    ["Built a fit checker that reads a job advertisement together with Claude", "Code as the builder"],
  ])("A4: a line the page really wrapped is still joined (%#)", (first, rest) => {
    expect(texts([first, rest])).toEqual([`${first} ${rest}`]);
  });
  // the walk of CR-147 found two duties still glued: the list of verbs did not hold "Recommended"
  it.each(["Recommended new drinks to regular customers", "Restocked the shelves before opening", "Onboarded 4 new colleagues", "Schulte neue Kolleginnen am Empfang", "Verantwortete den Versand"])("A6: %s is a duty of its own", (duty) => {
    const cv = ["Served up to eighty customers on a busy shift and handled the cash at both tills each day", duty];
    expect(texts(cv)).toEqual(cv);
  });
  it.each([
    ["Looked after the accounts of our largest customers in Ireland, in France and in the", "United Kingdom"],
    ["Ran the yearly review of prices for the shops we serve in the north, and also for our", "Limited Company clients"],
    ["Kept the books for a group of small shops and cafes together with the owner of the whole", "Speed Cafe group"],
  ])("A7: %s + %s: a name is not a verb, the line stays joined", (first, rest) => {
    expect(texts([first, rest])).toEqual([`${first} ${rest}`]);
  });
  it("A5: after a comma or an 'and' a verb does not split: the sentence goes on", () => {
    expect(texts(["Planned the rota for the whole warehouse floor, checked it with the shift leads and", "Delivered it every Friday"])).toHaveLength(1);
  });
});

const lines = (cv: string[]): PlanLine[] => cv.map((text, i) => ({ id: `L${i + 1}`, text }));
const offered = (cv: string[]) => cvPlan([], lines(cv), "", new Date("2026-12-28T10:00:00Z")).leaveOut.map((l) => l.text);
const free = (n: number, tag: string) => Array.from({ length: n }, (_, i) => `Sang songs with the choir ${tag} ${"again ".repeat(i + 1).trim()}`);

describe("CR-146 b: every job keeps a line, the newest two", () => {
  it("B1: the only line under a job is never named", () => {
    const cv = ["Jane Sample", "Experience", "Helper, Example Ltd, 2019 - 2021", "Watered the plants in the office", "Clerk, Sample AG, 2022 - 2025", ...free(2, "new")];
    expect(offered(cv)).toEqual([]);
  });
  it("B2: the newest job keeps two, an older one keeps one, whichever stands first", () => {
    const cv = ["Jane Sample", "Experience", "Helper, Example Ltd, 2019 - 2021", ...free(2, "old"), "Clerk, Sample AG, 2022 - 2025", ...free(3, "new")];
    // older: 2 lines, one may go (the longer); newest: 3 lines, one may go (the longest)
    expect(offered(cv)).toEqual([free(2, "old")[1], free(3, "new")[2]]);
    const turned = ["Jane Sample", "Experience", "Clerk, Sample AG, Mar 2024 - today", ...free(2, "new"), "Helper, Example Ltd, Jan 2019 - Feb 2024", ...free(1, "old")];
    expect(offered(turned)).toEqual([]);
  });
  it("B3: at most five still", () => {
    const cv = ["Jane Sample", "Experience", "Clerk, Sample AG, 2022 - 2025", ...free(9, "new")];
    expect(offered(cv)).toHaveLength(5);
  });
  it("B4: a CV without headings, as the demo's: the lines under a line with years are that job's", () => {
    const cv = ["Jane Sample", "2022-2025 Clerk, Sample AG", ...free(3, "new"), "2020-2022 Helper, Example Ltd", "Watered the plants in the office"];
    expect(offered(cv)).toEqual([free(3, "new")[2]]);
  });
  it("B5: a title on the line above the dates is not a line to leave out", () => {
    const cv = ["Jane Sample", "Experience", "Assistant in the big front office", "Sample Media GmbH, Mar 2024 - Sep 2025", ...free(3, "new"), "Helper at the little corner shop", "Example Ltd, 2019 - 2021", ...free(2, "old")];
    expect(offered(cv)).toEqual([free(3, "new")[2], free(2, "old")[1]]);
  });
  it("B6: a German part about work", () => {
    const cv = ["Jane Sample", "Berufserfahrung", "Aushilfe, Beispiel GmbH, 2019 - 2021", "Die Pflanzen im ganzen Büro gegossen", "Ausbildung", "Lehre zur Kauffrau, 2016 - 2019"];
    expect(offered(cv)).toEqual([]);
  });
});
