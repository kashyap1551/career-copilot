// CR-145, written before the code: the years rule may count the months between a job's dates. Every expected value is the hand count of docs/rounds/CR-145.md (D1 to D10) and its rules. Invented CVs.
import { describe, expect, it } from "vitest";
import { yearsRule, type YearsLine } from "@/lib/v2/live/yearsRule";
import type { ReqType, Status } from "@/lib/v2/verdict";

const TODAY = new Date("2026-12-28T10:00:00Z");
const cv = (...texts: string[]): YearsLine[] => texts.map((text, i) => ({ id: `L${i + 1}`, text }));
// the row as the AI left it: its proof is the lines that hold `proof`
const rule = (lines: YearsLine[], quote: string, proof: string | null, status: Status = "met", type: ReqType = "experience") =>
  yearsRule({ type, status, quote, lines: proof === null ? [] : lines.filter((l) => l.text.includes(proof)) }, lines, TODAY);
const said = (asked: string, shown: string) => `The ad asks for ${asked}. Your CV shows ${shown}, counted from these dates.`;

const OFFICE = cv("Jane Sample", "Experience", "Office Assistant, Sample Media GmbH, Mar 2024 - Sep 2025", "Kept the order lists in Excel");
const TWO = cv(
  "Jane Sample", "Experience",
  "Office Assistant, Sample Media GmbH, Jan 2025 - Jun 2025", "Kept the order lists in Excel",
  "Waiter, Sample Cafe, Jan 2015 - Dec 2020", "Served guests at the counter",
);

describe("CR-145: months counted from a job's dates", () => {
  it("D1: 19 months of 3 years is Partly, and the row says the CV's dates and that they were counted", () => {
    const found = rule(OFFICE, "3 years of experience with Excel", "Excel");
    expect(found).toMatchObject({ status: "partly", sentence: said("3 years", "Mar 2024 to Sep 2025: 1 year 7 months") });
    expect(found!.line).toEqual(OFFICE[2]);
  });
  it("D2: 19 months of 5 years is Missing", () => {
    expect(rule(OFFICE, "5 years of experience with Excel", "Excel")).toMatchObject({ status: "missing", sentence: said("5 years", "Mar 2024 to Sep 2025: 1 year 7 months") });
  });
  it("D3: a German CV's 03/2024 – 09/2025 for a German ad's 3 Jahre", () => {
    const de = cv("Jane Sample", "Berufserfahrung", "Sachbearbeiterin, Beispiel GmbH, 03/2024 – 09/2025", "Excel-Listen gepflegt");
    expect(rule(de, "3 Jahre Erfahrung mit Excel", "Excel")).toMatchObject({ status: "partly", sentence: said("3 years", "03/2024 to 09/2025: 1 year 7 months") });
  });
  it("D4 and D5: since and seit run to the day of the check", () => {
    const since = cv("Jane Sample", "Work experience", "Analyst, Example Ltd, since May 2022", "Built reports in Excel");
    expect(rule(since, "10 years of experience with Excel", "Excel")).toMatchObject({ status: "missing", sentence: said("10 years", "May 2022 to today: 4 years 8 months") });
    expect(rule(since, "3 years of experience with Excel", "Excel")).toBeNull(); // 56 months cover 36: never raised, nothing said
    const seit = cv("Jane Sample", "Berufserfahrung", "Sachbearbeiter, Beispiel AG, seit 10/2023", "Berichte in Excel erstellt");
    expect(rule(seit, "5 Jahre Erfahrung mit Excel", "Excel")).toMatchObject({ status: "partly", sentence: said("5 years", "10/2023 to today: 3 years 3 months") });
  });
  it.each(["Mar 2024 – Sep 2025", "March 2024 to September 2025", "März 2024 bis September 2025", "03.2024 - 09.2025", "01.03.2024 - 30.09.2025"])("counts 19 months for %s", (dates) => {
    const one = cv("Jane Sample", "Experience", `Clerk, Sample AG, ${dates}`, "Kept the order lists in Excel");
    expect(rule(one, "5 years of experience with Excel", "Excel")?.sentence).toMatch(/: 1 year 7 months, counted from these dates\.$/);
  });
  it.each(["heute", "today", "present", "now"])("%s is the day of the check", (word) => {
    const one = cv("Jane Sample", "Experience", `Clerk, Sample AG, 10/2023 - ${word}`, "Kept the order lists in Excel");
    expect(rule(one, "10 years of experience with Excel", "Excel")?.sentence).toBe(said("10 years", "10/2023 to today: 3 years 3 months"));
  });
  it("D6: two jobs at once count once", () => {
    const both = cv("Jane Sample", "Experience", "Clerk, Sample AG, Jan 2024 - Dec 2024", "Kept lists in Excel", "Helper, Example Ltd, Jul 2024 - Jun 2025", "Made Excel sheets");
    expect(rule(both, "4 years of experience with Excel", "Excel")).toMatchObject({ status: "missing", sentence: said("4 years", "Jan 2024 to Dec 2024 and Jul 2024 to Jun 2025: 1 year 6 months") + " Months that two jobs share count once." }); // CR-148: the plan's new words for overlapping jobs
  });
  it("D7: bare years are not counted", () => {
    for (const dates of ["2022 - 2025", "2022 – heute", "since 2022"]) {
      const bare = cv("Jane Sample", "Experience", `Clerk, Sample AG, ${dates}`, "Kept the order lists in Excel");
      expect(rule(bare, "5 years of experience with Excel", "Excel")).toBeNull();
    }
  });
  it("D7b: one job with bare years among the ones that count: nothing changes", () => {
    const mixed = cv("Jane Sample", "Experience", "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept lists in Excel", "Helper, Example Ltd, 2019 - 2024", "Made Excel sheets");
    expect(rule(mixed, "5 years of experience with Excel", "Excel")).toBeNull();
    const single = cv("Jane Sample", "Experience", "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept lists in Excel", "Intern, Example Ltd, 06/2021", "Made Excel sheets");
    expect(rule(single, "5 years of experience with Excel", "Excel")).toBeNull();
  });
  it("D8: only the job that shows the skill counts for it", () => {
    expect(rule(TWO, "3 years of experience with Excel", "Excel")).toMatchObject({ status: "missing", sentence: said("3 years", "Jan 2025 to Jun 2025: 6 months") });
  });
  it("D9 and D10: a requirement that names no field counts every job", () => {
    expect(rule(TWO, "10 years of work experience", "Served")).toMatchObject({ status: "partly", sentence: said("10 years", "Jan 2025 to Jun 2025 and Jan 2015 to Dec 2020: 6 years 6 months") });
    expect(rule(TWO, "3 years of work experience", "Served")).toBeNull();
  });
  it("a job that holds the AI's proof counts, with the job that holds the word", () => {
    const desk = cv("Jane Sample", "Experience", "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept lists in Excel", "Helper, Example Ltd, Jan 2023 - Dec 2023", "Made the monthly tables");
    expect(rule(desk, "5 years of experience with Excel", "monthly tables")).toMatchObject({ sentence: said("5 years", "Jan 2025 to Jun 2025 and Jan 2023 to Dec 2023: 1 year 6 months") });
  });
  it("a title on the line above the dates belongs to that job", () => {
    const above = cv(
      "Jane Sample", "Experience",
      "Office Assistant", "Sample Media GmbH, Mar 2024 - Sep 2025", "Kept the order lists",
      "Waiter", "Sample Cafe, Jan 2015 - Dec 2020", "Served guests at the counter",
    );
    expect(rule(above, "3 years of experience as an office assistant", "order lists")).toMatchObject({ status: "partly", sentence: said("3 years", "Mar 2024 to Sep 2025: 1 year 7 months") });
  });
});

describe("CR-145: where it is not clear, nothing changes", () => {
  it("no job holds a word of the requirement: the CV says it in other words", () => {
    expect(rule(OFFICE, "3 years of experience in accounting", "order lists")).toBeNull();
  });
  it("no heading for work: nothing is a job", () => {
    const flat = cv("Jane Sample", "Office Assistant, Sample Media GmbH, Mar 2024 - Sep 2025", "Kept the order lists in Excel");
    expect(rule(flat, "5 years of experience with Excel", "Excel")).toBeNull();
  });
  it("degrees and courses are not work, and proof that stands there is not counted", () => {
    const study = cv("Jane Sample", "Experience", "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept the post", "Education", "BA Business, University of Example, Sep 2018 - Jun 2022");
    expect(rule(study, "3 years of work experience", "Kept")).toMatchObject({ status: "missing", sentence: said("3 years", "Jan 2025 to Jun 2025: 6 months") });
    expect(rule(study, "3 years of work experience", "University")).toBeNull();
  });
  it.each(["Projects", "Volunteering", "Courses"])("proof under %s: the experience may come from there", (heading) => {
    const other = cv("Jane Sample", "Experience", "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept lists in Excel", heading, "Built a club's budget sheet in Excel");
    expect(rule(other, "3 years of experience with Excel", "budget")).toBeNull();
  });
  it("proof that stands in the skills list beside a job is fine", () => {
    const listed = cv("Jane Sample", "Experience", "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept lists in Excel", "Skills", "Excel, Word");
    expect(rule(listed, "3 years of experience with Excel", "Excel, Word")?.status).toBe("missing");
  });
  it.each(["Excel user since 2015", "Over 10 years of experience in offices", "Office work and Excel, 2012 to 2024", "Working with Excel from 2015 on"])("a line outside the jobs says %s", (line) => {
    const summary = cv("Jane Sample", line, "Experience", "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept lists in Excel");
    expect(rule(summary, "3 years of experience with Excel", "Kept lists")).toBeNull();
  });
  it.each(["Career break, 01/2019 - 12/2023: care for a family member", "Elternzeit, 01/2019 - 12/2023"])("%s is not work", (pause) => {
    const gap = cv("Jane Sample", "Experience", "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept the post", pause);
    expect(rule(gap, "3 years of work experience", "Kept")).toMatchObject({ status: "missing", sentence: said("3 years", "Jan 2025 to Jun 2025: 6 months") });
  });
  it("a job that covers somebody's leave is a job", () => {
    const cover = cv("Jane Sample", "Experience", "Parental leave cover, Sample AG, Jan 2019 - Dec 2023", "Kept the post");
    expect(rule(cover, "3 years of work experience", "Kept")).toBeNull();
  });
  it("dates of work outside the part about work (a heading this does not know): the count would be short", () => {
    const aside = cv("Jane Sample", "Further experience in Other Places", "Helper, Example Ltd, Jan 2015 - Dec 2020", "Experience", "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept the post");
    expect(rule(aside, "3 years of work experience", "Kept")).toBeNull();
  });
  it("dates that stand alone, one under the other (two columns read apart): which duty belongs to which job is not known", () => {
    const apart = cv("Jane Sample", "Experience", "Jan 2015 - Dec 2020", "Jan 2025 - Jun 2025", "Kept lists in Excel", "Served guests at the counter");
    expect(rule(apart, "3 years of experience with Excel", "Excel")).toBeNull();
  });
  it.each(["Work history", "Career history", "Berufliche Stationen"])("%s is a part about work", (heading) => {
    const one = cv("Jane Sample", heading, "Clerk, Sample AG, Jan 2025 - Jun 2025", "Kept lists in Excel");
    expect(rule(one, "3 years of experience with Excel", "Excel")?.status).toBe("missing");
  });
  it("a number the CV states wins over its dates (CR-140's rule is unchanged)", () => {
    const stated = cv("Jane Sample", "Experience", "Clerk, Sample AG, Jan 2023 - Dec 2024", "2 years of Excel experience in the order office");
    expect(rule(stated, "5 years of experience with Excel", "Excel")?.sentence).toBe("The ad asks for 5 years, your CV shows 2.");
  });
  it("a Missing row is never touched, and a row with all the years keeps its status", () => {
    expect(rule(OFFICE, "5 years of experience with Excel", null, "missing")).toBeNull();
    expect(rule(OFFICE, "1 year of experience with Excel", "Excel")).toBeNull();
  });
});

describe("CR-145: the saved demo results", () => {
  it("none of the ten demo results changes: the invented CV writes bare years", async () => {
    const { buildDemoChecks } = await import("@/lib/v2/demo/results");
    const rows = (await buildDemoChecks()).flatMap((r) => r.rows);
    expect(rows.length).toBeGreaterThan(20);
    expect(rows.filter((r) => r.years)).toEqual([]);
  });
});
