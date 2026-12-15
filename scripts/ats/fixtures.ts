// CR-89: the invented CVs of the CV file check, as page descriptions. Jane Sample is made up; the email, the phone number and the web address are reserved fakes.
// "good" passes every check. Each other file is "good" with ONE thing changed, so that one check fails (the name of the file says which).

import type { LinkBox, PageSpec, Run } from "./pdfWriter";

export const NAME = "Jane Sample";
export const EMAIL = "jane.sample@example.com";
export const PHONE = "+49 30 0000000";
export const WEB = "www.example.com/jane-sample";

const name: Run = { text: NAME, x: 50, y: 790, size: 22, font: "bold" };
const title: Run = { text: "Data Assistant", x: 50, y: 770, size: 12 };
const contact: Run = { text: `${EMAIL} | ${PHONE}`, x: 50, y: 752 };
const web: Run = { text: WEB, x: 50, y: 738 };
const webLink: LinkBox = { url: `https://${WEB}`, x: 50, y: 736, width: 150 };

const heading = (text: string, y: number, x = 50): Run => ({ text, x, y, size: 13, font: "bold" });
const line = (text: string, y: number, x = 50): Run => ({ text, x, y });

const headings = (experience: string, education: string, skills: string): Run[] => [heading(experience, 710), heading(education, 640), heading(skills, 595)];
const body: Run[] = [
  line("Data Assistant, Imaginary Retail GmbH, 2021 - 2024", 692),
  line("Built weekly sales reports in Excel with pivot tables", 677),
  line("Wrote SQL queries to pull order data for the finance team", 662),
  line("BSc Business Administration, Sampletown University, 2020", 622),
  line("Excel, SQL, Python", 577),
];

// the reading order of the page: top to bottom
const inOrder = (runs: Run[]) => [...runs].sort((a, b) => b.y - a.y);

const cv = (over: { name?: Run; contact?: Run | null; web?: Run | null; headings?: Run[]; body?: Run[] } = {}): Run[] =>
  inOrder(
    [over.name ?? name, title, over.contact === undefined ? contact : over.contact, over.web === undefined ? web : over.web, ...(over.headings ?? headings("Experience", "Education", "Skills")), ...(over.body ?? body)].filter(
      (r): r is Run => r !== null,
    ),
  );

// two columns, written ROW BY ROW: the left line, then the line beside it
const LEFT = ["Experience", "Data Assistant at Imaginary Retail", "Built weekly sales reports", "Wrote queries for finance", "Checked stock figures monthly", "Trained two new colleagues"];
const RIGHT = ["Skills", "Excel and pivot tables", "SQL for order data", "Python for cleaning files", "Education", "BSc Business Administration"];
const columnRun = (text: string, x: number, i: number): Run => (/^(Experience|Skills|Education)$/.test(text) ? heading(text, 700 - i * 16, x) : line(text, 700 - i * 16, x));
export const columnsByRow: Run[] = LEFT.flatMap((l, i) => [columnRun(l, 50, i), columnRun(RIGHT[i], 320, i)]);
// the same page written COLUMN BY COLUMN: all of the left, then all of the right
export const columnsByColumn: Run[] = [...LEFT.map((l, i) => columnRun(l, 50, i)), ...RIGHT.map((r, i) => columnRun(r, 320, i))];

export const FIXTURES: Record<string, PageSpec[]> = {
  good: [{ runs: cv(), links: [webLink] }],
  "picture-only": [{ picture: true }],
  "name-letters-apart": [{ runs: cv({ name: { ...name, text: "J A N E  S A M P L E" } }), links: [webLink] }],
  "no-standard-headings": [{ runs: cv({ headings: headings("My journey", "Where I learned", "What I bring") }), links: [webLink] }],
  "no-contact-details": [{ runs: cv({ contact: null, web: null }) }],
  "type3-font": [{ runs: cv({ body: body.map((r) => ({ ...r, font: "type3" })) }), links: [webLink] }],
  "unreadable-letters": [{ runs: cv({ body: body.map((r) => ({ ...r, font: "unreadable" })) }), links: [webLink] }],
  "two-columns": [{ runs: [name, title, contact, web, ...columnsByRow], links: [webLink] }],
  "link-not-clickable": [{ runs: cv() }],
};
