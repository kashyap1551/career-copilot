// npm run ats:exports (CR-109): prints the three HTML pages of scripts/ats/exports/ to PDF with Chromium (the PDF engine of Google Docs, Canva-style web editors and any "print to PDF" of Chrome).
// By hand, on a Mac. No AI, no network. The saved PDFs in fixtures/ats-exports/ are the test files; tests read those and never run this.
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";

const PAGES = ["docs-like", "design-two-column", "design-scattered"];
async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const name of PAGES) {
    await page.setContent(readFileSync(`scripts/ats/exports/${name}.html`, "utf8"), { waitUntil: "load" });
    writeFileSync(`fixtures/ats-exports/chromium-${name}.pdf`, await page.pdf({ preferCSSPageSize: true, printBackground: true }));
  }
  await browser.close();
  console.log(`${PAGES.length} PDFs written to fixtures/ats-exports/`);
}
void main();
