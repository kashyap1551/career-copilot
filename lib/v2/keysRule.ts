import type { AdKey, PairKey } from "./keys";
import type { Group, ReqType } from "./verdict";

// CR-45c part B: the rule the hand-written answer keys must follow, the same as the matching prompt of Day 0B states: "can't tell" is only for what a CV cannot show: a quality,
// an interest, availability that is not stated. For a skill, tool, degree, language or experience, "not on the CV" is "missing", and some of it is "partly".
// This lists the key rows that do not follow it, by pair and requirement id and type only (never the requirement's words). Pure.

export type KeyFinding = { pair: string; requirement: string; group: Group; type: ReqType; kind: "break" | "read" };

// break: can't tell on a tool, experience, education or language (a CV would show it).
// read:  can't tell on logistics (hours, start, place, permit): allowed only when the CV does not state the fact, so a person reads the CV line list for it.
export function keyRuleFindings(ad: AdKey, key: PairKey): KeyFinding[] {
  const out: KeyFinding[] = [];
  key.rows.forEach((row, i) => {
    if (row.status !== "cant_tell") return;
    const r = ad.requirements[i];
    if (r.type === "tool" || r.type === "experience" || r.type === "education" || r.type === "language") out.push({ pair: key.id, requirement: row.requirement, group: r.group, type: r.type, kind: "break" });
    else if (r.type === "logistics") out.push({ pair: key.id, requirement: row.requirement, group: r.group, type: r.type, kind: "read" });
  });
  return out;
}
