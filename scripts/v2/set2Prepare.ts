import { cvLogicalLines } from "../../lib/v2/cvLines";
import type { SetPair } from "../../lib/v2/day0Set";
import { parseAdKey, parsePairKey } from "../../lib/v2/keys";
import { quoteInText } from "../../lib/v2/quoteInText";
import { parseManifest, setProblems, SET2_ADS_DIR, SET2_KEYS_DIR, SET2_MANIFEST, type Set2Manifest } from "../../lib/v2/set2";
import type { Prepared } from "./day0Prepare";

// CR-52 part E: read SET-2 and its keys, and check them against each other and against the plan BEFORE any call (the same checks as scripts/v2/day0Prepare.ts for Day 0, then the plan's rules of
// lib/v2/set2.ts). The set is a local file (SET2_MANIFEST) because the ads are chosen after the plan is written. Nothing here talks to the AI. The keys must exist, parse and be filled in
// before any call: that is how "keys written before any model answer is seen" is kept (a pair key still holding TODO does not parse).

export function prepareSet2(read: (path: string) => string | null): { prepared: Prepared | null; problems: string[]; manifest: Set2Manifest | null } {
  const text = read(SET2_MANIFEST);
  if (text === null) return { prepared: null, manifest: null, problems: [`the set file ${SET2_MANIFEST} is missing: it lists the ads, the CVs and the pairs (docs/v2/SET-2-PLAN.md)`] };
  let manifest: Set2Manifest;
  try {
    manifest = parseManifest(text);
  } catch (e) {
    return { prepared: null, manifest: null, problems: [`the set file: ${(e as Error).message}`] };
  }
  const problems: string[] = [];
  const ads: Prepared["ads"] = [];
  const kindOf: Record<string, string> = {};
  const hasLogistics: Record<string, boolean> = {};
  for (const a of manifest.ads) {
    const adText = read(`${SET2_ADS_DIR}/${a.id}.txt`);
    const keyText = read(`${SET2_KEYS_DIR}/ads/${a.id}.key.txt`);
    if (adText === null) problems.push(`${a.id}: the ad file is missing`);
    if (keyText === null) problems.push(`${a.id}: the ad key is missing`);
    if (adText === null || keyText === null) continue;
    try {
      const key = parseAdKey(keyText);
      if (key.id !== a.id) problems.push(`${a.id}: the key says it is for ${key.id}`);
      for (const r of key.requirements) if (!quoteInText(r.quote, adText)) problems.push(`${a.id} ${r.id}: the key's quote is not in the ad`);
      kindOf[a.id] = key.kind;
      hasLogistics[a.id] = key.requirements.some((r) => r.group === "must" && r.type === "logistics");
      ads.push({ id: a.id, text: adText, key });
    } catch (e) {
      problems.push(`${a.id}: ${(e as Error).message}`);
    }
  }
  const cvs: Prepared["cvs"] = [];
  for (const c of manifest.cvs) {
    const cvText = read(c.file);
    if (cvText === null) problems.push(`CV ${c.id}: the file ${c.file} is missing`);
    else cvs.push({ id: c.id, lines: cvLogicalLines(cvText, { byWidth: false }) });
  }
  const pairs: Prepared["pairs"] = [];
  for (const p of manifest.pairs) {
    const ad = ads.find((a) => a.id === p.ad);
    const cv = cvs.find((c) => c.id === p.cv);
    const keyText = read(`${SET2_KEYS_DIR}/pairs/${p.id}.key.txt`);
    if (keyText === null) problems.push(`${p.id}: the pair key is missing`);
    if (!ad || !cv || keyText === null) continue;
    try {
      const key = parsePairKey(keyText, ad.key);
      if (key.ad !== p.ad || key.cv !== p.cv) problems.push(`${p.id}: the key is for ${key.cv} x ${key.ad}, not ${p.cv} x ${p.ad}`);
      const known = new Set(cv.lines.lines.map((l) => l.id));
      for (const row of key.rows) for (const l of row.lines) if (!known.has(l)) problems.push(`${p.id} ${row.requirement}: the CV has no line ${l}`);
      pairs.push({ pair: p as unknown as SetPair, key, ad, cv }); // the Day 0 set had three fixed CV ids; this set's ids are the manifest's
    } catch (e) {
      problems.push(`${p.id}: ${(e as Error).message}`);
    }
  }
  problems.push(...setProblems(manifest, kindOf, hasLogistics));
  return { prepared: problems.length === 0 ? { ads, cvs, pairs } : null, problems, manifest };
}
