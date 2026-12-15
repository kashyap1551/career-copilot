// npm run ats:fixtures (CR-89): writes the invented test CVs to fixtures/ats/. No AI, no network. A test (tests/ats/fixtures.test.ts) checks that the committed files are exactly what this writes.
import { mkdirSync, writeFileSync } from "node:fs";
import { FIXTURES } from "./fixtures";
import { buildPdf } from "./pdfWriter";

mkdirSync("fixtures/ats", { recursive: true });
for (const [file, pages] of Object.entries(FIXTURES)) writeFileSync(`fixtures/ats/${file}.pdf`, buildPdf(pages));
console.log(`${Object.keys(FIXTURES).length} invented CVs written to fixtures/ats/`);
