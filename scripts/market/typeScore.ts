import { LINE_KINDS } from "../../lib/v2/market/lineTypes";
import type { Typed } from "../../lib/v2/market/typeGroup";
import type { Label, SetItem } from "./typeSetMain";

// CR-102: the score of the grouping pass against the owner's labels (docs/rounds/CR-102.md, "The bars"). Pure. The words of a line are never part of it.
//   T1 type right: the AI's type of the line is the owner's. A line the AI left untyped or typed twice is wrong.
//   T2 pairs agreement: over the lines the owner called a skill, every pair of two such lines: the owner put them in one group (same name) or kept them apart (different names), and the AI did the same.
//      The AI "put them in one group" only when both have a group and the names are the same; a line with no group is apart from every other line. Names are compared as same or different only:
//      capitals and spaces do not make a difference.
//   T3 stray skills: lines the owner did NOT call a skill that the AI typed as a skill.

export const BAR_TYPE = 36;
export const BAR_PAIRS_PERCENT = 85;
export const BAR_STRAY = 2;

export type TypeMiss = { key: string; mine: Label["type"]; said: Typed["kind"] };
export type PairMiss = { a: string; b: string; owner: "together" | "apart" };
export type TypeScore = {
  labelled: number;
  typeRight: number;
  typeBar: number; // the bar for this many labelled lines: 36 of 40, or 90% rounded up when fewer were labelled
  pairsTotal: number;
  pairsAgree: number;
  stray: string[];
  typeMisses: TypeMiss[];
  pairMisses: PairMiss[];
  passes: { t1: boolean; t2: boolean; t3: boolean };
};

const plain = (s: string | null) => (s ?? "").toLowerCase().replace(/\s+/g, "");

export function scoreTypes(items: SetItem[], labels: Record<string, Label>, named: Typed[]): TypeScore {
  const by = new Map(named.map((n) => [`${n.ad}:${n.id}`, n]));
  const rows = items.filter((i) => i.key in labels && LINE_KINDS.includes(labels[i.key].type)).map((i) => ({ key: i.key, mine: labels[i.key], ai: by.get(i.key) }));

  const typeMisses: TypeMiss[] = [];
  const stray: string[] = [];
  let typeRight = 0;
  for (const { key, mine, ai } of rows) {
    const said = ai?.kind ?? null;
    if (said === mine.type) typeRight += 1;
    else typeMisses.push({ key, mine: mine.type, said });
    if (mine.type !== "skill" && said === "skill") stray.push(key);
  }

  const skills = rows.filter((r) => r.mine.type === "skill" && r.mine.skill !== null && plain(r.mine.skill) !== "");
  let pairsTotal = 0;
  let pairsAgree = 0;
  const pairMisses: PairMiss[] = [];
  for (let i = 0; i < skills.length; i++) {
    for (let j = i + 1; j < skills.length; j++) {
      const a = skills[i];
      const b = skills[j];
      const together = plain(a.mine.skill) === plain(b.mine.skill);
      const aiTogether = a.ai?.skill != null && b.ai?.skill != null && plain(a.ai.skill) === plain(b.ai.skill);
      pairsTotal += 1;
      if (together === aiTogether) pairsAgree += 1;
      else pairMisses.push({ a: a.key, b: b.key, owner: together ? "together" : "apart" });
    }
  }

  const typeBar = rows.length >= 40 ? BAR_TYPE : Math.ceil(rows.length * 0.9);
  return {
    labelled: rows.length,
    typeRight,
    typeBar,
    pairsTotal,
    pairsAgree,
    stray,
    typeMisses,
    pairMisses,
    passes: { t1: rows.length > 0 && typeRight >= typeBar, t2: pairsTotal > 0 && pairsAgree * 100 >= BAR_PAIRS_PERCENT * pairsTotal, t3: stray.length <= BAR_STRAY },
  };
}
