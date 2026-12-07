// CR-52 part E: SET-2, the next test set (docs/v2/SET-2-PLAN.md). Pure: the constants, the manifest of the set and the rules the set must meet before any call. No AI call, no network, no file.
// The ads, the CVs, the keys and the manifest are local files (git ignores fixtures/real-ads/*, fixtures/private-cvs/ and fixtures/answer-keys/); nothing of them is committed.

export const SET2_KEYS_DIR = "fixtures/answer-keys/v2-set2";
export const SET2_MANIFEST = `${SET2_KEYS_DIR}/set.json`;
export const SET2_ADS_DIR = "fixtures/real-ads";
export const SET2_DIR = "local-data/v2-set2"; // the raw answers (git-ignored); model B's are in B/
export const SET2_RESULTS = "docs/v2/SET-2-RESULTS.md";
export const SET2_GO_ENV = "V2_SET2_GO";
export const SET2_HASH = "003c32d556"; // lib/v2/promptsF.ts (CR-53; CR-52's promptsE.ts was 6d8412d24b), printed by `npm run v2:set2 -- --dry`; it moves only when the owner approves new prompt text
export const SET2_CAP_USD = 3;
export const SET2_MODEL_NAME = "Claude Sonnet 5.5"; // model B of Day 0C; the code is model-agnostic, this is the setting of the script
export const AD_ID_RE = /^s2-\d{2}$/;
export const PAIR_ID_RE = /^S\d{2}$/;

export type Set2Role = "owner" | "states" | "silent"; // the owner's CV; an invented CV that states place and availability; one that does not
export type Set2Manifest = {
  ads: { id: string; country: string }[]; // country: the ISO code of the ad's country
  cvs: { id: string; file: string; role: Set2Role }[];
  pairs: { id: string; cv: string; ad: string }[];
};

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);

// the manifest, checked for shape and for ids; throws with a plain message
export function parseManifest(text: string): Set2Manifest {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("the set file is not valid JSON");
  }
  if (!isRecord(raw) || !Array.isArray(raw.ads) || !Array.isArray(raw.cvs) || !Array.isArray(raw.pairs)) throw new Error('the set file needs "ads", "cvs" and "pairs" lists');
  const ads = raw.ads.map((a, i) => {
    if (!isRecord(a) || typeof a.id !== "string" || typeof a.country !== "string") throw new Error(`ad ${i + 1}: needs "id" and "country"`);
    if (!AD_ID_RE.test(a.id)) throw new Error(`ad ${a.id}: an ad id looks like s2-01`);
    if (!/^[A-Z]{2}$/.test(a.country)) throw new Error(`ad ${a.id}: the country is a two-letter ISO code in capitals`);
    return { id: a.id, country: a.country };
  });
  const cvs = raw.cvs.map((c, i): Set2Manifest["cvs"][number] => {
    if (!isRecord(c) || typeof c.id !== "string" || typeof c.file !== "string" || (c.role !== "owner" && c.role !== "states" && c.role !== "silent")) throw new Error(`CV ${i + 1}: needs "id", "file" and a "role" of owner, states or silent`);
    return { id: c.id, file: c.file, role: c.role as Set2Role };
  });
  const pairs = raw.pairs.map((p, i) => {
    if (!isRecord(p) || typeof p.id !== "string" || typeof p.cv !== "string" || typeof p.ad !== "string") throw new Error(`pair ${i + 1}: needs "id", "cv" and "ad"`);
    if (!PAIR_ID_RE.test(p.id)) throw new Error(`pair ${p.id}: a pair id looks like S01`);
    return { id: p.id, cv: p.cv, ad: p.ad };
  });
  const dup = (xs: string[]) => xs.find((x, i) => xs.indexOf(x) !== i);
  for (const [what, ids] of [["ad", ads.map((a) => a.id)], ["CV", cvs.map((c) => c.id)], ["pair", pairs.map((p) => p.id)]] as const) {
    const d = dup([...ids]);
    if (d !== undefined) throw new Error(`the ${what} id ${d} is used twice`);
  }
  for (const p of pairs) {
    if (!ads.some((a) => a.id === p.ad)) throw new Error(`pair ${p.id}: there is no ad ${p.ad} in the set`);
    if (!cvs.some((c) => c.id === p.cv)) throw new Error(`pair ${p.id}: there is no CV ${p.cv} in the set`);
  }
  return { ads, cvs, pairs };
}

// What the plan asks of the set (docs/v2/SET-2-PLAN.md). `kindOf` and `hasLogistics` come from the ad keys. Returns the problems, empty when the set is as planned.
export const SET2_MIN = { ads: 12, outside: 6, eachOf: 2, kinds: 3, withLogistics: 4, pairs: 12 } as const;
export const SET2_COUNTRIES = ["US", "GB", "IN"] as const;

export function setProblems(m: Set2Manifest, kindOf: Record<string, string>, hasLogistics: Record<string, boolean>): string[] {
  const out: string[] = [];
  if (m.ads.length < SET2_MIN.ads) out.push(`the set has ${m.ads.length} ads, at least ${SET2_MIN.ads} are needed`);
  const outside = m.ads.filter((a) => a.country !== "DE").length;
  if (outside < SET2_MIN.outside) out.push(`only ${outside} ads are from outside Germany, at least ${SET2_MIN.outside} are needed`);
  for (const c of SET2_COUNTRIES) {
    const n = m.ads.filter((a) => a.country === c).length;
    if (n < SET2_MIN.eachOf) out.push(`only ${n} ads from ${c}, at least ${SET2_MIN.eachOf} are needed`);
  }
  const kinds = new Set(m.ads.map((a) => kindOf[a.id]).filter((k) => k !== undefined));
  if (kinds.size < SET2_MIN.kinds) out.push(`the ads have ${kinds.size} kinds, at least ${SET2_MIN.kinds} are needed`);
  const withLogistics = m.ads.filter((a) => hasLogistics[a.id]).length;
  if (withLogistics < SET2_MIN.withLogistics) out.push(`only ${withLogistics} ads have a must-have logistics requirement in their key, at least ${SET2_MIN.withLogistics} are needed`);
  const roles = (r: Set2Role) => m.cvs.filter((c) => c.role === r).length;
  if (roles("owner") !== 1) out.push(`the set needs exactly one CV with the role owner (it has ${roles("owner")})`);
  if (roles("states") < 1) out.push('the set needs an invented CV that states a place and availability (role "states")');
  if (roles("silent") < 1) out.push('the set needs an invented CV that does not (role "silent")');
  if (m.pairs.length < SET2_MIN.pairs) out.push(`the set has ${m.pairs.length} pairs, at least ${SET2_MIN.pairs} are needed`);
  for (const a of m.ads) if (!m.pairs.some((p) => p.ad === a.id)) out.push(`ad ${a.id} is in no pair`);
  for (const c of m.cvs) if (!m.pairs.some((p) => p.cv === c.id)) out.push(`CV ${c.id} is in no pair`);
  return out;
}

// CR-53 part A.3 (the reviewer's answer to question 4): the pairs of SET-2. Each ad is paired with the owner's CV and with one invented CV, alternating between the two invented CVs, so 12 ads give 24
// pairs (14 give 28). Pair ids run S01, S02, ... in that order. Pure.
export function alternatingPairs(adIds: string[], owner: string, invented: [string, string]): Set2Manifest["pairs"] {
  const pairs: Set2Manifest["pairs"] = [];
  const id = () => `S${String(pairs.length + 1).padStart(2, "0")}`;
  adIds.forEach((ad, i) => {
    pairs.push({ id: id(), cv: owner, ad });
    pairs.push({ id: id(), cv: invented[i % 2], ad });
  });
  return pairs;
}
