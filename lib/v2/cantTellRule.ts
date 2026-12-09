import { checkMatch, type CheckedResult } from "./check";
import { namesSomethingConcrete, VAGUE_REASON } from "./concreteRule";
import { LANGUAGE_BELOW_REASON, languageBelow, type CvLanguage } from "./languageRule";
import { decideLogistics, type AdLogistics, type CvLogistics } from "./logisticsRule";
import type { LogicalLine } from "./logicalLines";
import { QUALITY_REASON, qualityHints } from "./qualityRule";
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

// "condition" (CR-66): a condition of the job that asks nothing of the person: listed apart, never counted.
export type Rule = "not-found" | "vague" | "cited-kept" | "language-level" | "logistics" | "quality" | "condition" | null;
// hints: only on a quality row decided by code (CR-53): the lines the model cited that exist, shown apart and never scored
export type RuledResult = CheckedResult & { rule: Rule; reason: string | null; hints?: string[]; typo?: string };

const ID_AT_START = /^\s*(R\d+)(?=$|[\s:.,;)\]\-[])/;
export function readRequirementId(field: string): string {
  const m = ID_AT_START.exec(field);
  return m ? m[1] : field;
}

// CR-50 part B: `languages` (absent in every run before CR-50: that step is OFF unless it is given) is the CV reading's languages list; with it, a requirement of type language that names a
// level (its `quote` is needed) becomes "missing" when a language it names is missing from the CV or below the level asked (lib/v2/languageRule.ts). It comes last and wins over the model's status
// and over the can't-tell rule.
// CR-52 part B: `logistics` (absent in every run before CR-52: that step is OFF unless it is given) is the facts of the CV reading (place, availability, permits). With it, every requirement of type
// logistics gets its status from lib/v2/logisticsRule.ts, from the facts the ad reading gave for it (`logistics` on the requirement; none given: can't tell). The model gives no status for these
// rows, and one it gives anyway is not used. A met or partly cites the CV lines that state the fact; a missing or can't-tell row has none.
// CR-53 part C: `qualities` (absent in every run before CR-53: that step is OFF unless it is true) sets every requirement of type quality to "can't tell", whatever the model said (lib/v2/qualityRule.ts),
// and keeps the lines the model cited, the ones that exist, as `hints`. It comes first among the steps that set a status and no other step touches a quality row.
// CR-68 B5: `vague` (absent in every run before CR-68: that step is OFF unless it is true) leaves a "can't tell" as it is when the requirement names nothing to look for (lib/v2/concreteRule.ts; its
// `quote` is needed), with the reason of that file, in place of "missing".
export type RuleOptions = { cantTell?: boolean; readIds?: boolean; languages?: CvLanguage[]; logistics?: CvLogistics; qualities?: boolean; vague?: boolean }; // the first two on by default

const NO_FACTS: AdLogistics = { kinds: [], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null };

// CR-66: THE GATE, after every rule: a "met" or "partly" that shows none of the CV's lines is refused. check.ts already refuses the model's; this is the one place that holds for code's rules too.
const proven = (r: RuledResult, known: ReadonlySet<string>): RuledResult =>
  (r.status === "met" || r.status === "partly") && !r.lines.some((l) => known.has(l)) ? { ...r, status: "unconfirmed", refused: "no-line", lines: [], reason: null } : r;

// the facts of the CV reading, with only the line numbers the CV has
const citedFacts = (facts: CvLogistics, known: ReadonlySet<string>): CvLogistics => {
  const real = <F extends { lines: string[] }>(f: F): F => ({ ...f, lines: f.lines.filter((l) => known.has(l)) });
  return { place: facts.place && real(facts.place), availability: facts.availability.map(real), permits: facts.permits.map(real) };
};

export function checkMatchWithRule(answer: MatchAnswer, requirements: { id: string; type: ReqType; quote?: string; logistics?: AdLogistics | null }[], lines: LogicalLine[], options: RuleOptions = {}): RuledResult[] {
  const useRule = options.cantTell ?? true;
  const readIds = options.readIds ?? true;
  const seen = readIds ? { results: answer.results.map((r) => ({ ...r, requirement: readRequirementId(r.requirement) })) } : answer;
  const ids = requirements.map((r) => r.id);
  const base = checkMatch(seen, ids, lines);
  const known = new Set(lines.map((l) => l.id));
  const ruled = base.map((r, i): RuledResult => {
    if (options.qualities === true && requirements[i].type === "quality") {
      const given = seen.results.find((x) => x.requirement === r.requirement); // the first result for this id, as checkMatch took it
      return { ...r, status: "cant_tell", lines: [], refused: null, rule: "quality", reason: QUALITY_REASON, hints: qualityHints(given?.lines ?? [], known) };
    }
    if (!useRule || r.asked !== "cant_tell") return { ...r, rule: null, reason: null };
    const raw = seen.results.find((x) => x.requirement === r.requirement)!; // the first result for this id: the one checkMatch used
    const cited = [...new Set(raw.lines)].filter((l) => known.has(l));
    if (cited.length > 0) return { ...r, lines: cited, rule: "cited-kept", reason: null };
    if (RULE_TYPES.includes(requirements[i].type)) {
      const quote = requirements[i].quote;
      if (options.vague === true && quote !== undefined && !namesSomethingConcrete(quote)) return { ...r, rule: "vague", reason: VAGUE_REASON };
      return { ...r, status: "missing", rule: "not-found", reason: NOT_FOUND_ON_CV };
    }
    return { ...r, rule: null, reason: null };
  });
  const languages = options.languages;
  const withLanguages =
    languages === undefined
      ? ruled
      : ruled.map((r, i): RuledResult => {
          const req = requirements[i];
          if (req.type !== "language" || req.quote === undefined || r.status === "missing" || !languageBelow(req.quote, languages)) return r;
          return { ...r, status: "missing", lines: [], refused: null, rule: "language-level", reason: LANGUAGE_BELOW_REASON };
        });
  const facts = options.logistics && citedFacts(options.logistics, known);
  const decidedRows =
    facts === undefined
      ? withLanguages
      : withLanguages.map((r, i): RuledResult => {
          const req = requirements[i];
          if (req.type !== "logistics") return r;
          const decided = decideLogistics(req.logistics ?? NO_FACTS, facts);
          if (decided.condition) return { ...r, status: "cant_tell", lines: [], refused: null, rule: "condition", reason: null };
          const shown = decided.status === "met" || decided.status === "partly";
          return { ...r, status: decided.status, lines: shown ? decided.lines : [], refused: null, rule: "logistics", reason: decided.reason };
        });
  return decidedRows.map((r) => proven(r, known));
}
