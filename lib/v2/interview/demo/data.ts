// CR-90: what a model would answer for three of the market demo's invented ads (lib/v2/market/demo/data.ts): for each skill, the question and the points the first time it is asked about, and the second
// time. Hand-written. build.ts puts them through the same checker as a real answer. EVERY SENTENCE HERE IS DRAFT until the owner approves it.

export type DemoAsk = { question: string; outline: { line: string; quote: string; say: string }[] };

const point = (line: string, quote: string, say: string) => ({ line, quote, say });

export const DEMO_INTERVIEW: Record<string, [DemoAsk, DemoAsk]> = {
  SQL: [
    { question: "How do you make sure an SQL query returns the right orders?", outline: [point("L3", "SQL queries to reconcile order data", "Describe what had to match and how mismatches showed up")] },
    { question: "Tell me about a query that joined data from more than one place.", outline: [point("L3", "across three warehouses", "Name the three sources and say what made joining them hard")] },
  ],
  Excel: [
    { question: "How is a weekly forecast built in Excel when the inputs change late?", outline: [point("L5", "with pivot tables and lookups", "Walk through how the sheet is updated each week and which job each tool does")] },
    { question: "When would you stop using Excel for a task?", outline: [point("L5", "Excel", "Start from the forecast and say where the sheet gets slow or fragile"), point("L3", "SQL queries", "Contrast it with the work done in queries")] },
  ],
  Forecasting: [
    { question: "How do you judge whether a capacity forecast was any good?", outline: [point("L5", "weekly capacity forecast", "Explain how the forecast was compared with what happened"), point("L6", "weekly delivery review meeting", "Say where the gaps were talked about")] },
    { question: "What do you do when the forecast and the warehouse disagree?", outline: [point("L6", "warehouse leads", "Describe how a disagreement gets raised and settled"), point("L5", "capacity forecast", "Say what gets changed in the forecast afterwards")] },
  ],
  "Power BI": [
    { question: "How would you learn Power BI well enough to build our reports?", outline: [point("L4", "monthly dashboards in Tableau", "Start from the dashboards and say what carries over to a new tool")] },
    { question: "Which report would you rebuild first if we moved to Power BI, and why?", outline: [point("L4", "dashboards in Tableau for the operations team", "Pick one dashboard and say who reads it")] },
  ],
  "Data visualisation": [
    { question: "How do you decide which chart a busy manager sees first?", outline: [point("L4", "monthly dashboards in Tableau", "Describe what the first view showed and why")] },
    { question: "Tell me about a chart that was misread and what you would change.", outline: [point("L4", "dashboards in Tableau", "Choose one chart and say how it could be read wrongly"), point("L6", "weekly delivery review meeting", "Say where questions about it would come up")] },
  ],
  Python: [
    { question: "How far does your Python go, and what would you want to learn next?", outline: [point("L10", "cleaned survey data with Python", "Say plainly that this was a course project and what the cleaning involved")] },
    { question: "How would you clean and join two messy files in Python?", outline: [point("L10", "cleaned survey data", "Explain the steps taken on the survey data"), point("L3", "reconcile order data", "Add how mismatched records were handled in queries")] },
  ],
  Tableau: [
    { question: "What makes a Tableau dashboard still useful after a few months?", outline: [point("L4", "monthly dashboards in Tableau", "Describe what kept it in use each month")] },
    { question: "How do you handle a request for one more chart?", outline: [point("L4", "operations team", "Say how the team's requests were weighed")] },
  ],
};
