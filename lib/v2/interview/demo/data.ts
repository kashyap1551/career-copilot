// CR-90: what a model would answer for three of the market demo's invented ads (lib/v2/market/demo/data.ts): for each skill, the question and the points the first time it is asked about, and the second
// time. Hand-written. build.ts puts them through the same checker as a real answer. The questions were approved by the reviewer on 2026-12-14; the hints, by the reviewer (an AI, not the owner) on 2026-12-15 (CR-103, docs/SWITCH-ON-WORDS.md, S90 to S119) for the example page of INTERVIEW_ENABLED.

export type DemoAsk = { question: string; outline: { line: string; quote: string; say: string }[] };

const point = (line: string, quote: string, say: string) => ({ line, quote, say });

export const DEMO_INTERVIEW: Record<string, [DemoAsk, DemoAsk]> = {
  SQL: [
    { question: "How do you make sure an SQL query returns the right orders?", outline: [point("L3", "SQL queries to reconcile order data", "Describe the SQL queries written to reconcile order data")] },
    { question: "Tell me about a query that joined data from more than one place.", outline: [point("L3", "across three warehouses", "If asked what made joining the data hard, say how you would check it")] },
  ],
  Excel: [
    { question: "How is a weekly forecast built in Excel when the inputs change late?", outline: [point("L5", "with pivot tables and lookups", "Describe the weekly capacity forecast kept in Excel with pivot tables and lookups")] },
    { question: "When would you stop using Excel for a task?", outline: [point("L5", "Excel", "If asked when a spreadsheet is not enough, say how you would decide"), point("L3", "SQL queries", "Describe the SQL queries")] },
  ],
  Forecasting: [
    { question: "How do you judge whether a capacity forecast was any good?", outline: [point("L5", "weekly capacity forecast", "If asked how a forecast is judged, say how you would compare it with the results"), point("L6", "weekly delivery review meeting", "Describe the weekly delivery review meeting")] },
    { question: "What do you do when the forecast and the warehouse disagree?", outline: [point("L6", "warehouse leads", "Describe running the meeting with warehouse leads"), point("L5", "capacity forecast", "If asked what happens when a forecast is wrong, say what you would change")] },
  ],
  "Power BI": [
    { question: "How would you learn Power BI well enough to build our reports?", outline: [point("L4", "monthly dashboards in Tableau", "If asked about Power BI, say how you would learn it")] },
    { question: "Which report would you rebuild first if we moved to Power BI, and why?", outline: [point("L4", "dashboards in Tableau for the operations team", "If asked which dashboard to move first, say how you would choose")] },
  ],
  "Data visualisation": [
    { question: "How do you decide which chart a busy manager sees first?", outline: [point("L4", "monthly dashboards in Tableau", "Describe the monthly dashboards built for the operations team")] },
    { question: "Tell me about a chart that was misread and what you would change.", outline: [point("L4", "dashboards in Tableau", "If asked how a chart could be misread, say how you would test it"), point("L6", "weekly delivery review meeting", "Describe the weekly delivery review meeting")] },
  ],
  Python: [
    { question: "How far does your Python go, and what would you want to learn next?", outline: [point("L10", "cleaned survey data with Python", "Describe the course project that cleaned survey data with Python")] },
    { question: "How would you clean and join two messy files in Python?", outline: [point("L10", "cleaned survey data", "Explain the survey data cleaned with Python"), point("L3", "reconcile order data", "If asked how two files are joined, say how you would match them")] },
  ],
  Tableau: [
    { question: "What makes a Tableau dashboard still useful after a few months?", outline: [point("L4", "monthly dashboards in Tableau", "Describe the monthly dashboards built in Tableau")] },
    { question: "How do you handle a request for one more chart?", outline: [point("L4", "operations team", "If asked about one more chart, say how you would decide")] },
  ],
};
