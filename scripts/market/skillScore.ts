import { nameFor, skillKey, standardName } from "../../lib/v2/market/skillMap";
import type { MarketRow } from "../../lib/v2/market/types";

// CR-88: how bar B2 compares the owner's label of a requirement with the model's name for it. Pure. The rule is written in docs/DECISIONS.md (2026-12-13); the app's own counting does not use it.
//   old rule   the same name, ignoring capitals and spaces
//   rule 2     also: the same-thing list below, or the requirement's own words name both

// a model's name (lower case) -> the labels it also counts as. One way only.
const COUNTS_AS: Readonly<Record<string, readonly string[]>> = {
  tableau: ["Data visualisation"],
  "power bi": ["Data visualisation"],
  looker: ["Data visualisation"],
  excel: ["Microsoft Office"],
  powerpoint: ["Microsoft Office"],
  "xactly connect development": ["Xactly"],
  "xactly extend development": ["Xactly"],
  "xactly incent certification": ["Xactly"],
  "gpu cluster operations": ["GPU clusters"],
  "payments and settlements": ["Payments"],
};

const norm = (s: string | null) => (s ?? "").toLowerCase().replace(/\s+/g, "");
const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// the name as whole words: "Java" is not in "JavaScript", "R" is not in "Reports"
const whole = (skill: string) => new RegExp(`(?<![\\p{L}\\p{N}+#])${escaped(skill)}(?![\\p{L}\\p{N}+#])`, "giu");
// both names, each on its own: with the longer one taken out, the shorter one must still be there ("sales planning" does not also name "sales")
function namesBoth(text: string, a: string, b: string): boolean {
  const [long, short] = a.length >= b.length ? [a, b] : [b, a];
  return text.search(whole(long)) >= 0 && text.replace(whole(long), " ").search(whole(short)) >= 0;
}

export const agreesOld = (mine: string, said: string | null): boolean => norm(mine) === norm(said);

export function agreesRule2(mine: string, said: string | null, requirement: { summary: string; quote: string }): boolean {
  if (agreesOld(mine, said)) return true;
  if (mine === "" || said === null) return false;
  if (COUNTS_AS[said.toLowerCase()]?.some((label) => norm(label) === norm(mine))) return true;
  return namesBoth(`${requirement.summary}\n${requirement.quote}`, mine, said);
}

export type ScoredRow = { key: string; mine: string; said: string | null; old: boolean; rule2: boolean };

// `said` is the model's answer for each item, in the items' order, as it came
export function scoreLabels(items: { key: string; summary: string; quote: string }[], mine: Record<string, string>, said: (string | null)[]) {
  const rows = items.flatMap((item, i): ScoredRow[] => {
    if (!(item.key in mine)) return [];
    const label = mine[item.key];
    const name = standardName(said[i] ?? null);
    return [{ key: item.key, mine: label, said: name, old: agreesOld(label, name), rule2: agreesRule2(label, name, item) }];
  });
  return { labelled: rows.length, old: rows.filter((r) => r.old).length, rule2: rows.filter((r) => r.rule2).length, rows };
}

// CR-96: the score with the app's own naming (lib/v2/market/skillMap.ts), the number a visitor's counts would be built on. The same-thing list above is not used.
const mapped = (name: string | null) => skillKey(standardName(name) ?? "");
export const agreesMap = (mine: string, said: string | null): boolean => mapped(mine) === mapped(said);

export function scoreWithMap(items: { key: string; type: string; summary: string; quote: string }[], mine: Record<string, string>, said: (string | null)[]) {
  const rows = items.flatMap((item, i) => (item.key in mine ? [{ key: item.key, mine: mine[item.key], said: nameFor(item as Pick<MarketRow, "type" | "summary" | "quote">, said[i] ?? null) }] : []));
  const missed = rows.filter((r) => !agreesMap(r.mine, r.said));
  return { labelled: rows.length, agreed: rows.length - missed.length, missed };
}
