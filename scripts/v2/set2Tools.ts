import { parseAdKey } from "../../lib/v2/keys";
import { AD_ID_RE, PAIR_ID_RE, parseManifest, SET2_ADS_DIR, SET2_KEYS_DIR, SET2_MANIFEST } from "../../lib/v2/set2";

// CR-52 part E.2: the two helper commands of SET-2 (docs/v2/SET-2-PLAN.md). Everything touched from outside is PASSED IN (as in scripts/v2/day0cMain.ts); the wiring is scripts/v2/set2AddAd.ts and
// scripts/v2/set2Key.ts, and no test imports those. No AI call, no network. Neither command prints a word of an ad.
//
//   npm run v2:set2:add-ad -- --id s2-01 --file /path/to/the-ad.txt [--dir fixtures/real-ads]
//       copies a local text file into the git-ignored ads folder as s2-01.txt. It refuses an id that is not s2-NN, a source that is missing or empty, an ad that is already there, and a folder git would
//       track (git check-ignore says no): a real ad must never be committed (CLAUDE.md rule 8).
//   npm run v2:set2:key -- --ad s2-01 [--lang en --kind senior]
//   npm run v2:set2:key -- --pair S01 --cv owner --ad s2-01
//       writes an empty key file in the existing key format (lib/v2/keys.ts), for the reviewer to fill in, into the git-ignored keys folder. A pair key has one row, `rN TODO`, for each requirement of the
//       filled ad key; the reader refuses it until every TODO is a status. It never overwrites a key that is there, and refuses a folder git would track.

export type ToolDeps = {
  args: string[];
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  isIgnored: (path: string) => boolean; // git check-ignore: true when git would NOT track a new file at this path
  out: (t: string) => void;
  err: (t: string) => void;
};

const valueOf = (args: string[], flag: string): string | null => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith("--") ? args[i + 1] : null;
};

export function addAd(d: ToolDeps): number {
  const id = valueOf(d.args, "--id");
  const file = valueOf(d.args, "--file");
  const dir = (valueOf(d.args, "--dir") ?? SET2_ADS_DIR).replace(/\/+$/, "");
  if (id === null || file === null) {
    d.err("Usage: npm run v2:set2:add-ad -- --id s2-01 --file /path/to/the-ad.txt\n");
    return 1;
  }
  if (!AD_ID_RE.test(id)) {
    d.err(`The ad id "${id}" is not like s2-01. Nothing was written.\n`);
    return 1;
  }
  const source = d.read(file);
  if (source === null || source.trim() === "") {
    d.err(`The file ${file} is missing or empty. Nothing was written.\n`);
    return 1;
  }
  const target = `${dir}/${id}.txt`;
  if (!d.isIgnored(target)) {
    d.err(`Refused: git would track ${target}. A real ad must stay on this computer only: use a folder that .gitignore lists. Nothing was written.\n`);
    return 1;
  }
  if (d.read(target) !== null) {
    d.err(`${target} is already there. It is not overwritten.\n`);
    return 1;
  }
  const text = `${source.trimEnd()}\n`;
  d.write(target, text);
  d.out(`Added ${id}: ${text.length - 1} characters, written to ${target} (git ignores it).\n`);
  return 0;
}

const AD_TEMPLATE = (id: string, lang: string, kind: string) =>
  [
    `# Ad key for ${id}: the reviewer fills it in BEFORE any model answer is seen. Lines that start with # are ignored.`,
    "# lang: en or de. kind: for example junior-product, senior-product, operations, engineering. read: one sentence, how a careful recruiter reads this ad.",
    "# Then one requirement per line: m|type|the ad's own words (copied exactly) for a must, n|... for a nice, t|... for a task.",
    "# type: tool, experience, education, quality, language or logistics. The next set's keys follow the logistics rule (lib/v2/logisticsRule.ts): code decides logistics rows,",
    "# so for a logistics row the key's status is what the rule gives from the CV's place and stated availability: met, partly (same country), missing, or cant_tell when the CV is silent.",
    `ad: ${id}`,
    `lang: ${lang}`,
    `kind: ${kind}`,
    "read: ",
    "",
  ].join("\n");

export function keyTemplate(d: ToolDeps): number {
  const ad = valueOf(d.args, "--ad");
  const pair = valueOf(d.args, "--pair");
  const keysDir = (valueOf(d.args, "--dir") ?? SET2_KEYS_DIR).replace(/\/+$/, "");
  if (ad === null || !AD_ID_RE.test(ad)) {
    d.err(ad === null ? "Usage: npm run v2:set2:key -- --ad s2-01   or   --pair S01 --cv owner --ad s2-01\n" : `The ad id "${ad}" is not like s2-01. Nothing was written.\n`);
    return 1;
  }
  const adPath = `${keysDir}/ads/${ad}.key.txt`;
  if (pair === null) {
    return writeNew(d, adPath, AD_TEMPLATE(ad, valueOf(d.args, "--lang") ?? "", valueOf(d.args, "--kind") ?? ""));
  }
  const cv = valueOf(d.args, "--cv");
  if (!PAIR_ID_RE.test(pair) || cv === null) {
    d.err(!PAIR_ID_RE.test(pair) ? `The pair id "${pair}" is not like S01. Nothing was written.\n` : "A pair key needs --cv. Nothing was written.\n");
    return 1;
  }
  const adText = d.read(adPath);
  let rows: { id: string; group: string; type: string }[];
  try {
    if (adText === null) throw new Error("missing");
    rows = parseAdKey(adText).requirements;
  } catch {
    d.err(`Write the ad key first: ${adPath} is missing or not filled in, and a pair key has one row for each of its requirements. Nothing was written.\n`);
    return 1;
  }
  return writeNew(d, `${keysDir}/pairs/${pair}.key.txt`, pairText(pair, cv, ad, rows));
}

const pairText = (pair: string, cv: string, ad: string, rows: { id: string; group: string; type: string }[]) =>
  [
    `# Pair key ${pair}: the reviewer fills it in BEFORE any model answer is seen. Lines that start with # are ignored.`,
    "# Replace every TODO by met, partly, missing or cant_tell; a met or partly is followed by the CV line numbers that show it, like: r1 met L10,L12.",
    ...rows.flatMap((r) => [`# ${r.id}: ${r.group}, ${r.type}`]),
    `pair: ${pair}`,
    `cv: ${cv}`,
    `ad: ${ad}`,
    ...rows.map((r) => `${r.id} TODO`),
    "",
  ].join("\n");

// CR-53 part D.3: `--all-pairs`: the empty pair key of every pair of the set file whose ad key is filled in (a pair key has one row for each requirement). A key that is there is never overwritten;
// the ads whose key is not filled in yet are named with the number of pairs that wait, so that the same command is typed again after the reviewer has filled them in.
export function allPairKeys(d: ToolDeps): number {
  const keysDir = (valueOf(d.args, "--dir") ?? SET2_KEYS_DIR).replace(/\/+$/, "");
  let manifest: ReturnType<typeof parseManifest>;
  try {
    const text = d.read(`${keysDir}/set.json`) ?? d.read(SET2_MANIFEST);
    if (text === null) throw new Error("missing");
    manifest = parseManifest(text);
  } catch {
    d.err(`The set file ${SET2_MANIFEST} is missing or not valid. Nothing was written.\n`);
    return 1;
  }
  let written = 0;
  let there = 0;
  const waiting = new Map<string, number>();
  for (const p of manifest.pairs) {
    const path = `${keysDir}/pairs/${p.id}.key.txt`;
    if (d.read(path) !== null) {
      there++;
      continue;
    }
    let rows: { id: string; group: string; type: string }[];
    try {
      const adText = d.read(`${keysDir}/ads/${p.ad}.key.txt`);
      if (adText === null) throw new Error("missing");
      rows = parseAdKey(adText).requirements;
    } catch {
      waiting.set(p.ad, (waiting.get(p.ad) ?? 0) + 1);
      continue;
    }
    if (writeNew(d, path, pairText(p.id, p.cv, p.ad, rows)) !== 0) return 1;
    written++;
  }
  d.out(`${written} pair keys written, ${there} were already there.\n`);
  for (const [ad, n] of waiting) d.out(`${ad}: the ad key is not filled in yet (${n} pairs wait).\n`);
  return 0;
}

function writeNew(d: ToolDeps, path: string, text: string): number {
  if (!d.isIgnored(path)) {
    d.err(`Refused: git would track ${path}. An answer key of a real ad must stay on this computer only. Nothing was written.\n`);
    return 1;
  }
  if (d.read(path) !== null) {
    d.err(`${path} is already there. It is not overwritten.\n`);
    return 1;
  }
  d.write(path, text);
  d.out(`Wrote ${path} (git ignores it). Fill it in by hand.\n`);
  return 0;
}
