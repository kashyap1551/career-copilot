import fs from "node:fs";
import path from "node:path";
import { checkAdRead } from "../../lib/v2/check";
import { checkMatchWithRule } from "../../lib/v2/cantTellRule";
import type { AdRead, CvRead, MatchAnswer } from "../../lib/v2/schemas";
import type { Bar } from "../../lib/v2/score";
import { loadRun, score } from "./day0Main";
import { prepare } from "./day0Prepare";
import { withFacts, type PosthocFacts } from "./posthocCr53";

// CR-53 part C: `npx tsx scripts/v2/rescoreCr53.ts` scores Day 0C's SAVED answers of model B (Claude Sonnet 5.5; local-data/v2-day0c/B, no new call, no network, no settings file) four ways and writes
// docs/v2/DAY0C-POSTHOC-CR53.md. POST HOC: both rules were decided after B's answers were seen. The scoring is the one of Day 0C (the id read, the can't-tell rule, the language rule) against the keys
// of Day 0C (fixtures/answer-keys/v2, not changed). The logistics facts of the 13 old rows come from the reviewer's hand work of CR-52, a git-ignored file (local-data/v2-review/posthoc-facts.json):
// B's old readings hold none. Nothing here decides anything: SET-2 decides. Counts, pair ids and requirement ids only; no word of an ad, a CV or a key.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);
const FACTS = "local-data/v2-review/posthoc-facts.json";
const OUT = "docs/v2/DAY0C-POSTHOC-CR53.md";

const { prepared, problems } = prepare(read);
if (!prepared) throw new Error(`the set or its keys are not ready: ${problems.join("; ")}`);
const factsText = read(FACTS);
if (factsText === null) throw new Error(`${FACTS} is missing (the reviewer's hand work of CR-52; it is a local file)`);
const facts = JSON.parse(factsText) as PosthocFacts;
const blind = JSON.parse(read("local-data/v2-day0c/blind.json") ?? "{}") as Record<string, string>;
if (blind.B !== "anthropic/claude-sonnet-5.5") throw new Error("letter B is not Claude Sonnet 5.5 in local-data/v2-day0c/blind.json");

const saved = loadRun("B", prepared, "local-data/v2-day0c", read);
const filled = withFacts(saved, prepared, facts);
const BASE = { cantTell: true, readIds: true, languageRule: true } as const; // Day 0C's own scoring
const variants = [
  { name: "Day 0C as scored", run: saved, rule: { ...BASE } },
  { name: "Qualities by code (post hoc)", run: saved, rule: { ...BASE, qualityRule: true } },
  { name: "Logistics by the CR-52 rule (post hoc)", run: filled.run, rule: { ...BASE, logisticsRule: true } },
  { name: "Both (post hoc)", run: filled.run, rule: { ...BASE, logisticsRule: true, qualityRule: true } },
];
const scored = variants.map((v) => score("B", prepared, v.run, 0, v.rule));
const SHOWN = [
  "Matching: status agrees with the key",
  "Matching: has evidence or none agrees",
  "Verdict: same level as the key",
  "Verdict: within one level in every pair",
  "Verdict: beats always answering the most common key level",
  "Verdict: never one with fewer than 3 judged",
];
const bar = (r: (typeof scored)[number], name: string): Bar => {
  const b = r.bars.find((x) => x.name === name);
  if (!b) throw new Error(`no bar "${name}"`);
  return b;
};
const ok = (b: Bar) => `${b.shown}${b.met ? "" : " (not met)"}`;

const out: string[] = [
  "# Post hoc rescore of Day 0C's answers of model B (CR-53)",
  "",
  "**POST HOC. Scored again from the saved answers of model B (Claude Sonnet 5.5): no new AI call, no network.** Both rules below were decided **after** B's answers were seen, so the numbers are a measure on old answers and **decide nothing**: SET-2 decides (docs/v2/SET-2-PLAN.md). The keys are Day 0C's, not changed. The first column is Day 0C's own scoring and must equal its table (docs/v2/DAY0C-RESULTS.md). Counts and ids only.",
  "",
  "- **Qualities by code (post hoc):** every requirement of type quality is \"can't tell\", whatever the model said (lib/v2/qualityRule.ts). The lines the model cited stay as hints, never scored.",
  "- **Logistics by the CR-52 rule (post hoc):** each requirement the model typed logistics gets its status from lib/v2/logisticsRule.ts. B's old readings hold no facts, so the facts of the 13 old rows are the reviewer's, worked out by hand in CR-52 (a local file); a logistics row with no facts is \"can't tell\".",
  "",
  `| Bar | ${variants.map((v) => v.name).join(" | ")} |`,
  `|---|${variants.map(() => "---").join("|")}|`,
  ...SHOWN.map((n) => `| ${n} | ${scored.map((r) => ok(bar(r, n))).join(" | ")} |`),
  `| Every bar met | ${scored.map((r) => (r.bars.every((b) => b.met) ? "yes" : "no")).join(" | ")} |`,
  "",
  `| Pair | Key level | ${variants.map((v) => v.name).join(" | ")} |`,
  `|---|---|${variants.map(() => "---").join("|")}|`,
  ...scored[0].pairs.map((p, i) => `| ${p.pairId} | ${p.keyLevel} | ${scored.map((r) => r.pairs[i].aiLevel).join(" | ")} |`),
  "",
];

// what the two rules touched: counts, and the 13 rows by pair and requirement id
let qualityRows = 0;
let qualityChanged = 0;
let logisticsTyped = 0;
for (const { pair, ad, cv } of prepared.pairs) {
  const answer = saved.matches[pair.id]?.data as MatchAnswer | undefined;
  const reading = saved.ads[ad.id]?.data as AdRead | undefined;
  if (!answer || !reading) continue;
  const real = checkAdRead(reading, ad.text).filter((c) => c.inAd);
  const reqs = real.map((c) => ({ id: c.id, type: c.type, quote: c.quote }));
  const languages = (saved.cvs[cv.id]?.data as CvRead | undefined)?.languages;
  const opts = { cantTell: true, readIds: true, ...(languages ? { languages } : {}) };
  const before = checkMatchWithRule(answer, reqs, cv.lines.lines, opts);
  const after = checkMatchWithRule(answer, reqs, cv.lines.lines, { ...opts, qualities: true });
  reqs.forEach((r, i) => {
    if (r.type === "quality") {
      qualityRows++;
      if (before[i].status !== after[i].status) qualityChanged++;
    }
    if (r.type === "logistics") logisticsTyped++;
  });
}
// what the old keys say for the quality rows (every key row of type quality, by status): the old keys were written before the rule, so they are not all "can't tell"
const keyQuality = new Map<string, number>();
for (const { ad, key } of prepared.pairs) ad.key.requirements.forEach((r, i) => r.type === "quality" && keyQuality.set(key.rows[i].status, (keyQuality.get(key.rows[i].status) ?? 0) + 1));
const keyQualityTotal = [...keyQuality.values()].reduce((a, b) => a + b, 0);
out.push(
  `Qualities in the old keys: ${keyQualityTotal} key rows of type quality in the 12 pairs; the key says ${["met", "partly", "missing", "cant_tell"].map((s) => `${s.replace("cant_tell", "can't tell")} ${keyQuality.get(s) ?? 0}`).join(", ")}. The rule says can't tell for all of them, so against these keys it can only agree where the key says can't tell; the keys of SET-2 follow the rule (docs/DECISIONS.md, CR-53).`,
  `Qualities: the model found ${qualityRows} requirements of type quality in the 12 ads; code changed the status of ${qualityChanged} of them (the others were already can't tell).`,
  `Logistics: the model typed ${logisticsTyped} requirements as logistics in the 12 ads; the reviewer's facts reach ${filled.rows.filter((r) => r.ruleApplies).length} of the 13 old key rows (a row the model typed as something else, or did not find, is not decided by the rule).`,
  "",
  "| Pair | Key requirement | Model's requirement | Model's type | The rule applies |",
  "|---|---|---|---|---|",
  ...filled.rows.map((r) => `| ${r.pair} | ${r.req} | ${r.modelRequirement ?? "not found"} | ${r.modelType ?? "-"} | ${r.ruleApplies ? "yes" : "no"} |`),
  "",
);
fs.writeFileSync(path.join(root, OUT), out.join("\n"));
console.log(`${OUT}: written`);
