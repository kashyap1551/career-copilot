import fs from "node:fs";
import path from "node:path";
import { checkAdRead } from "../../lib/v2/check";
import { checkMatchWithRule } from "../../lib/v2/cantTellRule";
import { CR50_HEADING, withCr50Section } from "../../lib/v2/rescoreReport";
import type { AdRead, CvRead, MatchAnswer } from "../../lib/v2/schemas";
import { mapKeyToRead, type Bar } from "../../lib/v2/score";
import { match1Run, MATCH1_RESULTS } from "./match1Main";
import { prepare, type Prepared } from "./day0Prepare";
import { score } from "./day0Main";
import { V2_MODELS } from "../../lib/v2/models";

// CR-50 part B.4: `npx tsx scripts/v2/rescoreCr50.ts` scores Qwen's SAVED MATCH-1 answers (local-data/v2-match1/, no new call, no network, no settings file) four ways and adds the section
// "Rescored with the CR-50 rule and keys (no new call, post hoc)" to docs/v2/MATCH-1-RESULTS.md. The original table is never overwritten. Counts, pair ids and requirement ids only.
// Keys: the keys as they were before CR-50 (fixtures/answer-keys/v2-before-cr50, a copy on the owner's computer) and the amended ones (fixtures/answer-keys/v2).

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);
const OLD = "fixtures/answer-keys/v2-before-cr50";
const NEW = "fixtures/answer-keys/v2";
const target = { label: "A" as const, model: V2_MODELS[0], results: "" };

const old = prepare(read, OLD);
const fresh = prepare(read, NEW);
if (!old.prepared || !fresh.prepared) throw new Error(`the set or its keys are not ready: ${[...old.problems, ...fresh.problems].join("; ")}`);
const MODE = { candidates: false, hash: () => "", command: "", folder: (t: typeof target) => `local-data/v2-match1/${t.model.id.replace(/[^A-Za-z0-9.-]+/g, "-")}`, maxWaits: undefined, rule: undefined } as never;

const variants = [
  { name: "Original table (keys before CR-50, no language rule)", keys: old.prepared, language: false },
  { name: "Amended keys only", keys: fresh.prepared, language: false },
  { name: "Language rule only (keys before CR-50)", keys: old.prepared, language: true },
  { name: "Amended keys and the language rule", keys: fresh.prepared, language: true },
];
const run = (p: Prepared) => match1Run(target, p, read, MODE);
const scored = variants.map((v) => score("A", v.keys, run(v.keys), 0, { cantTell: true, readIds: true, languageRule: v.language }));
const SHOWN = [
  "Matching: status agrees with the key",
  "Matching: has evidence or none agrees",
  "Verdict: same level as the key",
  "Verdict: beats always answering the most common key level",
  "Verdict: within one level in every pair",
  "Verdict: never one with fewer than 3 judged",
];
const bar = (r: (typeof scored)[number], name: string): Bar => r.bars.find((b) => b.name === name)!;
const out: string[] = [CR50_HEADING, ""];
out.push(
  "Scored again from the saved answers of Qwen's fresh MATCH-1 run: **no new AI call**. The same answers and the same bars as the table above, which is not changed. **Both changes were decided after Qwen's answers were seen** (the reviewer's decisions on the 14 \"key?\" rows, which changed three key rows, and the language-level rule, lib/v2/languageRule.ts): the numbers are a measure on old answers, not a claim. They apply to every model alike; gpt-oss-120b and the two new models have not run on them. The rule compares the languages of Qwen's own saved CV reading with the level the ad asks.",
  "",
  `| Bar | ${variants.map((v) => v.name).join(" | ")} |`,
  `|---|${variants.map(() => "---").join("|")}|`,
);
for (const name of SHOWN) out.push(`| ${name} | ${scored.map((r) => `${bar(r, name).shown}${bar(r, name).met ? "" : " (not met)"}`).join(" | ")} |`);
out.push(`| Every bar met | ${scored.map((r) => (r.bars.every((b) => b.met) ? "yes" : "no")).join(" | ")} |`, "");
out.push(`| Pair | Key level (before, after) | ${variants.map((v) => v.name).join(" | ")} |`, `|---|---|${variants.map(() => "---").join("|")}|`);
scored[0].pairs.forEach((p, i) => out.push(`| ${p.pairId} | ${p.keyLevel}, ${scored[1].pairs[i].keyLevel} | ${scored.map((r) => r.pairs[i].aiLevel).join(" | ")} |`));
out.push("");

// the rows the language rule moved (by pair and the key's requirement id; the key's status is shown, never any words)
const changed: string[] = [];
let languageRows = 0;
const final = fresh.prepared;
const r2 = run(final);
for (const { pair, ad, cv, key } of final.pairs) {
  const answer = r2.matches[pair.id]?.data as MatchAnswer | undefined;
  const reading = r2.ads[ad.id]?.data as AdRead | undefined;
  if (!answer || !reading) continue;
  const checked = checkAdRead(reading, ad.text);
  const real = checked.filter((c) => c.inAd);
  const reqs = real.map((c) => ({ id: c.id, type: c.type, quote: c.quote }));
  const languages = (r2.cvs[cv.id]?.data as CvRead | undefined)?.languages;
  const before = checkMatchWithRule(answer, reqs, cv.lines.lines, { cantTell: true, readIds: true });
  const after = checkMatchWithRule(answer, reqs, cv.lines.lines, { cantTell: true, readIds: true, ...(languages ? { languages } : {}) });
  const map = mapKeyToRead(ad.key, checked);
  languageRows += reqs.filter((r) => r.type === "language").length;
  after.forEach((a, i) => {
    if (a.rule !== "language-level") return;
    const k = ad.key.requirements.findIndex((_, j) => map[j] >= 0 && checked[map[j]].id === a.requirement);
    changed.push(`| ${pair.id} | ${a.requirement} | ${k >= 0 ? ad.key.requirements[k].id : "not in the key"} | ${before[i].status} | missing | ${k >= 0 ? key.rows[k].status.replace("cant_tell", "can't tell") : "-"} |`);
  });
}
out.push(`The language rule applied to ${changed.length} of the ${languageRows} language requirements the model found (a language requirement with no level in the ad, or no level for the language in the CV, keeps the model's status):`, "", "| Pair | Model's requirement | Key's requirement | Model's status before | After | The key says |", "|---|---|---|---|---|---|", ...(changed.length ? changed : ["| - | - | - | - | - | - |"]), "");
const text = read(MATCH1_RESULTS);
if (text === null) throw new Error(`${MATCH1_RESULTS} is not there`);
fs.writeFileSync(path.join(root, MATCH1_RESULTS), withCr50Section(text, out.join("\n")));
console.log(`${MATCH1_RESULTS}: section written`);
