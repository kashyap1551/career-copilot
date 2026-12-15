import type { Named } from "../../lib/v2/market/group";
import { agreesMap } from "./skillScore";

// CR-100: the score of the grouping against the owner's labels (docs/rounds/CR-100.md, "PASS BARS"). Pure. A requirement agrees when the name of the group it landed in is the owner's label, compared as
// CR-96 scored its 32 of 50 (agreesMap). The group's name is the AI's own: no naming rule of CR-96 is applied to it. Which misses are "really wrong" is a judgment for a person, so every miss is
// returned with what kind it is; the words of the requirement are never part of it.

export type LabelItem = { key: string; type: string; summary: string; quote: string };
export type Miss = { key: string; mine: string; said: string | null; kind: "left out or in two groups" | "a skill for a no-skill label" | "no skill for a skill label" | "another name" };
export type GroupScore = { labelled: number; agreed: number; strict: number; missed: Miss[] };

const plain = (s: string | null) => (s ?? "").toLowerCase().replace(/\s+/g, "");

export function scoreGroups(items: LabelItem[], labels: Record<string, string>, named: Named[], leave: string[] = []): GroupScore {
  const by = new Map(named.map((n) => [`${n.ad}:${n.id}`, n]));
  const rows = items.filter((i) => i.key in labels && !leave.includes(i.key)).map((i) => ({ key: i.key, mine: labels[i.key], n: by.get(i.key) }));
  const missed: Miss[] = [];
  let strict = 0;
  let agreed = 0;
  for (const { key, mine, n } of rows) {
    const said = n?.grouped ? n.skill : null;
    if (n?.grouped && agreesMap(mine, said)) {
      agreed += 1;
      if (plain(mine) === plain(said)) strict += 1;
      continue;
    }
    const kind: Miss["kind"] = !n?.grouped ? "left out or in two groups" : mine === "" ? "a skill for a no-skill label" : said === null ? "no skill for a skill label" : "another name";
    missed.push({ key, mine, said, kind });
  }
  return { labelled: rows.length, agreed, strict, missed };
}
