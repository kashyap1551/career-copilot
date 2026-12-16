// npm run ats:check -- <file.pdf> ... (CR-109): the seven checks of the CV file check on PDF files, printed as a table. By hand, no AI, no network. For the invented files of fixtures/ats-exports/;
// it prints what the check found (a name, an address), so do not point it at a real CV and paste the output anywhere.
import { readFileSync } from "node:fs";
import { checkPdf } from "../../lib/v2/ats/check";
import { readPdf } from "../../lib/v2/ats/read";

async function main() {
  for (const file of process.argv.slice(2)) {
    const report = checkPdf(await readPdf(new Uint8Array(readFileSync(file))));
    console.log(`\n${file}\n  ${report.checks.map((c) => `${c.id}=${c.status}`).join("  ")}`);
    for (const c of report.checks) if (c.status !== "pass") console.log(`  - ${c.id} ${c.status}: ${c.said}${c.found.length ? ` [${c.found.join(" | ")}]` : ""}`);
  }
}
void main();
