// CR-87: the invented material of the market view's demo. The person, the CV, the eight companies and the eight ads describe nobody and nothing real. Beside each requirement is what a reading of it and a
// matching would answer; nothing here is a result: statuses, verdicts and counts come from the check's own code (build.ts). EVERY SENTENCE HERE IS DRAFT until the owner approves it.

export const DEMO_MARKET_CV: string[] = [
  "Sam Sample, Operations Analyst, Exampleville",
  "2022-2026 Operations Analyst, Imaginary Logistics Ltd",
  "Wrote SQL queries to reconcile order data across three warehouses",
  "Built monthly dashboards in Tableau for the operations team",
  "Kept the weekly capacity forecast in Excel, with pivot tables and lookups",
  "Ran the weekly delivery review meeting with warehouse leads",
  "2020-2022 Customer Service Assistant, Pretend Bakery Ltd",
  "Answered customer questions by phone and kept the complaint log",
  "2017-2020 BSc Business Administration, Example University",
  "Course project: cleaned survey data with Python and presented the findings",
  "Languages: English (native), German (B2)",
];

export type DemoMarketRequirement = {
  group: "must" | "nice";
  type: "tool" | "experience" | "language";
  quote: string; // the ad's own words
  skill: string;
  says: "met" | "partly" | "missing";
  line: string | null; // the CV line that shows it
  cvQuote: string | null;
  reason: string;
};

export type DemoMarketAd = { id: string; title: string; company: string; requirements: DemoMarketRequirement[]; text: string };

type R = DemoMarketRequirement;
const req = (group: R["group"], type: R["type"], skill: string, quote: string, shown: Pick<R, "says" | "line" | "cvQuote" | "reason">): R => ({ group, type, skill, quote, ...shown });
const yes = (line: string, cvQuote: string, reason: string) => ({ says: "met" as const, line, cvQuote, reason });
const some = (line: string, cvQuote: string, reason: string) => ({ says: "partly" as const, line, cvQuote, reason });
const no = (reason: string) => ({ says: "missing" as const, line: null, cvQuote: null, reason });

const SQL_YES = yes("L3", "SQL queries to reconcile order data", "You wrote SQL queries to reconcile order data.");
const EXCEL_YES = yes("L5", "capacity forecast in Excel", "You kept the weekly capacity forecast in Excel.");
const FORECAST_YES = yes("L5", "weekly capacity forecast", "You kept a weekly capacity forecast.");
const PYTHON_SOME = some("L10", "cleaned survey data with Python", "You used Python in a course project, not in a job.");
const NO_POWER_BI = no("Your CV does not name Power BI.");
const NO_AB = no("Your CV does not mention A/B tests.");

const ad = (id: string, title: string, company: string, city: string, about: string, tasks: string[], requirements: R[]): DemoMarketAd => ({
  id,
  title,
  company,
  requirements,
  text: [
    title,
    `${company}, ${city}`,
    about,
    "What you will do",
    ...tasks.map((t) => `- ${t}`),
    "What we need",
    ...requirements.filter((r) => r.group === "must").map((r) => `- ${r.quote}`),
    "Nice to have",
    ...requirements.filter((r) => r.group === "nice").map((r) => `- ${r.quote}`),
    "This advert is invented for the demo.",
  ].join("\n"),
});

export const DEMO_MARKET_ADS: DemoMarketAd[] = [
  ad("demo-1", "Operations Analyst", "Quillon Foods Ltd", "Berlin", "We cook ready meals for 200 shops and plan every delivery a week ahead.", ["Plan next week's capacity with the kitchen leads", "Explain late deliveries to the operations team"], [
    req("must", "tool", "SQL", "SQL to pull and check order data", SQL_YES),
    req("must", "tool", "Excel", "Confident Excel, including pivot tables", yes("L5", "Excel, with pivot tables and lookups", "You used pivot tables and lookups in Excel.")),
    req("must", "experience", "Forecasting", "Forecasting demand or capacity", FORECAST_YES),
    req("nice", "tool", "Power BI", "Power BI is a plus", NO_POWER_BI),
  ]),
  ad("demo-2", "Business Intelligence Analyst", "Marrowby Freight Ltd", "Hamburg", "We move freight by rail and want every depot to see its own numbers.", ["Own the depot reports", "Answer questions from depot managers"], [
    req("must", "tool", "SQL", "Writing SQL against large tables", SQL_YES),
    req("must", "tool", "Power BI", "Reports and dashboards in Power BI", NO_POWER_BI),
    req("must", "experience", "Data visualisation", "Charts that a busy manager can read", yes("L4", "monthly dashboards in Tableau", "You built monthly dashboards for the operations team.")),
    req("nice", "tool", "Python", "Python is a plus", PYTHON_SOME),
  ]),
  ad("demo-3", "Reporting Analyst", "Tarnbridge Mills Ltd", "Leipzig", "Our mills report output by the hour, and somebody has to make sense of it.", ["Rebuild the monthly report", "Find errors in the source data"], [
    req("must", "tool", "Power BI", "Strong Power BI report building", NO_POWER_BI),
    req("must", "tool", "SQL", "Good working SQL", SQL_YES),
    req("must", "tool", "Python", "Python for cleaning and joining data", PYTHON_SOME),
    req("nice", "tool", "Tableau", "Some Tableau", yes("L4", "dashboards in Tableau", "You built monthly dashboards in Tableau.")),
  ]),
  ad("demo-4", "Data Analyst", "Pellwick Print Ltd", "Remote", "We print short runs for small firms and test everything on our order page.", ["Run experiments on the order page", "Report what changed and why"], [
    req("must", "tool", "SQL", "SQL every day", SQL_YES),
    req("must", "tool", "Python", "Python for analysis", PYTHON_SOME),
    req("must", "experience", "A/B testing", "Setting up and reading A/B tests", NO_AB),
    req("nice", "tool", "Excel", "Excel for quick checks", EXCEL_YES),
  ]),
  ad("demo-5", "Supply Planning Analyst", "Ostrel Components Ltd", "Stuttgart", "We make small parts for large machines and our suppliers are mostly local.", ["Keep the supply plan current", "Call suppliers when dates slip"], [
    req("must", "tool", "Excel", "Advanced Excel for the supply plan", EXCEL_YES),
    req("must", "experience", "Forecasting", "Building a weekly forecast", FORECAST_YES),
    req("must", "language", "German", "German at C1 level or better", no("The CV gives German at B2.")),
    req("nice", "tool", "SQL", "Basic SQL", SQL_YES),
  ]),
  ad("demo-6", "Product Analyst", "Brindlewood Apps Ltd", "Berlin", "Our app helps people plan allotment gardens, and we want to know where they give up.", ["Follow new users through their first week", "Advise the product team"], [
    req("must", "experience", "A/B testing", "Designing A/B tests and judging the result", NO_AB),
    req("must", "experience", "Data analysis", "Analysing how people use a product", some("L10", "presented the findings", "You analysed survey data in a course project; the CV shows no product data.")),
    req("must", "tool", "Python", "Analysis in Python", PYTHON_SOME),
    req("must", "tool", "SQL", "Fluent SQL", SQL_YES),
    req("nice", "tool", "Jira", "Used Jira with a product team", no("Your CV does not name Jira.")),
  ]),
  ad("demo-7", "Customer Operations Lead", "Fennimore Parcels Ltd", "Bremen", "We run the phones for a parcel firm and the team is growing.", ["Lead the day shift", "Report to the head of service each week"], [
    req("must", "experience", "Customer service", "Handling customer complaints", yes("L8", "Answered customer questions by phone and kept the complaint log", "You answered customers by phone and kept the complaint log.")),
    req("must", "experience", "People management", "Leading a team of five or more", no("Your CV does not say you led a team.")),
    req("must", "experience", "Stakeholder management", "Keeping senior stakeholders informed", some("L6", "weekly delivery review meeting", "You ran a weekly meeting with warehouse leads; senior stakeholders are not named.")),
    req("nice", "tool", "Excel", "Excel for rotas", EXCEL_YES),
  ]),
  ad("demo-8", "BI Developer", "Vantry Health Ltd", "Remote", "We book appointments for clinics and are rebuilding our reporting from the ground up.", ["Model the booking data", "Replace the old spreadsheets"], [
    req("must", "tool", "Power BI", "Expert in Power BI", NO_POWER_BI),
    req("must", "tool", "SQL", "Solid SQL", SQL_YES),
    req("must", "tool", "dbt", "Data models in dbt", no("Your CV does not name dbt.")),
    req("nice", "tool", "Python", "A little Python helps", PYTHON_SOME),
  ]),
];

// what a gap plan would answer for each skill the CV does not fully show; the checker (../gapCheck.ts) reads it like any other answer
export const DEMO_MARKET_ADVICE: Record<string, { closest: { line: string; quote: string } | null; project: { title: string; steps: string[]; weeks: "1" | "2" }; notYet: string; plan: string }> = {
  "Power BI": {
    closest: { line: "L4", quote: "dashboards in Tableau" },
    project: { title: "One order report in Power BI", steps: ["Download an open dataset of shop orders.", "Load it and build one page with three charts.", "Write five lines on what the page shows and for whom."], weeks: "1" },
    notYet: "built a report in Power BI",
    plan: "rebuild one Tableau dashboard in Power BI from open data and publish it",
  },
  Python: {
    closest: { line: "L10", quote: "cleaned survey data with Python" },
    project: { title: "A script that tidies a messy file", steps: ["Take a public file with gaps and repeated rows.", "Write a script that cleans it and prints a short summary.", "Run it on a second file and note what broke."], weeks: "2" },
    notYet: "written a Python script that runs on a schedule",
    plan: "write one Python script that builds a weekly forecast from a spreadsheet",
  },
  "A/B testing": {
    closest: null,
    project: { title: "A small test of two headlines", steps: ["Write two headlines for the same page.", "Show each to thirty people and count who clicks.", "Write down the result, and why thirty people are too few to be sure."], weeks: "2" },
    notYet: "set up an A/B test",
    plan: "read a short free guide to A/B tests and run one small test with friends",
  },
  German: {
    closest: { line: "L11", quote: "German (B2)" },
    project: { title: "Two weeks of work talk in German", steps: ["Read one German business story each day and note ten new words.", "Describe a late delivery out loud for five minutes.", "Book one conversation lesson and ask what to fix first."], weeks: "2" },
    notYet: "reached C1 in German",
    plan: "take a course that prepares for a C1 German exam",
  },
  "Data analysis": {
    closest: { line: "L10", quote: "presented the findings" },
    project: { title: "Where do people give up", steps: ["Find an open dataset of visits to an app or a website.", "Count the step where most people leave.", "Write one page with the finding and what to try next."], weeks: "2" },
    notYet: "analysed how people use a product",
    plan: "work through one open dataset of app visits and write up where people leave",
  },
  "People management": {
    closest: { line: "L6", quote: "weekly delivery review meeting with warehouse leads" },
    project: { title: "Organise a small event with helpers", steps: ["Offer to run one event for a local group.", "Give each helper one clear task and a date.", "Ask them afterwards what to do differently."], weeks: "2" },
    notYet: "led a team",
    plan: "ask to guide one new colleague through a first week and write down what helps",
  },
  "Stakeholder management": {
    closest: { line: "L6", quote: "weekly delivery review meeting" },
    project: { title: "A one-page weekly update", steps: ["Pick a project with public weekly numbers.", "Write one page for a director: what changed, why, and what is needed.", "Ask someone to read it and say what they would do next."], weeks: "1" },
    notYet: "sent a written update to senior stakeholders",
    plan: "write a one-page update after the weekly review meeting and send it to one manager",
  },
  dbt: {
    closest: { line: "L3", quote: "SQL queries to reconcile order data" },
    project: { title: "Turn three queries into a dbt project", steps: ["Follow the free dbt starter lesson.", "Write three models on a sample order table.", "Add one test that fails when an order has no date."], weeks: "2" },
    notYet: "built a data model in dbt",
    plan: "follow a free dbt lesson and write three small models in SQL",
  },
};
