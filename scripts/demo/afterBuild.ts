import fs from "node:fs";
import path from "node:path";
import { buildPrepared, problemsOf } from "./afterRun";

// `npm run demo:after-build` (CR-120): FREE, no AI, no network. Turns the saved answers of `npm run demo:after` (local-data/demo-after/) into lib/v2/demo/preparedAfter.json, which the demo page shows. It refuses to write a
// file whose check (lib/v2/demo/after.ts) finds a problem. The owner reads the rating sheet (private/demo-after-rating-sheet.md) before he runs this and commits the file.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);

async function main(): Promise<number> {
  const prepared = buildPrepared(read);
  if (prepared.ads.length === 0) {
    console.error("No saved answers found in local-data/demo-after/. Nothing was written. (The run is `DEMO_AFTER_GO=yes npm run demo:after`, typed by the owner.)");
    return 1;
  }
  const problems = await problemsOf(prepared);
  if (problems.length > 0) {
    console.error(`The prepared set has problems; nothing was written:\n${problems.map((p) => `- ${p}`).join("\n")}`);
    return 1;
  }
  fs.writeFileSync(path.join(root, "lib/v2/demo/preparedAfter.json"), `${JSON.stringify(prepared, null, 1)}\n`);
  console.log(`lib/v2/demo/preparedAfter.json written for ${prepared.ads.map((a) => a.title).join(" and ")}. Read it, then commit it.`);
  return 0;
}
main().then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The build stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
