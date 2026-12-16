// CR-120: the invented demo CV as a PDF page (fixtures/demo/demo-cv.pdf), for the CV file check shown on /demo. The person (Alex Example), the firms and the lines are the demo CV's own (lib/demo/data.ts);
// the one email address and phone number are the reserved fakes. One column, written top to bottom. It has no Education and no Skills heading because the demo CV has neither, so the check says "look" for the headings.
// A test (tests/cr120/ats.test.ts) checks that the committed file is exactly what `npm run demo:cv-pdf` writes from this.

import { DEMO_CV_LINES } from "../../lib/demo/data";
import type { PageSpec, Run } from "../ats/pdfWriter";

export const DEMO_PDF_EMAIL = "jane.sample@example.com";
export const DEMO_PDF_PHONE = "+49 30 0000000";

const [first, ...rest] = DEMO_CV_LINES; // "Alex Example, Reporting Analyst, Exampleville"
const [name, ...titleParts] = first.split(", ");
const heading = (text: string, y: number): Run => ({ text, x: 50, y, size: 13, font: "bold" });
const line = (text: string, y: number): Run => ({ text, x: 50, y });

export const DEMO_CV_PAGES: PageSpec[] = [
  {
    runs: [
      { text: name, x: 50, y: 790, size: 22, font: "bold" },
      { text: titleParts.join(", "), x: 50, y: 770, size: 12 },
      line(`${DEMO_PDF_EMAIL} | ${DEMO_PDF_PHONE}`, 752),
      heading("Experience", 720),
      line(rest[0], 702), // 2022-2025 Reporting Analyst
      line(rest[1], 687),
      line(rest[2], 672),
      line(rest[3], 657),
      line(rest[4], 637), // 2020-2022 Junior Assistant
      line(rest[5], 622),
      line(rest[6], 590), // Languages
    ],
  },
];
