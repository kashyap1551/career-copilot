import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";

// Invented material for the CR-32 tests (not a test file). The person has two CV lines, numbered as on the page; the ad asks four things.
export const L3 = "Wrote SQL queries for the weekly report";
export const L4 = "Helped prepare 12 monthly charts for the team";

export const REQUEST: PackRequest = {
  title: "Report Analyst",
  company: "Imaginary Harbour Ltd",
  language: "en", // CR-33: decided by code from the requirement lines
  address: null,
  requirements: [
    { id: 1, text: "You write SQL queries.", importance: "must", result: "met", lines: [3] },
    { id: 2, text: "You know Power BI.", importance: "must", result: "missing", lines: [] },
    { id: 3, text: "You present figures.", importance: "must", result: "partly", lines: [4] },
    { id: 4, text: "Tableau is a plus.", importance: "nice", result: "missing", lines: [] },
  ],
  lines: [
    { n: 3, text: L3 },
    { n: 4, text: L4 },
  ],
};

export const GERMAN: PackRequest = {
  title: "Berichtsanalyst",
  company: "Erfundene Hafen GmbH",
  language: "de",
  address: "du",
  requirements: [
    { id: 1, text: "Du schreibst Abfragen mit SQL und liest die Daten.", importance: "must", result: "met", lines: [2] },
    { id: 2, text: "Du hast Erfahrung mit der Erstellung von Berichten für das Team.", importance: "must", result: "missing", lines: [] },
  ],
  lines: [{ n: 2, text: "Abfragen in SQL für den Wochenbericht geschrieben" }],
};

export const point = (text: string, line = 3, quote = "Wrote SQL queries") => ({ text, line, quote });
export const question = (q: string, points = [point("Speak about the weekly report.")], requirement: number | null = null) => ({ question: q, requirement, points });
export const answer = (over: Partial<PackAnswer> = {}): PackAnswer => ({ questions: [], gaps: [], ask: [], whyMe: [], ...over });
