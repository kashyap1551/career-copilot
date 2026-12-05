// CR-22: the pairs of the demo's ten ads as a visitor first sees them, worked out by hand from lib/demo/data.ts and the rules of the pairs BEFORE any code
// existed. The invented CV shows SQL on line 3, Tableau on line 4 and Excel on line 5, all three ticked at the start; a requirement gives a pair only when
// it is met; musts come before nice-to-haves, each in the ad's order. 3+1+2+2+1+1+2+1+2+0 = 15 pairs in 9 ads; the last ad asks only for two skills the
// invented person does not have.
export const HAND: { title: string; company: string; pairs: [requirement: string, line: number][] }[] = [
  { title: "Insight Analyst", company: "Quillon Foods Ltd", pairs: [["SQL is required.", 3], ["Tableau is required.", 4], ["Excel is a plus.", 5]] },
  { title: "Records Clerk", company: "Marrowby Freight Ltd", pairs: [["Excel is required.", 5]] },
  { title: "Revenue Analyst", company: "Tarnbridge Mills Ltd", pairs: [["SQL is required.", 3], ["Excel is required.", 5]] },
  { title: "BI Engineer", company: "Pellwick Print Ltd", pairs: [["SQL is required.", 3], ["Tableau is a plus.", 4]] },
  { title: "Budget Analyst", company: "Ostrander Glass Ltd", pairs: [["Excel is required.", 5]] },
  { title: "Data Platform Engineer", company: "Fenwick Quarry Ltd", pairs: [["SQL is required.", 3]] },
  { title: "Dashboard Specialist", company: "Corvane Tools Ltd", pairs: [["Tableau is required.", 4], ["SQL is a plus.", 3]] },
  { title: "Management Reporting Lead", company: "Haldane Paper Ltd", pairs: [["Excel is required.", 5]] },
  { title: "Site Coordinator", company: "Wexcombe Textiles Ltd", pairs: [["SQL is required.", 3], ["Tableau is required.", 4]] },
  { title: "Campaign Analyst", company: "Yarrowdale Games Ltd", pairs: [] },
];
