import fs from "node:fs";
import path from "node:path";
import { checkAdRead } from "../../lib/v2/check";
import { checkMatchWithRule, type RuledResult } from "../../lib/v2/cantTellRule";
import { causeOf49, CAUSES49, type Detail } from "../../lib/v2/match1Errors";
import { matchRows } from "../../lib/v2/matchErrors";
import { table } from "../../lib/v2/matchErrorsReport";
import { causePairTable, countCauses, evidenceAgreement, evidenceMisses, isEvidenceMiss, keyToModel, pct } from "../../lib/v2/match2Analysis";
import type { AdRead, CvRead, MatchAnswer } from "../../lib/v2/schemas";
import { REQ_TYPES } from "../../lib/v2/schemas";
import { mapKeyToRead } from "../../lib/v2/score";
import { levelDistance, verdict, type Status } from "../../lib/v2/verdict";
import { buildPairWhy, type KeyRow, type PairWhy } from "../../lib/v2/verdictWhyReport";
import type { WhyRow } from "../../lib/v2/verdictWhy";
import { loadRun, score } from "./day0Main";
import { prepare } from "./day0Prepare";

// CR-51 part B: `npx tsx scripts/v2/match2Analysis.ts [out file]` writes docs/v2/MATCH-2-ANALYSIS.md from the SAVED answers of Day 0C (models B and D, local-data/v2-day0c). No AI call, no network,
// no settings file. Scored as Day 0C scored them: the id read, the can't-tell rule and the language rule after the model. Ids, statuses and counts only; never a word of an ad or a CV.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);
const { prepared: p, problems } = prepare(read);
if (!p) throw new Error(`the set or its keys are not ready: ${problems.join("; ")}`);
const RULE = { cantTell: true, readIds: true, languageRule: true } as const;
const num = (id: string) => Number(id.replace(/\D/g, ""));
const ROW: Record<string, string> = { met: "met", partly: "partly", missing: "missing", cant_tell: "can't tell", unconfirmed: "refused by the check", none: "no fitting requirement" };

type Usage = { in: number; out: number };
type Model = { usage: { cv: Usage[]; ad: Usage[]; match: Usage[] }; label: "B" | "D"; name: string; rows: Detail[]; whys: PairWhy[]; aiRowsOf: Record<string, WhyRow[]>; keyLevelOf: Record<string, string>; checkedBy: Record<string, number>; headline: { status: [number, number]; evidence: [number, number] } };

function analyse(label: "B" | "D", name: string): Model {
  const run = loadRun(label, p!, "local-data/v2-day0c", read);
  const scored = score(label, p!, run, 0, RULE);
  if (scored.incomplete) throw new Error(`model ${label} is incomplete`);
  const rows: Detail[] = [];
  const whys: PairWhy[] = [];
  const use = (x: { usage: { inputTokens: number; outputTokens: number } } | null | undefined): Usage[] => (x ? [{ in: x.usage.inputTokens, out: x.usage.outputTokens }] : []);
  const usage = { cv: p!.cvs.flatMap((c) => use(run.cvs[c.id])), ad: p!.ads.flatMap((a) => use(run.ads[a.id])), match: p!.pairs.flatMap(({ pair }) => use(run.matches[pair.id])) };
  const aiRowsOf: Record<string, WhyRow[]> = {};
  const keyLevelOf: Record<string, string> = {};
  for (const { pair, ad, cv, key } of p!.pairs) {
    const reading = run.ads[ad.id]?.data as AdRead | undefined;
    const answer = run.matches[pair.id]?.data as MatchAnswer | undefined;
    if (!reading || !answer) throw new Error(`${label} ${pair.id}: no saved answer`);
    const checked = checkAdRead(reading, ad.text);
    const real = checked.filter((c) => c.inAd);
    const languages = (run.cvs[cv.id]?.data as CvRead | undefined)?.languages;
    const results: RuledResult[] = checkMatchWithRule(answer, real.map((c) => ({ id: c.id, type: c.type, quote: c.quote })), cv.lines.lines, { cantTell: true, readIds: true, ...(languages ? { languages } : {}) });
    const map = mapKeyToRead(ad.key, checked);
    const mr = matchRows(key, ad.key, checked, results);
    const keyStatus = (id: string): Status => key.rows.find((r) => r.requirement === id)!.status;
    ad.key.requirements.forEach((k, i) => {
      const found = map[i] >= 0 ? checked[map[i]] : null;
      const result = found ? results.find((r) => r.requirement === found.id) : undefined;
      rows.push({ ...mr[i], rule: result ? result.rule : null, keyLines: key.rows.find((r) => r.requirement === k.id)!.lines, modelLines: result ? result.lines : [], modelType: found ? found.type : null });
    });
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
    aiRowsOf[pair.id] = aiRows;
    keyLevelOf[pair.id] = sp.keyLevel;
    whys.push(buildPairWhy({ pair: pair.id, scoredKeyLevel: sp.keyLevel, scoredAiLevel: sp.aiLevel, keyRows, aiRows }));
  }
  const bar = (n: string) => scored.bars.find((b) => b.name === n)!;
  const parse = (shown: string): [number, number] => {
    const m = /\((\d+) of (\d+)\)/.exec(shown)!;
    return [Number(m[1]), Number(m[2])];
  };
  return { label, name, usage, rows, whys, aiRowsOf, keyLevelOf, checkedBy: {}, headline: { status: parse(bar("Matching: status agrees with the key").shown), evidence: parse(bar("Matching: has evidence or none agrees").shown) } };
}

const B = analyse("B", "Claude Sonnet 5.5");
const D = analyse("D", "gpt-oss-120b");

// the numbers of the committed results file must come out again, or nothing is written
const compared = (m: Model) => m.rows.filter((r) => r.ai !== "none");
for (const m of [B, D]) {
  const agree = compared(m).filter((r) => r.ai === r.key).length;
  const ev = evidenceAgreement(m.rows);
  if (agree !== m.headline.status[0] || compared(m).length !== m.headline.status[1]) throw new Error(`${m.label}: status ${agree} of ${compared(m).length} does not match the scorer ${m.headline.status.join(" of ")}`);
  if (ev.agree !== m.headline.evidence[0] || ev.compared !== m.headline.evidence[1]) throw new Error(`${m.label}: evidence ${ev.agree} of ${ev.compared} does not match the scorer ${m.headline.evidence.join(" of ")}`);
}

const out: string[] = [];
out.push(
  "# Why matching fails, Day 0C models B and D (CR-51, part B)",
  "",
  "Read from the saved answers only (`local-data/v2-day0c/B` and `D`): no AI call, no new run. Scored exactly as Day 0C scored them (the id read, the can't-tell rule and the language rule after the model; the keys as amended in CR-50). The keys and the bars are not changed here. Rows are named by pair and requirement id with statuses, types and counts; no word of an ad, a CV or a key is quoted. The words are in the owner's local files.",
  "",
  `Written by \`npx tsx scripts/v2/match2Analysis.ts\`. It stops without writing if its status and evidence counts differ from the scorer's (B ${B.headline.status[0]} of ${B.headline.status[1]} and ${B.headline.evidence[0]} of ${B.headline.evidence[1]}; D ${D.headline.status[0]} of ${D.headline.status[1]} and ${D.headline.evidence[0]} of ${D.headline.evidence[1]}).`,
  "",
  "**The causes** are those of docs/v2/MATCH-ERRORS.md section \"MATCH-1, Qwen, fresh\" (lib/v2/match1Errors.ts, first that fits): the model's cited line does not hold the evidence (the check refused it); can't tell that cites lines (kept by the rule); *key?*, the model found evidence on a line the key did not name (the key says missing or can't tell, so it may be the key's mistake; no key is changed here); met against partly; partly against missing; other. **No new cause is added**: every disagreement fits one of these, and \"other\" is split below by key → model so that nothing hides in it.",
  "",
);
for (const m of [B, D]) {
  const c = compared(m);
  const dis = c.filter((r) => causeOf49(r) !== null);
  const counts = countCauses(m.rows);
  out.push(`## Model ${m.label}: ${m.name}`, "");
  out.push(`- Key requirements: ${m.rows.length}. Lined up with a requirement of the model's reading and compared: ${c.length}. Not lined up: ${m.rows.length - c.length}.`);
  out.push(`- Status agrees with the key: ${c.length - dis.length} of ${c.length} (${pct(c.length - dis.length, c.length)}). Disagree: ${dis.length}.`, "");
  out.push("### 1. Key status against model status", "", ...table(m.rows), "");
  out.push("By type:", "", `| Type | Compared | Agree | Share | Disagreements by cause |`, "|---|---|---|---|---|");
  for (const t of REQ_TYPES) {
    const tr = m.rows.filter((r) => r.type === t);
    const tc = tr.filter((r) => r.ai !== "none");
    if (tc.length === 0) continue;
    const tcount = countCauses(tr);
    const ag = tc.filter((r) => causeOf49(r) === null).length;
    out.push(`| ${t} | ${tc.length} | ${ag} | ${pct(ag, tc.length)} | ${Object.entries(tcount).map(([k, n]) => `${CAUSES49[k as keyof typeof CAUSES49]} ${n}`).join("; ") || "none"} |`);
  }
  out.push("", `### Counts by cause (${dis.length} disagreements)`, "", "| Cause | Count | Share |", "|---|---|---|");
  for (const k of Object.keys(CAUSES49) as (keyof typeof CAUSES49)[]) out.push(`| ${CAUSES49[k]} | ${counts[k] ?? 0} | ${pct(counts[k] ?? 0, dis.length)} |`);
  out.push("", `What "other" holds (key → model): ${keyToModel(dis.filter((r) => causeOf49(r) === "other"))}.`, "");
  const bare = dis.filter((r) => r.ai === "cant_tell" && r.rule !== "cited-kept");
  out.push(`Of the ${dis.length}, ${bare.length} are a plain "can't tell" with no cited line kept (key → model: ${keyToModel(bare)}).`, "");
  out.push("### Counts by cause, pair by pair", "", ...causePairTable(m.rows), "");
  const keyq = dis.filter((r) => causeOf49(r) === "key?").sort((a, b) => num(a.pair) - num(b.pair) || num(a.requirement) - num(b.requirement));
  out.push(`### The ${keyq.length} rows marked key?`, "", "The model says met or partly where the key says missing or can't tell (the key names no line, so every line the model cites is one the key did not name). The reviewer reads them in the local files and decides which, if any, are the key's mistake; no key is changed here.", "");
  out.push("| Pair | Requirement | Group | Type | Key | Model | Lines the model cited |", "|---|---|---|---|---|---|---|");
  for (const r of keyq) out.push(`| ${r.pair} | ${r.requirement} | ${r.group} | ${r.type} | ${ROW[r.key]} | ${ROW[r.ai]} | ${r.modelLines.join(", ") || "-"} |`);
  out.push("");
}
// ---- 2. B's wrong verdicts
const rowOf = (m: Model, pair: string, id: string) => m.rows.find((r) => r.pair === pair && r.requirement === id);
const causeName = (r: Detail | undefined) => (r && causeOf49(r) !== null ? CAUSES49[causeOf49(r)!] : "agrees");
const WRONG = B.whys.filter((w) => !w.same);
out.push(`## 2. Model B's ${WRONG.length} wrong verdicts: ${WRONG.map((w) => w.pair).join(", ")}`, "");
out.push("Statuses are those after the id read, the can't-tell rule and the language rule. The verdict rule is lib/v2/verdict.ts (Strong 85, Good 65, Stretch 40 of the judged must-haves; a missing language or logistics must is a blocker; qualities are never counted; fewer than 3 judged, or fewer than half of the must-haves judged, is Not enough to judge). \"Alone\" means: this one row set to the key's status, every other row as the model answered; the level that gives. Nothing here decides anything.", "");
out.push("| Pair | Key's verdict | Model's verdict | Levels apart | Rows that differ from the key | Rows the model has and the key does not |", "|---|---|---|---|---|---|");
for (const w of WRONG) out.push(`| ${w.pair} | ${w.scoredKeyLevel} | ${w.aiLevel} | ${w.distance} | ${w.flips.length} | ${w.aiOnly.length} |`);
out.push("");
for (const w of WRONG) {
  const k = w.key;
  const a = w.ai;
  out.push(`### ${w.pair}: key ${w.scoredKeyLevel}, model ${w.aiLevel}`, "");
  out.push("| Count the rule used | The key's statuses | The model's |", "|---|---|---|");
  const line = (n: string, f: (e: typeof k) => string | number) => out.push(`| ${n} | ${f(k)} | ${f(a)} |`);
  line("Must-haves (qualities left out)", (e) => e.mustTotal);
  line("Must-haves judged", (e) => e.mustJudged);
  line("Met / partly / missing / can't tell", (e) => `${e.mustMet} / ${e.mustPartly} / ${e.mustMissing} / ${e.mustCantTell}`);
  line("Judged in all (nice-to-haves too)", (e) => e.judged);
  line("Half-points out of the most possible", (e) => `${e.points} of ${e.full}`);
  line("Share of the judged must-haves", (e) => (e.percent === null ? "n/a" : `${e.percent.toFixed(1)}%`));
  line("Blocker", (e) => (e.blocker ? "yes" : "no"));
  line("The rule that decided", (e) => e.rule);
  out.push("");
  out.push("| Row | Group | Type | Key | Model | Cause | This row alone gives |", "|---|---|---|---|---|---|---|");
  const flips = [...w.flips].sort((x, y) => num(x.id) - num(y.id));
  for (const f of flips) {
    const r = rowOf(B, w.pair, f.id);
    out.push(`| ${f.id} | ${f.group} | ${f.type} | ${ROW[f.to]} | ${ROW[f.from]} | ${causeName(r)} | ${f.moves ? `**${f.after}**` : "no change"} |`);
  }
  out.push("");
  const moving = flips.filter((f) => f.moves).length;
  out.push(`${flips.length} rows differ; ${moving === 0 ? "no single row moves the verdict" : `${moving} of them move the verdict alone`}. All ${w.all.changed} set to the key's statuses together: ${w.all.level}.${w.aiOnly.length ? ` The model also has ${w.aiOnly.length} requirement(s) the key does not (${w.aiOnly.map((x) => `${x.group} ${x.type} ${ROW[x.status]}`).join("; ")}).` : ""}${w.warning ? ` WARNING: ${w.warning}` : ""}`, "");
}

// ---- 3. the evidence bar
out.push("## 3. The evidence bar", "");
out.push("The bar counts a row as right when the model and the key agree on whether the requirement has evidence (met or partly) or not (missing, can't tell, refused). A miss is one side with evidence and the other without.", "");
for (const m of [B, D]) {
  const ev = evidenceAgreement(m.rows);
  const misses = evidenceMisses(m.rows);
  const modelHas = misses.filter((r) => r.ai === "met" || r.ai === "partly");
  const keyHas = misses.filter((r) => r.key === "met" || r.key === "partly");
  out.push(`### Model ${m.label}: ${ev.agree} of ${ev.compared} (${pct(ev.agree, ev.compared)}); ${misses.length} misses`, "");
  out.push(`- The model says evidence, the key says none: ${modelHas.length} (key → model: ${keyToModel(modelHas)}).`);
  out.push(`- The key says evidence, the model says none: ${keyHas.length} (key → model: ${keyToModel(keyHas)}).`, "");
  out.push("| Cause | Misses | Share of the misses |", "|---|---|---|");
  const mc = countCauses(misses);
  for (const k of Object.keys(CAUSES49) as (keyof typeof CAUSES49)[]) out.push(`| ${CAUSES49[k]} | ${mc[k] ?? 0} | ${pct(mc[k] ?? 0, misses.length)} |`);
  out.push("", `| Type | Compared | Misses |`, "|---|---|---|");
  for (const t of REQ_TYPES) {
    const tr = m.rows.filter((r) => r.type === t && r.ai !== "none");
    if (tr.length) out.push(`| ${t} | ${tr.length} | ${misses.filter((r) => r.type === t).length} |`);
  }
  out.push("");
}

// ---- 4. what if the logistics rows were right (a measure on saved answers, not a claim)
out.push("## 4. What if every logistics row matched the key (arithmetic on the saved answers, post hoc, nothing is decided by it)", "");
out.push("Each logistics row of the model is set to the key's status; every other row stays as the model answered. This shows how much of the gap one cause holds. It is not a result for any prompt or rule.", "");
for (const m of [B, D]) {
  const c = compared(m);
  const lg = c.filter((r) => r.type === "logistics" && r.ai !== r.key);
  const statusAgree = c.filter((r) => r.ai === r.key).length + lg.length;
  const ev = evidenceAgreement(m.rows);
  const evFixed = ev.agree + lg.filter((r) => isEvidenceMiss(r)).length;
  const levels = m.whys.map((w) => {
    const rows = m.aiRowsOf[w.pair].map((r) => (r.type === "logistics" && r.key !== null ? { ...r, ai: r.key } : r));
    return { pair: w.pair, key: m.keyLevelOf[w.pair], now: w.aiLevel, after: verdict(rows.map((r) => ({ group: r.group, type: r.type, status: r.ai }))).level };
  });
  const same = (f: (l: (typeof levels)[number]) => string) => levels.filter((l) => f(l) === l.key).length;
  const within = (f: (l: (typeof levels)[number]) => string) => levels.filter((l) => levelDistance(l.key as never, f(l) as never) <= 1).length;
  out.push(`**Model ${m.label}:** ${lg.length} logistics rows differ from the key (key → model: ${keyToModel(lg)}). With them right: status agrees ${statusAgree} of ${c.length} (${pct(statusAgree, c.length)}; now ${pct(c.length - c.filter((r) => r.ai !== r.key).length, c.length)}); has evidence or none agrees ${evFixed} of ${ev.compared} (${pct(evFixed, ev.compared)}; now ${pct(ev.agree, ev.compared)}); verdict at the key's level ${same((l) => l.after)} of ${levels.length} (now ${same((l) => l.now)}); within one level ${within((l) => l.after)} of ${levels.length} (now ${within((l) => l.now)}).`, "");
  out.push("| Pair | Key | Model now | Model with logistics right |", "|---|---|---|---|");
  for (const l of levels) out.push(`| ${l.pair} | ${l.key} | ${l.now} | ${l.after} |`);
  out.push("");
}

out.push("## 5. In three sentences", "");
out.push("1. **The biggest cause.** For B's four wrong verdicts it is one: a logistics requirement answered \"can't tell\" where the key says missing, partly or met (B did so in 10 of the 11 logistics rows the key judges), and that one row alone moves each of the four pairs back to the key's level (section 2); in the 41 status disagreements the largest count is \"key?\", 13 (31.7%), then these 10 (24.4%) and partly against missing, 9 (22.0%), while D's is partly against missing, 34 of 61 (55.7%).");
out.push("2. **The model's reading or our rules after it.** The logistics cause is our rules, not B's reading: the prompt and the can't-tell rule say \"can't tell\" for what the CV does not state, B followed that, while the key judges the same rows (it names a CV line as evidence in 5 of the 10 and says missing in the other 5); the \"key?\" and the partly-against-missing rows are the model's own judgement (B too generous on 13 rows that the key calls missing or can't tell, D too strict on 34 that the key calls partly), and only the reviewer reading the 13 rows in the local files can say how many of them are the key's mistake.");
out.push("3. **What it means for the redesign.** Logistics should not be left to the model's \"can't tell\": plain code should compare it with the facts of the CV (as the language rule already does), which on these answers would take B from 8 to 12 of 12 verdicts at the key's level and from 76.8% to 82.5% status agreement (section 4, post hoc); the remaining gap is the partly-against-missing and the generous \"partly\", which is where a smaller task for the model and a rule after it must be tried, and B's evidence bar stays under 90% (86.4%) until the 13 \"key?\" rows are settled.");
out.push("");

// ---- 6. numbers the options (docs/v2/MATCH-2-OPTIONS.md) use
out.push("## 6. Numbers that docs/v2/MATCH-2-OPTIONS.md uses", "");
out.push("### 6a. Do the lines the model cited hit the lines the key names?", "");
out.push("For each key row with evidence (met or partly), does at least one line the model cited (after the check) appear among the lines the key names? This is what a model that only finds lines would have to do. Saved answers only.", "");
out.push("| Model | Key rows with evidence | The model cited a line | ...and one of them is a line the key names | Key rows with evidence where the model cited no line | Lines cited per row that cites (average) | Of those lines, named by the key |", "|---|---|---|---|---|---|---|");
for (const m of [B, D]) {
  const ev = compared(m).filter((r) => r.key === "met" || r.key === "partly");
  const cited = ev.filter((r) => r.modelLines.length > 0);
  const hit = cited.filter((r) => r.modelLines.some((l) => r.keyLines.includes(l)));
  const all = m.rows.filter((r) => r.modelLines.length > 0);
  const lines = all.reduce((n, r) => n + r.modelLines.length, 0);
  const named = all.reduce((n, r) => n + r.modelLines.filter((l) => r.keyLines.includes(l)).length, 0);
  out.push(`| ${m.label} | ${ev.length} | ${cited.length} (${pct(cited.length, ev.length)}) | ${hit.length} (${pct(hit.length, ev.length)}) | ${ev.length - cited.length} | ${(lines / Math.max(1, all.length)).toFixed(2)} | ${named} of ${lines} (${pct(named, lines)}) |`);
}
out.push("");
out.push("### 6b. A plain rule for met against partly, tried on the saved answers", "");
out.push("The rows where the key says met or partly and the model cited at least one line. Against the model's own met or partly, a rule of code that looks only at the cited lines: \"met when at least N valid lines are cited, partly otherwise\" (the lines the model cited, after the check). Saved answers only; no rule is chosen here.", "");
out.push("| Model | Rows | The model's own met or partly agrees with the key | Rule N=1 (all met) | Rule N=2 | Rule N=3 |", "|---|---|---|---|---|---|");
for (const m of [B, D]) {
  const rs = m.rows.filter((r) => (r.key === "met" || r.key === "partly") && r.modelLines.length > 0);
  const own = rs.filter((r) => r.ai === r.key).length;
  const rule = (n: number) => rs.filter((r) => (r.modelLines.length >= n ? "met" : "partly") === r.key).length;
  out.push(`| ${m.label} | ${rs.length} | ${own} (${pct(own, rs.length)}) | ${rule(1)} (${pct(rule(1), rs.length)}) | ${rule(2)} (${pct(rule(2), rs.length)}) | ${rule(3)} (${pct(rule(3), rs.length)}) |`);
}
out.push("");
out.push("### 6c. Tokens and dollars of one call, as Day 0C measured them", "");
const PRICE: Record<string, [number, number]> = { B: [2, 10], D: [0.33, 0.71] }; // dollars per million tokens, input / output (docs/v2/DAY0C-PLAN.md, read by the reviewer on 2026-12-07)
out.push("Prices in DAY0C-PLAN (dollars per million tokens, input / output): B 2 / 10, D 0.33 / 0.71. Average of the saved calls of the run. One pair in the product = one ad reading + one matching (the CV is read once per CV).", "");
out.push("| Model | Call | Calls | Input tokens (avg) | Output tokens (avg) | Dollars (avg) |", "|---|---|---|---|---|---|");
const avg = (u: Usage[]) => ({ n: u.length, i: u.reduce((a, b) => a + b.in, 0) / Math.max(1, u.length), o: u.reduce((a, b) => a + b.out, 0) / Math.max(1, u.length) });
const usd = (label: string, i: number, o: number) => (i * PRICE[label][0] + o * PRICE[label][1]) / 1e6;
for (const m of [B, D]) {
  let pi = 0;
  let po = 0;
  for (const k of ["cv", "ad", "match"] as const) {
    const a = avg(m.usage[k]);
    out.push(`| ${m.label} | ${k === "cv" ? "CV reading" : k === "ad" ? "ad reading" : "matching"} | ${a.n} | ${Math.round(a.i)} | ${Math.round(a.o)} | USD ${usd(m.label, a.i, a.o).toFixed(4)} |`);
    if (k !== "cv") {
      pi += a.i;
      po += a.o;
    }
  }
  out.push(`| ${m.label} | **one pair (ad reading + matching)** | | ${Math.round(pi)} | ${Math.round(po)} | **USD ${usd(m.label, pi, po).toFixed(4)}** |`);
}
out.push("");

fs.writeFileSync(process.argv[2] ?? path.join(root, "docs/v2/MATCH-2-ANALYSIS.md"), `${out.join("\n")}\n`);
console.log("written");
