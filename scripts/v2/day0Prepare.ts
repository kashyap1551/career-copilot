import { cvLogicalLines } from "../../lib/v2/cvLines";
import { ADS, CVS, PAIRS, type SetPair } from "../../lib/v2/day0Set";
import { parseAdKey, parsePairKey, type AdKey, type PairKey } from "../../lib/v2/keys";
import type { LogicalLines } from "../../lib/v2/logicalLines";
import { quoteInText } from "../../lib/v2/quoteInText";

// CR-44 part C and D: read the set and the keys, and check them against each other BEFORE any call: the ad and CV files are there, every key parses, every key
// quote is in its ad, every CV line a pair key cites exists, and the set meets the round's rules. Nothing here talks to the AI.

export type Prepared = {
  ads: { id: string; text: string; key: AdKey }[];
  cvs: { id: string; lines: LogicalLines }[];
  pairs: { pair: SetPair; key: PairKey; ad: Prepared["ads"][number]; cv: Prepared["cvs"][number] }[];
};

export const KEYS_DIR = "fixtures/answer-keys/v2";

export function prepare(read: (path: string) => string | null, keysDir: string = KEYS_DIR): { prepared: Prepared | null; problems: string[] } {
  const problems: string[] = [];
  const ads: Prepared["ads"] = [];
  for (const a of ADS) {
    const text = read(a.file);
    const keyText = read(`${keysDir}/ads/${a.id}.key.txt`);
    if (text === null) problems.push(`${a.id}: the ad file ${a.file} is missing`);
    if (keyText === null) problems.push(`${a.id}: the ad key is missing`);
    if (text === null || keyText === null) continue;
    try {
      const key = parseAdKey(keyText);
      if (key.id !== a.id) problems.push(`${a.id}: the key says it is for ${key.id}`);
      for (const r of key.requirements) if (!quoteInText(r.quote, text)) problems.push(`${a.id} ${r.id}: the key's quote is not in the ad`);
      ads.push({ id: a.id, text, key });
    } catch (e) {
      problems.push(`${a.id}: ${(e as Error).message}`);
    }
  }
  const cvs: Prepared["cvs"] = [];
  for (const c of CVS) {
    const text = c.file === null ? (c.text ?? null) : read(c.file);
    if (text === null) problems.push(`CV ${c.id}: the file ${c.file} is missing`);
    else cvs.push({ id: c.id, lines: cvLogicalLines(text, { byWidth: false }) });
  }
  const pairs: Prepared["pairs"] = [];
  for (const p of PAIRS) {
    const ad = ads.find((a) => a.id === p.ad);
    const cv = cvs.find((c) => c.id === p.cv);
    const keyText = read(`${keysDir}/pairs/${p.id}.key.txt`);
    if (keyText === null) problems.push(`${p.id}: the pair key is missing`);
    if (!ad || !cv || keyText === null) continue;
    try {
      const key = parsePairKey(keyText, ad.key);
      if (key.ad !== p.ad || key.cv !== p.cv) problems.push(`${p.id}: the key is for ${key.cv} x ${key.ad}, not ${p.cv} x ${p.ad}`);
      const known = new Set(cv.lines.lines.map((l) => l.id));
      for (const row of key.rows) for (const l of row.lines) if (!known.has(l)) problems.push(`${p.id} ${row.requirement}: the CV has no line ${l}`);
      pairs.push({ pair: p, key, ad, cv });
    } catch (e) {
      problems.push(`${p.id}: ${(e as Error).message}`);
    }
  }
  // the set's rules (CR-44b): at least 10 ads, at least 3 in German, at least 7 junior product-type roles, at least 8 pairs with the owner's CV
  const kinds = (k: string) => ads.filter((a) => a.key.kind === k).length;
  if (ads.length < 10) problems.push(`the set has ${ads.length} ads, at least 10 are needed`);
  if (ads.filter((a) => a.key.lang === "de").length < 3) problems.push("fewer than 3 ads in German");
  if (kinds("junior-product") < 7) problems.push(`only ${kinds("junior-product")} junior product-type ads, at least 7 are needed`);
  if (pairs.filter((p) => p.pair.cv === "owner").length < 8) problems.push("fewer than 8 pairs use the owner's CV");
  return { prepared: problems.length === 0 ? { ads, cvs, pairs } : null, problems };
}
