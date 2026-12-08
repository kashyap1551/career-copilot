import fs from "node:fs";
import path from "node:path";
import { checkAdRead, checkMatch, type CheckedRequirement } from "../../lib/v2/check";
import type { AdKey } from "../../lib/v2/keys";
import { matchRows, type MatchRow } from "../../lib/v2/matchErrors";
import { renderMatchErrors, type ErrorRun } from "../../lib/v2/matchErrorsReport";
import type { AdRead, MatchAnswer } from "../../lib/v2/schemas";
import { mapKeyToRead } from "../../lib/v2/score";
import { prepare } from "./day0Prepare";
import { loadRun } from "./day0Main";

// CR-47 part A: `npx tsx scripts/v2/matchErrors.ts` writes docs/v2/MATCH-ERRORS.md from the saved answers of Day 0B (qwen) and Day 0 (gpt-oss-120b). Saved answers only:
// no AI call, no network, no settings file. The file holds counts and ids, never ad or CV words.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);
const { prepared, problems } = prepare(read);
if (!prepared) throw new Error(`the set or its keys are not ready: ${problems.join("; ")}`);

// the AI's requirement id that the key's requirement was lined up with
function readIdOf(key: AdKey, checked: CheckedRequirement[], keyId: string): string {
  const map = mapKeyToRead(key, checked);
  return checked[map[key.requirements.findIndex((k) => k.id === keyId)]].id;
}

function runOf(title: string, model: string, source: string, label: "A" | "B", dir: string): ErrorRun {
  const run = loadRun(label, prepared!, dir, read);
  const rows: MatchRow[] = [];
  const without: string[] = [];
  let echoedNoResult = 0;
  for (const { pair, ad, cv, key } of prepared!.pairs) {
    const answer = run.matches[pair.id]?.data as MatchAnswer | undefined;
    const reading = run.ads[ad.id]?.data as AdRead | undefined;
    if (!answer || !reading) {
      without.push(pair.id);
      continue;
    }
    const checked = checkAdRead(reading, ad.text);
    const results = checkMatch(answer, checked.filter((c) => c.inAd).map((c) => c.id), cv.lines.lines);
    const made = matchRows(key, ad.key, checked, results);
    // a result whose requirement field starts with an id but holds more: "R3: [must, tool] ..."
    const echoed = new Set<string>();
    for (const r of answer.results) {
      const m = /^(R\d+)\b/.exec(r.requirement);
      if (m && m[0] !== r.requirement) echoed.add(m[1]);
    }
    echoedNoResult += made.filter((r) => r.cause === "no-result" && echoed.has(readIdOf(ad.key, checked, r.requirement))).length;
    rows.push(...made);
  }
  return { title, model, source, rows, pairsWithoutAnswer: without, echoedNoResult };
}

const runs = [
  runOf("qwen/qwen3.8-27b, Day 0B", "qwen/qwen3.8-27b", "Day 0B, the second prompts (docs/v2/DAY0B-QWEN-RESULTS.md)", "A", "local-data/v2-day0b"),
  runOf("openai/gpt-oss-120b, Day 0", "openai/gpt-oss-120b", "Day 0, the first prompts (docs/v2/DAY0-RESULTS.md, model B)", "B", "local-data/v2-day0"),
];
fs.writeFileSync(path.join(root, "docs/v2/MATCH-ERRORS.md"), renderMatchErrors(runs));
for (const r of runs) console.log(`${r.title}: ${r.rows.length} key requirements, ${r.rows.filter((x) => x.ai !== "none").length} lined up, ${r.rows.filter((x) => x.cause !== null && x.cause !== "not-aligned").length} disagree, ${r.rows.filter((x) => x.cause === "no-result").length} with no result (${r.echoedNoResult} echoed)`);
