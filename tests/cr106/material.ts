import type { AdReadE } from "@/lib/v2/schemasE";
import type { MatchAnswer } from "@/lib/v2/schemas";

// CR-106: the invented ad and the stand-in answers for the header-line tests and the browser test. Invented firm and invented words; shaped like the owner's real ad (a job title with "(all genders)" and a city
// in the first line, the company in the second) and sharing none of its words.
export const TITLE_LINE = "Working Student Customer Insights & Analytics (all genders), Hamburg";
export const COMPANY_LINE = "Northwind Appliances GmbH";
export const AD = `${TITLE_LINE}
${COMPANY_LINE}

We help households choose the right appliances.
What you do
- Prepare weekly customer reports
What you bring
- Experience with Excel
- Enrolled at a university
- A team player`;

export const none = null;
export const req = (group: "must" | "nice", type: "tool" | "experience" | "education" | "quality", quote: string) => ({ group, type, quote, summary: quote, logistics: none });
export const READ: AdReadE = {
  title: "Working Student Customer Insights & Analytics (all genders)",
  company: COMPANY_LINE,
  requirements: [
    req("must", "experience", TITLE_LINE), // the bug: the title line read as a requirement
    req("must", "tool", "Experience with Excel"),
    req("must", "education", "Enrolled at a university"),
    req("nice", "quality", "A team player"),
  ],
};


export const MATCH: MatchAnswer = {
  results: [
    { requirement: "R1", status: "met", lines: ["L3"], quote: "Excel", reason: "Excel is used for the weekly reports." },
    { requirement: "R2", status: "missing", lines: [], quote: null, reason: "The CV shows no study." },
    { requirement: "R3", status: "met", lines: ["L3"], quote: "weekly sales reports", reason: "Reports suggest teamwork." },
  ],
};

