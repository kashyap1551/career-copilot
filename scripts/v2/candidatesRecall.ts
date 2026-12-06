import fs from "node:fs";
import path from "node:path";
import { candidateLines, CANDIDATES_VERSION, evidenceRecall, MAX_CANDIDATES, scoreLines, type RecallItem } from "../../lib/v2/candidates";
import { checkAdRead } from "../../lib/v2/check";
import { sectionsOf } from "../../lib/v2/cvProfile";
import type { AdRead } from "../../lib/v2/schemas";
import { mapKeyToRead } from "../../lib/v2/score";
import { loadRun } from "./day0Main";
import { prepare } from "./day0Prepare";

// CR-47 part C.4: `npx tsx scripts/v2/candidatesRecall.ts` measures, on the saved CVs and keys, what share of the key's evidence lines (the lines a pair key cites for a met or partly) are
// among the candidate lines of that requirement. Three ways to say what the requirement is: the key's own words and type (what a perfect ad reading would give), and the ad reading of each
// model as it was saved. The bar is 90%. No AI call, no network, no settings file. Writes docs/v2/CANDIDATES-RECALL.md: counts, pair and requirement ids, types and section names; never a word of
// an ad or a CV.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);
const { prepared, problems } = prepare(read);
if (!prepared) throw new Error(`the set or its keys are not ready: ${problems.join("; ")}`);
const P = prepared;
const BAR = 0.9;

type Variant = { name: string; items: RecallItem[]; sectionOfMissed: Record<string, number>; typeOfMissed: Record<string, number>; why: Record<string, number> };

function measure(name: string, ask: (pairId: string) => { readingOf: (keyIndex: number) => { quote: string; type: Parameters<typeof candidateLines>[0]["type"] } | null } | null): Variant {
  const items: RecallItem[] = [];
  const sectionOfMissed: Record<string, number> = {};
  const typeOfMissed: Record<string, number> = {};
  const why: Record<string, number> = {};
  for (const { pair, ad, cv, key } of P.pairs) {
    const get = ask(pair.id);
    if (!get) continue;
    const sections = sectionsOf(cv.lines.lines);
    key.rows.forEach((row, i) => {
      if (row.status !== "met" && row.status !== "partly") return;
      const k = ad.key.requirements[i];
      const req = get.readingOf(i);
      if (!req) return; // no requirement of that reading fits this one: nothing to look up (counted by the ad-reading bar, not here)
      const cands = candidateLines({ id: `${pair.id}.${k.id}`, type: req.type, quote: req.quote }, cv.lines.lines).map((l) => l.id);
      items.push({ id: `${pair.id}.${k.id}`, type: k.type, evidence: row.lines, candidates: cands });
      for (const l of row.lines.filter((x) => !cands.includes(x))) {
        const sec = sections.get(l) ?? null;
        sectionOfMissed[sec ?? "(before the first heading)"] = (sectionOfMissed[sec ?? "(before the first heading)"] ?? 0) + 1;
        typeOfMissed[k.type] = (typeOfMissed[k.type] ?? 0) + 1;
        const hit = scoreLines({ id: "x", type: req.type, quote: req.quote }, cv.lines.lines).find((x) => x.id === l);
        const kind = !hit ? "a heading" : hit.lexical === 0 ? (hit.fits ? "no shared word, in a fitting section (crowded out by the limit of 6)" : "no shared word, and no fitting section") : "shares a word or skill, but ranked below the 6 chosen";
        why[kind] = (why[kind] ?? 0) + 1;
      }
    });
  }
  return { name, items, sectionOfMissed, typeOfMissed, why };
}

function byKey(): Variant {
  const base = new Map(P.pairs.map((p) => [p.pair.id, p]));
  return measure("The key's own words and type (a perfect ad reading)", (pairId) => {
    const p = base.get(pairId)!;
    return { readingOf: (i) => ({ quote: p.ad.key.requirements[i].quote, type: p.ad.key.requirements[i].type }) };
  });
}
function byReading(name: string, dir: string, label: "A" | "B"): Variant {
  const run = loadRun(label, P, dir, read);
  const base = new Map(P.pairs.map((p) => [p.pair.id, p]));
  return measure(name, (pairId) => {
    const p = base.get(pairId)!;
    const data = run.ads[p.ad.id]?.data as AdRead | undefined;
    if (!data) return null;
    const checked = checkAdRead(data, p.ad.text);
    const map = mapKeyToRead(p.ad.key, checked);
    return { readingOf: (i) => (map[i] >= 0 ? { quote: checked[map[i]].quote, type: checked[map[i]].type } : null) };
  });
}

const variants = [byKey(), byReading("qwen/qwen3.8-27b's ad reading (Day 0B), as saved", "local-data/v2-day0b", "A"), byReading("openai/gpt-oss-120b's ad reading (Day 0B), as saved; pairs whose reading did not answer are left out", "local-data/v2-day0b", "B")];

// information only: the same measure with a larger limit than the round's 6, and for each type, with the key's own words
function sweep(): { cap: number; all: [number, number]; nonQuality: [number, number]; byType: Record<string, [number, number]> }[] {
  return [6, 8, 10, 12, 15, 20].map((cap) => {
    const all: [number, number] = [0, 0];
    const nonQuality: [number, number] = [0, 0];
    const byType: Record<string, [number, number]> = {};
    for (const { ad, cv, key } of P.pairs) {
      key.rows.forEach((row, i) => {
        if (row.status !== "met" && row.status !== "partly") return;
        const k = ad.key.requirements[i];
        const top = new Set(scoreLines({ id: "x", type: k.type, quote: k.quote }, cv.lines.lines).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, cap).map((x) => x.id));
        for (const l of row.lines) {
          const t = (byType[k.type] ??= [0, 0]);
          t[0]++;
          all[0]++;
          if (k.type !== "quality") nonQuality[0]++;
          if (top.has(l)) {
            t[1]++;
            all[1]++;
            if (k.type !== "quality") nonQuality[1]++;
          }
        }
      });
    }
    return { cap, all, nonQuality, byType };
  });
}
const pct = (x: number | null) => (x === null ? "n/a" : `${(100 * x).toFixed(1)}%`);
const out = [
  "# Recall of the candidate step (CR-47, part C)",
  "",
  `The step (lib/v2/candidates.ts, version ${CANDIDATES_VERSION}) picks at most ${MAX_CANDIDATES} CV lines for each requirement before the model. This file measures, on the saved CVs and the hand-written pair keys, what share of the key's **evidence lines** (the lines a key cites for a "met" or "partly") are among the candidates of that requirement. **The bar is at least 90%.** No AI call. Counts, ids and section names only: no ad or CV words.`,
  "",
  "**This is measured on the set the step was written and adjusted on (the same 12 pairs, with no held-out set), so it is the best the step can show on these, not a forecast.**",
  "",
  "| Way of saying what the requirement is | Evidence lines | Found among the candidates | Share | Requirements with every line found | Bar (90%) |",
  "|---|---|---|---|---|---|",
];
for (const v of variants) {
  const r = evidenceRecall(v.items);
  out.push(`| ${v.name} | ${r.lines} | ${r.found} | ${pct(r.share)} | ${r.complete} of ${r.requirements} | ${r.share !== null && r.share >= BAR ? "met" : "NOT met"} |`);
}
out.push("");
const sw = sweep();
const types = ["tool", "experience", "education", "language", "logistics", "quality"];
out.push("## By type, with the key's own words", "", `| Type | ${sw.map((x) => `limit ${x.cap}`).join(" | ")} |`, `|---|${sw.map(() => "---").join("|")}|`);
for (const t of types) out.push(`| ${t} | ${sw.map((x) => (x.byType[t] ? `${x.byType[t][1]} of ${x.byType[t][0]}` : "-")).join(" | ")} |`);
out.push(`| **all types** | ${sw.map((x) => `${x.all[1]} of ${x.all[0]} (${pct(x.all[1] / x.all[0])})`).join(" | ")} |`, `| **all but quality** (qualities are never counted in the verdict) | ${sw.map((x) => `${x.nonQuality[1]} of ${x.nonQuality[0]} (${pct(x.nonQuality[1] / x.nonQuality[0])})`).join(" | ")} |`, "", "The round's limit is 6 (the first column). The other columns are information only: what the same step would find if it were allowed more lines.", "");
for (const v of variants) {
  const r = evidenceRecall(v.items);
  out.push(`## ${v.name}`, "");
  if (r.missed.length === 0) {
    out.push("Every evidence line is among the candidates.", "");
    continue;
  }
  const show = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join("; ");
  out.push(`Missed: ${r.lines - r.found} evidence lines, in ${r.missed.length} requirements.`, "", `- by the requirement's type: ${show(v.typeOfMissed)}`, `- by the section the missed line is in: ${show(v.sectionOfMissed)}`, `- why each missed line was missed: ${show(v.why)}`, "", "| Pair.requirement | Type | Missed lines |", "|---|---|---|");
  for (const m of r.missed) out.push(`| ${m.id} | ${m.type} | ${m.lines.join(", ")} |`);
  out.push("");
}
fs.writeFileSync(path.join(root, "docs/v2/CANDIDATES-RECALL.md"), out.join("\n"));
for (const v of variants) {
  const r = evidenceRecall(v.items);
  console.log(`${v.name.slice(0, 60)}: ${r.found}/${r.lines} = ${pct(r.share)}; complete ${r.complete}/${r.requirements}`);
}
