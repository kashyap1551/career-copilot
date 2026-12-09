// CR-73: the invented material of the version 2 demo: for each of ten made-up ads, its words and a prepared reading and matching, written by hand from the made-up CV of lib/demo/data.ts. The person, the
// CV, the companies and the ads describe nobody and nothing real. Nothing here is a result: statuses, verdicts and counts are decided by the live check's own code (lib/v2/demo/results.ts).
// Every sentence a visitor reads here is APPROVED by the owner 2026-12-09, from the approval sheet (CR-84) (docs/v2/DEMO-WORDS.md, L39); a new or changed one needs his approval again.

import type { AdLogistics } from "@/lib/v2/logisticsRule";

export type DemoRequirement = {
  group: "must" | "nice";
  type: "tool" | "experience" | "education" | "quality" | "language" | "logistics";
  quote: string; // the ad's own words
  says: "met" | "partly" | "missing" | "cant_tell"; // what the prepared matching says; code may decide otherwise
  lines: string[];
  cvQuote: string | null;
  reason: string;
  logistics?: AdLogistics;
};

export type DemoV2Ad = { title: string; company: string; city: string; duty: string; requirements: DemoRequirement[]; text: string };

const NOTHING_ASKED: AdLogistics = { kinds: [], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null };
const city = (name: string, country: string | null): AdLogistics => ({ ...NOTHING_ASKED, kinds: ["place"], places: [{ city: name, region: null, country, nearby: false }] });

type Group = DemoRequirement["group"];
type Kind = DemoRequirement["type"];

const met = (group: Group, type: Kind, quote: string, line: string, cvQuote: string, reason: string): DemoRequirement => ({ group, type, quote, says: "met", lines: [line], cvQuote, reason });
const partly = (group: Group, type: Kind, quote: string, line: string, cvQuote: string, reason: string): DemoRequirement => ({ group, type, quote, says: "partly", lines: [line], cvQuote, reason });
const missing = (group: Group, type: Kind, quote: string, reason: string): DemoRequirement => ({ group, type, quote, says: "missing", lines: [], cvQuote: null, reason });
const unsure = (group: Group, type: Kind, quote: string, logistics?: AdLogistics): DemoRequirement => ({ group, type, quote, says: "cant_tell", lines: [], cvQuote: null, reason: "", logistics });
const quality = (quote: string, line: string): DemoRequirement => ({ group: "nice", type: "quality", quote, says: "cant_tell", lines: [line], cvQuote: null, reason: "" });
const remote: DemoRequirement = { ...unsure("must", "logistics", "Remote, from anywhere"), logistics: { ...NOTHING_ASKED, kinds: ["place"], mode: "remote" } };

// the CV's lines, as often as an ad needs them
const sql = (group: Group, quote: string) => met(group, "tool", quote, "L3", "SQL queries", "You wrote SQL queries to reconcile order data.");
const tableau = (group: Group, quote: string) => met(group, "tool", quote, "L4", "dashboards in Tableau", "You built monthly dashboards in Tableau.");
const excel = (group: Group, quote: string) => met(group, "tool", quote, "L5", "sales sheet in Excel", "You kept the weekly sales sheet in Excel.");
const threeYears = met("must", "experience", "Three years of reporting work", "L2", "2022-2025 Reporting Analyst", "You were a reporting analyst from 2022 to 2025.");
const noPython = (group: Group, quote: string) => missing(group, "tool", quote, "Your CV does not name Python.");
const noPowerBi = (group: Group, quote: string) => missing(group, "tool", quote, "Your CV does not name Power BI.");

const ad = (title: string, company: string, where: string, duty: string, requirements: DemoRequirement[]): DemoV2Ad => ({
  title,
  company,
  city: where,
  duty,
  requirements,
  text: [title, `${company}, ${where}.`, duty, "What we ask", ...requirements.map((r) => `${r.quote}.`)].join("\n"),
});

export const DEMO_V2_ADS: DemoV2Ad[] = [
  ad("Insight Analyst", "Quillon Foods Ltd", "Berlin", "You turn the weekly sales figures into a short report for the management team.", [
    sql("must", "SQL for everyday data work"),
    tableau("must", "Dashboards in Tableau"),
    threeYears,
    partly("must", "experience", "Presenting results to managers", "L4", "monthly dashboards", "You built monthly dashboards; the CV does not say you presented them."),
    excel("nice", "Excel is a plus"),
    noPython("nice", "Python is a plus"),
    remote,
    quality("A curious mind", "L3"),
  ]),
  ad("Records Clerk", "Marrowby Freight Ltd", "Berlin", "You keep the order records tidy and answer questions from the sales team.", [
    excel("must", "Daily work in Excel"),
    met("must", "experience", "Keeping lists up to date", "L7", "kept the stock list up to date", "You kept a stock list up to date."),
    met("must", "experience", "Answering questions from customers", "L7", "Answered customer questions", "You answered customer questions."),
    missing("must", "education", "A diploma in office administration", "Your CV names no diploma."),
    met("nice", "language", "German at B1 or above", "L8", "German (B2)", "Your CV gives German at B2."),
  ]),
  ad("Revenue Analyst", "Tarnbridge Mills Ltd", "Berlin", "You study the monthly revenue and explain what changed and why.", [
    sql("must", "SQL to pull the revenue figures"),
    excel("must", "Excel for the monthly sheets"),
    threeYears,
    unsure("must", "logistics", "Based in Berlin", city("Berlin", "DE")),
    missing("nice", "education", "A degree in economics", "Your CV names no degree."),
    quality("A careful eye for detail", "L3"),
  ]),
  ad("BI Engineer", "Pellwick Print Ltd", "Berlin", "You build and maintain the reports the planning team uses every day.", [
    sql("must", "SQL at a working level"),
    tableau("must", "Reports in Tableau"),
    noPython("must", "Python for scheduled jobs"),
    missing("must", "experience", "Experience building data pipelines", "Your CV shows no data pipeline."),
    excel("nice", "Excel is useful"),
  ]),
  ad("Budget Analyst", "Ostrander Glass Ltd", "Berlin", "You prepare the budget sheets and follow the spending of each team.", [
    excel("must", "Confident Excel work"),
    partly("must", "experience", "Preparing and following budgets", "L5", "weekly sales sheet", "A weekly sales sheet is close to this; the CV names no budget."),
    noPython("must", "Python for the forecasts"),
    sql("nice", "SQL is a plus"),
    quality("Calm when deadlines are close", "L7"),
  ]),
  ad("Data Platform Engineer", "Fenwick Quarry Ltd", "Berlin", "You build the pipelines that bring our machine data into one place.", [
    sql("must", "SQL for large tables"),
    noPython("must", "Python in daily use"),
    missing("must", "experience", "Experience with a cloud data warehouse", "Your CV names no data warehouse."),
    missing("must", "experience", "Five years in data engineering", "Your CV shows reporting work, not data engineering."),
    tableau("nice", "Tableau is a plus"),
  ]),
  ad("Dashboard Specialist", "Corvane Tools Ltd", "Berlin", "You design the dashboards the production managers look at each morning.", [
    tableau("must", "Tableau dashboards"),
    sql("must", "SQL for the data behind them"),
    met("must", "experience", "Building dashboards others rely on", "L4", "Built monthly dashboards", "You built monthly dashboards."),
    noPowerBi("must", "Power BI for the factory screens"),
    excel("nice", "Excel is a plus"),
  ]),
  ad("Management Reporting Lead", "Haldane Paper Ltd", "Berlin", "You lead the monthly reporting for the management board.", [
    { group: "must", type: "language", quote: "German at C1", says: "partly", lines: ["L8"], cvQuote: "German (B2)", reason: "Your CV gives German at B2." },
    excel("must", "Excel for the board pack"),
    met("must", "experience", "A monthly reporting routine", "L4", "monthly dashboards", "You built dashboards every month."),
    missing("must", "experience", "Leading a reporting team", "Your CV shows no team you led."),
    noPowerBi("nice", "Power BI is a plus"),
  ]),
  ad("Site Coordinator", "Wexcombe Textiles Ltd", "Exampleville", "You coordinate the weekly output reports at our site and keep the schedule.", [
    unsure("must", "logistics", "Available 30 hours a week", { ...NOTHING_ASKED, kinds: ["hours"], hoursMin: 30, hoursMax: 30 }),
    unsure("must", "logistics", "Living in Exampleville", city("Exampleville", null)),
    unsure("must", "experience", "Confident with everyday office routines"),
    excel("must", "Excel for the schedule"),
    quality("A friendly manner on the phone", "L7"),
  ]),
  ad("Campaign Analyst", "Yarrowdale Games Ltd", "Berlin", "You measure how each campaign performs and report the results to the team.", [
    noPython("must", "Python for the analysis"),
    noPowerBi("must", "Power BI for the results"),
    missing("must", "experience", "Experience measuring marketing campaigns", "Your CV shows no campaign work."),
    sql("nice", "SQL is a plus"),
    remote,
    quality("An interest in games", "L7"),
  ]),
];
