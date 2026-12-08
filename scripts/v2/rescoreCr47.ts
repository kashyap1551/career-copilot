import fs from "node:fs";
import path from "node:path";
import { withRescoredSection } from "../../lib/v2/rescoreReport";
import { loadRun } from "./day0Main";
import { prepare } from "./day0Prepare";
import { rescoreSection } from "./rescoreSection";

// CR-47 part B: `npx tsx scripts/v2/rescoreCr47.ts` scores the SAVED answers of Day 0B (qwen) and Day 0 (gpt-oss-120b) again with the CR-47 code steps and adds a section to each
// results file. `npx tsx scripts/v2/rescoreCr47.ts <saved dir> <label A|B> <model id> <results file>` does it for one run (the same command scores gpt-oss-120b's Day 0B once it is
// finished). No AI call, no network, no settings file. Counts only: no ad or CV words.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);
const { prepared, problems } = prepare(read);
if (!prepared) throw new Error(`the set or its keys are not ready: ${problems.join("; ")}`);

type Job = { dir: string; label: "A" | "B"; model: string; file: string };
const arg = process.argv.slice(2);
const jobs: Job[] =
  arg.length >= 4
    ? [{ dir: arg[0], label: arg[1] as "A" | "B", model: arg[2], file: arg[3] }]
    : [
        { dir: "local-data/v2-day0b", label: "A", model: "qwen/qwen3.8-27b", file: "docs/v2/DAY0B-QWEN-RESULTS.md" },
        { dir: "local-data/v2-day0", label: "B", model: "openai/gpt-oss-120b", file: "docs/v2/DAY0-RESULTS.md" },
      ];

const LEAD = "Scored again from the saved answers in this run's folder: **no new AI call**, the same keys, the same bars. **These steps were written after the results above were seen** (CR-47); the numbers are a measure on old answers, not a claim. A fresh run is still needed before any claim.";

for (const job of jobs) {
  const text = read(job.file);
  if (text === null) throw new Error(`${job.file} is not there`);
  const done = withRescoredSection(text, rescoreSection(prepared!, loadRun(job.label, prepared!, job.dir, read), job, LEAD));
  fs.writeFileSync(path.join(root, job.file), done);
  console.log(`${job.file}: section written (${done.length - text.length} characters added or replaced)`);
}
