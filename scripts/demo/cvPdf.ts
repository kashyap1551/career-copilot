// npm run demo:cv-pdf (CR-120): writes the invented demo CV as a PDF (fixtures/demo/demo-cv.pdf) and what the CV file check says about it (lib/v2/demo/atsReport.json), by the app's own code. No AI, no network.
import { mkdirSync, writeFileSync } from "node:fs";
import { checkPdf } from "../../lib/v2/ats/check";
import { readPdf } from "../../lib/v2/ats/read";
import { buildPdf } from "../ats/pdfWriter";
import { DEMO_CV_PAGES } from "./cvPdfPages";

async function main() {
  const bytes = buildPdf(DEMO_CV_PAGES);
  mkdirSync("fixtures/demo", { recursive: true });
  writeFileSync("fixtures/demo/demo-cv.pdf", bytes);
  const report = checkPdf(await readPdf(bytes));
  writeFileSync("lib/v2/demo/atsReport.json", `${JSON.stringify(report, null, 1)}\n`);
  console.log(`The demo CV PDF and its check written: ${report.checks.map((c) => `${c.id} ${c.status}`).join(", ")}.`);
}
main().catch(() => {
  console.error("The demo CV PDF could not be made.");
  process.exitCode = 1;
});
