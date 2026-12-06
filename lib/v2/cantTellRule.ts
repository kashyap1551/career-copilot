import { checkMatch, type CheckedResult } from "./check";
import type { LogicalLine } from "./logicalLines";
import type { MatchAnswer } from "./schemas";
import type { ReqType } from "./verdict";

// CR-47 part B: two small code steps AFTER the model, in the one place the matching answer is checked (lib/v2/check.ts is not changed; this wraps it). Pure: no AI, no
// network. Both were written after the Day 0 and Day 0B results were seen, so they are measured on the saved answers only (docs/v2/*-RESULTS.md, "Rescored with the CR-47 rule"),
// and a fresh run is needed before any claim.
//
//  1. The can't-tell rule. A "can't tell" is allowed only for a quality, and for logistics the CV does not state. For a tool, experience, education or language a CV would show it
//     or not: a "can't tell" with no cited line (or only a line that does not exist) becomes MISSING, with the reason below. A "can't tell" that cites a line that exists is kept as it is,
//     for the reviewer, and marked so that the report can count it. Logistics with no cited line stays "can't tell": the CV does not state it, and code cannot tell whether it should.
//     A requirement the AI gave no result for is left as it was: the AI said nothing, so there is nothing to correct.
//  2. Reading the id. The prompt shows each requirement as "R3: [must, tool] words". One model answered with that whole line in the field `requirement` instead of "R3" (139 of its
//     200 results in Day 0B), so the check, which looks for "R3", found no result and filled in "can't tell". The id is read from the start of the field.
//     "R3: [must, tool] words" is R3; a field that is not an id followed by a break (R3x, "see R3") is left alone.

export const NOT_FOUND_ON_CV = "Not found on your CV."; // DRAFT wording (docs/v2/DRAFT-SENTENCES.md): never shown to a person before the owner approves it
export const RULE_TYPES: readonly ReqType[] = ["tool", "experience", "education", "language"];

export type Rule = "not-found" | "cited-kept" | null;
export type RuledResult = CheckedResult & { rule: Rule; reason: string | null };

const ID_AT_START = /^\s*(R\d+)(?=$|[\s:.,;)\]\-[])/;
export function readRequirementId(field: string): string {
  const m = ID_AT_START.exec(field);
  return m ? m[1] : field;
}

export type RuleOptions = { cantTell?: boolean; readIds?: boolean }; // both on by default

export function checkMatchWithRule(answer: MatchAnswer, requirements: { id: string; type: ReqType }[], lines: LogicalLine[], options: RuleOptions = {}): RuledResult[] {
  const useRule = options.cantTell ?? true;
  const readIds = options.readIds ?? true;
  const seen = readIds ? { results: answer.results.map((r) => ({ ...r, requirement: readRequirementId(r.requirement) })) } : answer;
  const ids = requirements.map((r) => r.id);
  const base = checkMatch(seen, ids, lines);
  const known = new Set(lines.map((l) => l.id));
  return base.map((r, i): RuledResult => {
    if (!useRule || r.asked !== "cant_tell") return { ...r, rule: null, reason: null };
    const raw = seen.results.find((x) => x.requirement === r.requirement)!; // the first result for this id: the one checkMatch used
    const cited = [...new Set(raw.lines)].filter((l) => known.has(l));
    if (cited.length > 0) return { ...r, lines: cited, rule: "cited-kept", reason: null };
    if (RULE_TYPES.includes(requirements[i].type)) return { ...r, status: "missing", rule: "not-found", reason: NOT_FOUND_ON_CV };
    return { ...r, rule: null, reason: null };
  });
}
