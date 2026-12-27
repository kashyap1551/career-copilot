// CR-140, written before lib/v2/live/yearsRule.ts. The owner, 27 Dec 2026: with less than half of the years a job asks for, it says "Missing". THE RULE, by hand:
//   a tool or experience row judged Met or Partly, whose ad words ask for one number of years (or months) and whose CV lines state one number for the same thing:
//   less than half of it -> Missing; half or more but not all -> Partly; all of it -> nothing changes. A row is never raised. Anything missing or unclear -> nothing changes.
// The expected values below are worked out by hand, not taken from the code.
import { describe, expect, it } from "vitest";
import { askedDuration, yearsRule } from "@/lib/v2/live/yearsRule";
import { YEARS_GAP } from "@/lib/v2/live/yearsWording";
import type { ReqType, Status } from "@/lib/v2/verdict";

const run = (quote: string, cited: string[], status: Status = "met", type: ReqType = "experience", other: string[] = []) => {
  const lines = [...cited, ...other].map((text, i) => ({ id: `L${i + 1}`, text }));
  return yearsRule({ type, status, quote, lines: lines.slice(0, cited.length) }, lines);
};
const to = (status: Status, asked: string, shown: string) => ({ status, sentence: YEARS_GAP(asked, shown) });
const got = (r: ReturnType<typeof run>) => (r ? { status: r.status, sentence: r.sentence } : null);

describe("CR-140: the sentence (DRAFT)", () => {
  it("YR0: letter for letter", () => {
    expect(YEARS_GAP("5 years", "1")).toBe("The ad asks for 5 years, your CV shows 1.");
  });
});

describe("CR-140: what the ad asks", () => {
  it.each([
    ["5 years of experience as a data analyst", 60],
    ["3 to 5 years of marketing experience", 36],
    ["3-5 years in sales", 36],
    ["3 – 5 years in sales", 36],
    ["2 or 3 years of support work", 24],
    ["5 bis 7 Jahre Vertriebserfahrung", 60],
    ["mindestens fünf Jahre Berufserfahrung", 60],
    ["3+ Jahre Erfahrung mit SAP", 36],
    ["Eine fünfjährige Berufserfahrung im Einkauf", 60],
    ["At least one year in a warehouse", 12],
    ["6 months of experience in a call centre", 6],
    ["1,5 Jahre Praxis im Lager", 18],
  ])("YR1: %s -> %i months", (quote, months) => {
    expect(askedDuration(quote)?.months).toBe(months);
  });

  it.each([
    "several years of experience in logistics",
    "mehrjährige Berufserfahrung",
    "first experience with SQL",
    "up to 2 years of experience",
    "bis zu 2 Jahre Erfahrung",
    "5 years in sales and 2 years leading a team",
    "a 3-year degree in economics",
    "a 2 year contract",
    "ready to grow within 2 years",
    "at least 18 years old",
    "0 years of experience needed",
    "SQL",
  ])("YR2: %s -> no number", (quote) => {
    expect(askedDuration(quote)).toBeNull();
  });
});

describe("CR-140: the three bands", () => {
  it("YR3: exactly half is Partly", () => {
    expect(got(run("4 years of experience as a data analyst", ["2 years of experience as a data analyst"]))).toEqual(to("partly", "4 years", "2"));
  });
  it("YR4: less than half is Missing", () => {
    expect(got(run("5 years of experience as a data analyst", ["1 year as a data analyst"], "partly"))).toEqual(to("missing", "5 years", "1"));
    expect(got(run("5 years of experience as a data analyst", ["2 years as a data analyst"]))).toEqual(to("missing", "5 years", "2"));
  });
  it("YR5: 0 is Missing", () => {
    expect(got(run("3 years of sales experience", ["0 years of sales experience"]))).toEqual(to("missing", "3 years", "0"));
  });
  it("YR6: all of it changes nothing, and a Partly is never raised", () => {
    expect(run("3 years of sales experience", ["3 years of sales experience"])).toBeNull();
    expect(run("3 years of sales experience", ["4 years of sales experience"], "partly")).toBeNull();
  });
  it("YR7: a Partly that stays Partly still says both numbers", () => {
    expect(got(run("5 years of sales experience", ["3 years of sales experience"], "partly"))).toEqual(to("partly", "5 years", "3"));
  });
  it("YR8: months on the CV, years in the ad", () => {
    expect(got(run("2 years of experience in customer service", ["6 months in customer service"]))).toEqual(to("missing", "2 years", "6 months"));
    expect(got(run("2 years of experience in customer service", ["12 months in customer service"]))).toEqual(to("partly", "2 years", "12 months"));
    expect(run("2 years of experience in customer service", ["24 months in customer service"])).toBeNull();
  });
  it("YR9: months in the ad, and years on the CV against months", () => {
    expect(got(run("6 months of experience in a call centre", ["2 months in a call centre"]))).toEqual(to("missing", "6 months", "2"));
    expect(got(run("18 months of experience in a call centre", ["1 year in a call centre"]))).toEqual(to("partly", "18 months", "1 year"));
  });
  it("YR10: a range counts from its lower number", () => {
    expect(got(run("3 to 5 years of marketing experience", ["2 years of marketing experience"]))).toEqual(to("partly", "3 years", "2"));
    expect(run("3-5 years of marketing experience", ["3 years of marketing experience"])).toBeNull();
  });
  it("YR11: German", () => {
    expect(got(run("mindestens fünf Jahre Berufserfahrung im Controlling", ["2 Jahre Berufserfahrung im Controlling"]))).toEqual(to("missing", "5 years", "2"));
    expect(got(run("3+ Jahre Erfahrung mit SAP", ["Zwei Jahre Erfahrung mit SAP"], "met", "tool"))).toEqual(to("partly", "3 years", "2"));
    expect(got(run("5 Jahre Erfahrung in der Buchhaltung", ["Buchhaltung (2 Jahre)"]))).toEqual(to("missing", "5 years", "2"));
  });
  it("YR12: how a CV writes it", () => {
    expect(got(run("5 years of experience with Tableau", ["Tableau (1 year)"], "met", "tool"))).toEqual(to("missing", "5 years", "1"));
    expect(got(run("5 years of experience as a data analyst", ["Data analyst, 2023–2024 (1 year)"]))).toEqual(to("missing", "5 years", "1"));
    expect(got(run("3 years in retail", ["Retail: 1.5 years"]))).toEqual(to("partly", "3 years", "1.5"));
  });
  it("YR13: a total of all work is a ceiling for one part of it", () => {
    expect(got(run("at least 5 years of professional experience", ["2 years of work experience."]))).toEqual(to("missing", "5 years", "2"));
    expect(got(run("3 years of experience with Python", ["1 year of professional experience"], "met", "tool"))).toEqual(to("missing", "3 years", "1"));
  });
});

describe("CR-140: missing or unclear changes nothing", () => {
  it("YR14: several years, on either side", () => {
    expect(run("several years of experience in logistics", ["1 year in logistics"])).toBeNull();
    expect(run("5 years of experience in logistics", ["several years in logistics"])).toBeNull();
  });
  it("YR15: two jobs that overlap are not added up", () => {
    expect(run("5 years of nursing experience", ["2 years of nursing, City Clinic, 2020-2022", "2 years of nursing, home care, 2021-2023"])).toBeNull();
  });
  it("YR16: dates alone state no number", () => {
    expect(run("5 years of experience as a data analyst", ["2023 - 2024 Data Analyst, Example Ltd"])).toBeNull();
  });
  it("YR17: longer dates for the same thing make the number unclear", () => {
    expect(run("5 years as a data analyst", ["1 year as a data analyst", "Data Analyst, Example Ltd, 2018 - 2024"])).toBeNull();
    expect(run("5 years as a data analyst", ["1 year as a data analyst"], "met", "experience", ["Data Analyst, Example Ltd, 2018 - 2024"])).toBeNull();
    expect(run("5 years as a data analyst", ["1 year as a data analyst, since 2019"])).toBeNull();
  });
  it("YR18: another line with another number for the same thing", () => {
    expect(run("5 years of experience with Tableau", ["1 year of Tableau"], "met", "tool", ["4 years of Tableau at Example Ltd"])).toBeNull();
  });
  it("YR19: a number with a 'more than' or a 'nearly' is not a number", () => {
    for (const line of ["more than 1 year in sales", "over 1 year in sales", "1+ years in sales", "at least 1 year in sales", "nearly 2 years in sales", "mehr als 1 Jahr im Vertrieb", "seit 2 Jahren im Vertrieb", "1-2 years in sales"]) {
      expect(run("5 years in sales", [line]), line).toBeNull();
    }
  });
  it("YR20: years that belong to something else", () => {
    expect(run("3 years of experience in economics", ["Completed a 3-year degree in economics"])).toBeNull();
    expect(run("3 years of experience with SQL", ["SQL course, 2 months"], "met", "tool")).toBeNull();
    expect(run("3 years of experience with Python", ["1 year as a barista, now learning Python"], "partly", "tool")).toBeNull();
    expect(run("5 years of experience in retail", ["Cut stock losses in retail over 2 years"])).toBeNull();
    expect(run("5 years of experience in retail", ["Delivered the retail rollout in 6 months"])).toBeNull();
    expect(run("5 years of experience in retail", ["Planned the 2 year roadmap for retail"])).toBeNull();
    expect(run("5 years of experience in retail", ["Ausbildung im Einzelhandel, 2 Jahre"])).toBeNull();
  });
  it("YR21: only a tool or experience row, and only one judged Met or Partly", () => {
    for (const type of ["education", "language", "logistics", "quality"] as const) expect(run("5 years of English", ["1 year of English"], "met", type), type).toBeNull();
    for (const status of ["missing", "cant_tell", "unconfirmed"] as const) expect(run("5 years in sales", ["1 year in sales"], status), status).toBeNull();
  });
});
