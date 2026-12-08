import { REQ_TYPES } from "./schemas";
import type { Group, ReqType, Status } from "./verdict";

// CR-44 part C: the answer keys of the Day 0 test are written by hand in two small text formats (the files are NOT committed: fixtures/answer-keys/ is
// ignored). This file only reads them and checks their shape; lib/v2/score.ts scores against them.
//
//   ad key                                    pair key
//   ad: v2-03                                 pair: P5
//   lang: en | de                             cv: owner | analyst | dev
//   kind: senior | junior-product | ...       ad: v2-03
//   read: how a careful recruiter reads it    r1 met L10,L12
//   m|tool|the ad's own words                 r2 missing
//   n|quality|...                             r3 cant_tell
//   t|experience|...
//
// m = must, n = nice, t = task. The requirements are numbered r1, r2, ... in the order of the file. A pair key gives one status for each of them.

export type KeyRequirement = { id: string; group: Group; type: ReqType; quote: string };
export type AdKey = { id: string; lang: "en" | "de"; kind: string; read: string; requirements: KeyRequirement[] };
export type PairKeyRow = { requirement: string; status: Exclude<Status, "unconfirmed">; lines: string[] };
export type PairKey = { id: string; cv: string; ad: string; rows: PairKeyRow[] };

const GROUP_LETTER: Record<string, Group> = { m: "must", n: "nice", t: "task" };
const STATUSES = ["met", "partly", "missing", "cant_tell"] as const;

const head = (lines: string[], name: string): string => {
  const hit = lines.find((l) => l.startsWith(`${name}:`));
  if (!hit) throw new Error(`missing "${name}:" line`);
  return hit.slice(name.length + 1).trim();
};
const body = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== "" && !l.startsWith("#"));

export function parseAdKey(text: string): AdKey {
  const lines = body(text);
  const lang = head(lines, "lang");
  if (lang !== "en" && lang !== "de") throw new Error(`lang must be en or de, not "${lang}"`);
  const requirements: KeyRequirement[] = [];
  for (const l of lines.filter((x) => /^[mnt]\|/.test(x))) {
    const [letter, type, ...rest] = l.split("|");
    const quote = rest.join("|").trim();
    if (!(REQ_TYPES as readonly string[]).includes(type)) throw new Error(`unknown type "${type}" in: ${l.slice(0, 40)}`);
    if (quote === "") throw new Error(`empty quote in: ${l.slice(0, 40)}`);
    requirements.push({ id: `r${requirements.length + 1}`, group: GROUP_LETTER[letter], type: type as ReqType, quote });
  }
  if (requirements.length === 0) throw new Error("no requirements");
  return { id: head(lines, "ad"), lang, kind: head(lines, "kind"), read: head(lines, "read"), requirements };
}

export function parsePairKey(text: string, ad: AdKey): PairKey {
  const lines = body(text);
  const rows: PairKeyRow[] = [];
  for (const l of lines.filter((x) => /^r\d+\s/.test(x))) {
    const [requirement, status, lineList] = l.split(/\s+/);
    if (!(STATUSES as readonly string[]).includes(status)) throw new Error(`unknown status "${status}" for ${requirement}`);
    const ids = lineList ? lineList.split(",").filter(Boolean) : [];
    if ((status === "met" || status === "partly") && ids.length === 0) throw new Error(`${requirement} is ${status} but names no CV line`);
    if ((status === "missing" || status === "cant_tell") && ids.length > 0) throw new Error(`${requirement} is ${status} but names a CV line`);
    rows.push({ requirement, status: status as PairKeyRow["status"], lines: ids });
  }
  const want = ad.requirements.map((r) => r.id).join(",");
  if (rows.map((r) => r.requirement).join(",") !== want) throw new Error(`the pair key must give one status for each of ${ad.requirements.length} requirements, in order`);
  return { id: head(lines, "pair"), cv: head(lines, "cv"), ad: head(lines, "ad"), rows };
}
