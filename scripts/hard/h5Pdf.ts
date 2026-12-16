// CR-105: the H5 CV as a PDF in two columns (invented; reserved fakes only). The left column holds the skills, the right one the experience and the education.
// Written ROW BY ROW (the left line, then the line beside it), the way many two-column CVs are saved: a reader that follows the file reads across both columns.
import type { PageSpec, Run } from "../ats/pdfWriter";
import { EMAIL, NAME, PHONE } from "../ats/fixtures";

const HEADINGS = /^(Skills|Experience|Education)$/;
const LEFT = ["Skills", "Handheld scanners and stock counts", "Excel for stock lists", "German (native), English (B2)"];
const RIGHT = [
  "Experience",
  "Warehouse Operator, Pellmere Supplies GmbH, 2020 - 2025",
  "Planned and checked 30 outgoing deliveries a day",
  "Counted stock every month with handheld scanners and",
  "the Pallet-IQ stock system",
  "Kept the stock lists in Excel and fixed the differences",
  "Trained two new colleagues",
  "Education",
  "Vocational training as a warehouse logistics",
  "clerk, 2020",
];

const at = (text: string, x: number, i: number): Run => ({ text, x, y: 710 - i * 16, ...(HEADINGS.test(text) ? { size: 13, font: "bold" as const } : {}) });

const head: Run[] = [
  { text: NAME, x: 50, y: 790, size: 22, font: "bold" },
  { text: "Warehouse Operator", x: 50, y: 770, size: 12 },
  { text: `${EMAIL} | ${PHONE}`, x: 50, y: 752 },
];
const rows: Run[] = Array.from({ length: Math.max(LEFT.length, RIGHT.length) }, (_, i) => [LEFT[i] ? at(LEFT[i], 50, i) : null, RIGHT[i] ? at(RIGHT[i], 270, i) : null]).flat().filter((r): r is Run => r !== null);

export const H5_PDF: PageSpec[] = [{ runs: [...head, ...rows] }];
