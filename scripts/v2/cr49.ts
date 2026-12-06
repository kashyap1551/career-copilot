import fs from "node:fs";
import path from "node:path";
import { checkAdRead } from "../../lib/v2/check";
import { checkMatchWithRule, type RuledResult } from "../../lib/v2/cantTellRule";
import { matchRows } from "../../lib/v2/matchErrors";
import { renderMatch1Section, withSection49, type Detail } from "../../lib/v2/match1Errors";
import type { AdRead, MatchAnswer } from "../../lib/v2/schemas";
import { mapKeyToRead } from "../../lib/v2/score";
import type { Status } from "../../lib/v2/verdict";
import { buildPairWhy, renderVerdicts, type KeyRow, type PairWhy } from "../../lib/v2/verdictWhyReport";
import type { WhyRow } from "../../lib/v2/verdictWhy";
import { costOf, loadRun, score, type ModelRun, type Saved } from "./day0Main";
import { prepare } from "./day0Prepare";
import { DEFAULT_RULE, MATCH1_DIR, READINGS_DIR } from "./match1Main";

// CR-49 parts B and C: `npx tsx scripts/v2/cr49.ts` writes docs/v2/MATCH-VERDICTS.md (why the verdicts are too generous) and adds the section "MATCH-1, Qwen, fresh" to docs/v2/MATCH-ERRORS.md,
// from the saved answers of the fresh MATCH-1 run. Saved answers only: no AI call, no network, no settings file. Ids, statuses and counts; never a word of an ad or a CV.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);
const { prepared: p, problems } = prepare(read);
if (!p) throw new Error(`the set or its keys are not ready: ${problems.join("; ")}`);

const MODEL = "qwen/qwen3.8-27b";
const FOLDER = `${MATCH1_DIR}/qwen-qwen3.8-27b`;
const base = loadRun("A", p, READINGS_DIR, read);
const run: ModelRun = { cvs: base.cvs, ads: base.ads, matches: {}, costs: base.costs.filter((c) => c.kind !== "match") }; // as match1Run: the readings' calls, then this run's matchings
for (const { pair, ad } of p.pairs) {
  const text = base.ads[ad.id]?.data ? read(`${FOLDER}/match-${pair.id}.json`) : null;
  const saved = text === null ? null : (JSON.parse(text) as Saved);
  run.matches[pair.id] = saved;
  if (saved) run.costs.push(costOf("match", pair.id, saved));
}
const scored = score("A", p, run, 0, DEFAULT_RULE);
if (scored.incomplete) throw new Error("the run is incomplete; nothing is written");

const details: Detail[] = [];
const whys: PairWhy[] = [];
for (const { pair, ad, cv, key } of p.pairs) {
  const reading = run.ads[ad.id]?.data as AdRead | undefined;
  const answer = run.matches[pair.id]?.data as MatchAnswer | undefined;
  if (!reading || !answer) throw new Error(`${pair.id}: no saved answer`);
  const checked = checkAdRead(reading, ad.text);
  const real = checked.filter((c) => c.inAd);
  const results: RuledResult[] = checkMatchWithRule(answer, real.map((c) => ({ id: c.id, type: c.type })), cv.lines.lines, DEFAULT_RULE);
  const map = mapKeyToRead(ad.key, checked);
  const keyStatus = (id: string): Status => key.rows.find((r) => r.requirement === id)!.status;

  // part C: one detail row for each key requirement
  const rows = matchRows(key, ad.key, checked, results);
  ad.key.requirements.forEach((k, i) => {
    const found = map[i] >= 0 ? checked[map[i]] : null;
    const result = found ? results.find((r) => r.requirement === found.id) : undefined;
    details.push({ ...rows[i], rule: result ? result.rule : null, keyLines: key.rows.find((r) => r.requirement === k.id)!.lines, modelLines: result ? result.lines : [], modelType: found ? found.type : null });
  });

  // part B: the model's items, each with the key's status when the key has that requirement
  const keyOf = new Map<string, string>();
  ad.key.requirements.forEach((k, i) => {
    if (map[i] >= 0 && !keyOf.has(checked[map[i]].id)) keyOf.set(checked[map[i]].id, k.id);
  });
  const aiRows: WhyRow[] = real.map((c) => {
    const kid = keyOf.get(c.id);
    return { id: kid ?? c.id, group: c.group, type: c.type, ai: results.find((r) => r.requirement === c.id)?.status ?? "cant_tell", key: kid ? keyStatus(kid) : null };
  });
  const keyRows: KeyRow[] = ad.key.requirements.map((k) => ({ id: k.id, group: k.group, type: k.type, status: keyStatus(k.id) }));
  const sp = scored.pairs.find((x) => x.pairId === pair.id)!;
  whys.push(buildPairWhy({ pair: pair.id, scoredKeyLevel: sp.keyLevel, scoredAiLevel: sp.aiLevel, keyRows, aiRows }));
}

const compared = details.filter((d) => d.ai !== "none");
const agree = compared.filter((d) => d.ai === d.key).length;
console.log(`compared ${compared.length}, agree ${agree} (${((100 * agree) / compared.length).toFixed(1)}%), disagree ${compared.length - agree}`);
if (compared.length !== 161 || agree !== 118) throw new Error(`the saved run does not give the 118 of 161 of docs/v2/MATCH-1-RESULTS.md (got ${agree} of ${compared.length}); nothing is written`);

fs.writeFileSync(path.join(root, "docs/v2/MATCH-VERDICTS.md"), `${renderVerdicts({ model: MODEL, pairs: whys }).replace(/\n*$/, "")}\n`);
const errorsPath = path.join(root, "docs/v2/MATCH-ERRORS.md");
fs.writeFileSync(errorsPath, withSection49(fs.readFileSync(errorsPath, "utf8"), renderMatch1Section({ model: MODEL, source: "MATCH-1 fresh run, docs/v2/MATCH-1-RESULTS.md", rows: details })));
for (const w of whys) console.log(`${w.pair}: key ${w.scoredKeyLevel} (from statuses ${w.keyFromStatuses}), model ${w.aiLevel}${w.warning ? ` WARNING ${w.warning}` : ""}`);
