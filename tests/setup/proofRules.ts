import type { EngineView } from "../../lib/cv/engineView";
import type { Profile, RequirementResult } from "../../lib/engine/types";
import type { RuledResult } from "../../lib/v2/cantTellRule";
import type { LiveReport } from "../../lib/v2/live/pipeline";
import type { LogicalLine } from "../../lib/v2/logicalLines";

// CR-66 B3: what "met" or "partly" must show, for each shape of result the code builds. Pure: each returns the names of the results that show nothing. tests/setup/proofGate.ts puts these around the real
// functions for the whole test run, so every fixture and fake answer of every test passes through them; tests/proofGate.test.ts runs them over a sweep of its own.

const claims = (status: string) => status === "met" || status === "partly";

// version 2, the matching answer after code's rules: a line that is one of the CV's
export const unprovenRuled = (rows: RuledResult[], lines: LogicalLine[]): string[] => {
  const known = new Set(lines.map((l) => l.id));
  return rows.filter((r) => claims(r.status) && !r.lines.some((id) => known.has(id))).map((r) => r.requirement);
};

// version 2, the report the page shows: a CV line with words in it
export const unprovenLive = (report: LiveReport): string[] => report.rows.filter((r) => claims(r.status) && !r.lines.some((l) => l.text.trim() !== "")).map((r) => r.id);

// version 1, the engine: a skill tied to a line of the profile (a CV line, or a line of the typed list), word for word
export const unprovenEngine = (results: RequirementResult[], profile: Profile): string[] =>
  results.filter((r) => r.met && (!r.metBy || profile.cvLines[r.metBy.evidence.line - 1] !== r.metBy.evidence.text)).map((r) => r.requirement.quote);

// version 1, the view the report is written from: the check's answers and the sentences of several pieces
export const unprovenView = (view: EngineView): string[] => {
  const shows = (evidence: { line: number; text: string } | null | undefined) => !!evidence && evidence.line >= 1 && evidence.text.trim() !== "";
  const answered = (view.aiJudged ?? []).filter((a) => claims(a.verdict) && !a.sentence && !shows(a.entry?.evidence)).map((a) => a.original.quote);
  const sentences = (view.sentences ?? []).filter((s) => claims(s.verdict) && !s.shown.some((p) => claims(p.verdict) && shows(p.evidence))).map((s) => s.words);
  const same = (view.sameName ?? []).filter((x) => !shows(x.entry.evidence)).map((x) => x.original.quote);
  return [...answered, ...sentences, ...same];
};
