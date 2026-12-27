// CR-132 (part 5), written before lib/v2/live/juniorYears.ts. Finding F9 (docs/rounds/CR-129-issues.md): an ad that calls a job junior and also asks for years of experience
// contradicts itself, and the person reads it as their own failing. THE RULE, plain code, no AI: the job's title has a word for a beginner's job, AND a must-have of kind
// "experience" asks for three years or more (the lower end of a range counts). The answer is that number of years, or null. Expected answers by hand.
import { describe, expect, it } from "vitest";
import { juniorYears } from "@/lib/v2/live/juniorYears";
import { JUNIOR_YEARS } from "@/lib/v2/live/nextStepWording";
import type { LiveRow } from "@/lib/v2/live/pipeline";
import type { Group, ReqType } from "@/lib/v2/verdict";

const asks = (quote: string, type: ReqType = "experience", group: Group = "must"): LiveRow[] => [
  { id: "R1", group, type, quote, summary: quote, status: "partly", reason: "", reasonBy: null, rule: null as unknown as LiveRow["rule"], lines: [], hints: [] },
];

describe("CR-132 F9: a junior job that asks for years", () => {
  it.each([
    ["JY1", "Junior Data Analyst", "5 years of experience as a data analyst", 5],
    ["JY2", "Junior Data Analyst (m/w/d)", "Mindestens 5 Jahre Berufserfahrung als Datenanalyst", 5],
    ["JY3", "Trainee Marketing", "three to five years of experience", 3],
    ["JY4", "Graduate Engineer", "3+ years in product design", 3],
    ["JY5", "Entry-level Accountant", "4-6 years of accounting experience", 4],
    ["JY6", "Berufseinsteiger Controlling", "drei Jahre Erfahrung im Controlling", 3],
    ["JY7", "Berufsanfänger (w/m/d) Vertrieb", "5 bis 7 Jahre Vertriebserfahrung", 5],
  ])("%s: %s", (_no, title, quote, years) => {
    expect(juniorYears(title, asks(quote))).toBe(years);
  });

  it.each([
    ["JY8", "Data Analyst", "5 years of experience"],
    ["JY9", "Junior Analyst", "2 years of experience"],
    ["JY10", "Junior Analyst", "first experience with SQL"],
    ["JY11", null, "5 years of experience"],
    ["JY12", "Juniper Network Engineer", "5 years of experience"],
  ])("%s: nothing is said", (_no, title, quote) => {
    expect(juniorYears(title, asks(quote))).toBeNull();
  });

  it("JY13: a nice-to-have or another kind of requirement says nothing", () => {
    expect(juniorYears("Junior Analyst", asks("5 years of experience", "experience", "nice"))).toBeNull();
    expect(juniorYears("Junior Analyst", asks("a 3 years degree", "education"))).toBeNull();
  });

  it("JY14: the sentence (DRAFT, N8)", () => {
    expect(JUNIOR_YEARS(5)).toBe("The ad calls this a beginner’s job and also asks for 5 years of experience. The ad contradicts itself there, not you. You can ask the employer which of the two they mean.");
  });
});
