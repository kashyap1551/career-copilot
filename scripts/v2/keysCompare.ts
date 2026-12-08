import fs from "node:fs";
import path from "node:path";
import { keyRuleFindings } from "../../lib/v2/keysRule";
import { KEYS_DIR, prepare } from "./day0Prepare";
import { loadRun, score } from "./day0Main";

// CR-45c part B: `npx tsx scripts/v2/keysCompare.ts --audit` lists the key rows that break the rule (pair, requirement id, group, type: never the words);
// `npx tsx scripts/v2/keysCompare.ts --compare <saved dir> <old keys dir>` scores the saved answers of a run against the keys before and after the amendment and prints the
// two columns. Saved answers only: no AI call, no network. The numbers are all it prints.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);
const args = process.argv.slice(2);

function audit(dir: string) {
  const { prepared, problems } = prepare(read, dir);
  if (!prepared) throw new Error(`keys not ready: ${problems.join("; ")}`);
  const lines: string[] = [];
  for (const { key, ad } of prepared.pairs) for (const f of keyRuleFindings(ad.key, key)) lines.push(`${f.pair} ${f.requirement} ${f.group} ${f.type} ${f.kind.toUpperCase()}`);
  return lines;
}

if (args[0] === "--audit") {
  const lines = audit(args[1] ?? KEYS_DIR);
  console.log(lines.length === 0 ? "No row breaks the rule." : lines.join("\n"));
} else if (args[0] === "--compare") {
  const dir = args[1];
  const oldKeys = args[2];
  const before = prepare(read, oldKeys);
  const after = prepare(read, KEYS_DIR);
  if (!before.prepared || !after.prepared) throw new Error(`keys not ready: ${[...before.problems, ...after.problems].join("; ")}`);
  for (const label of ["A", "B"] as const) {
    if (read(`${dir}/${label}/cv-owner.json`) === null) continue;
    const rows = [before.prepared, after.prepared].map((p) => {
      const run = loadRun(label, p, dir, read);
      return score(label, p, run, run.costs.reduce((n, c) => n + c.tokens, 0));
    });
    console.log(`\n### Model ${label} (${dir})\n\n| Bar | Keys before | Keys after |\n|---|---|---|`);
    rows[0].bars.forEach((b, i) => console.log(`| ${b.name} | ${b.shown}${b.met ? "" : " (not met)"} | ${rows[1].bars[i].shown}${rows[1].bars[i].met ? "" : " (not met)"} |`));
    console.log("\n| Pair | Key level before | Key level after | Model level (before keys) | Model level (after keys) |\n|---|---|---|---|---|");
    rows[0].pairs.forEach((p, i) => console.log(`| ${p.pairId} | ${p.keyLevel} | ${rows[1].pairs[i].keyLevel} | ${p.aiLevel} | ${rows[1].pairs[i].aiLevel} |`));
  }
} else {
  console.error("Use --audit [keys dir] or --compare <saved dir> <old keys dir>.");
  process.exitCode = 1;
}
