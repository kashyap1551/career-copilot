import { citedPieces, originalOf, type EngineView } from "../cv/engineView";
import { match } from "./match";
import { foldText } from "./text";
import type { Job, Profile, Requirement, SkillId } from "./types";

// Step 8.3 (docs/PLAN-8.3.md v2, sections 4 and 10): which CV lines are sent to the AI, and for which requirement. Pure code: no AI, no network, no
// clock, nothing from app/ or lib/ai. The engine decides (rule 1): a pair exists only for a requirement the engine says is MET, with the evidence line the
// engine itself found (a hand-added skill with no CV line, a skill in progress and an unmet requirement never give a pair). The AI only words it.
// CR-17 (owner's decision of 2026-12-05): a requirement the AI check judged MET also gives a pair, with the CV line the check cited (only from answers
// that the proof of lib/engine/evidenceProof.ts accepted). The same line rules apply, and the line must be the profile's own.
// CR-19 (owner's decision of 2026-12-05): the page's pairs follow the fit report's rows (`chooseReportPairs`). A row the report shows as met gives the
// CV line that row cites; a line it does not cite for a met row is never chosen. An "or" sentence cites one line, so it gives one pair; a sentence of
// "and" cites the line of each part (the parts the check answered share one), so each cited line gives its pair.

export const MAX_PAIRS = 5;

// D3: a line that shows something the person is only learning or planning is never used (folded whole words; "learned" is not a marker).
export const LEARNING_MARKERS: ReadonlySet<string> = new Set(["learning", "studying", "planning", "currently", "lerne", "lernen", "lernend", "studiere", "geplant"]);

export type BulletPair = {
  id: number; // 1, 2, 3 ... in the order of the pairs
  requirement: string; // the ad's own quote of the requirement
  skillId: SkillId; // the skill that meets it
  line: number; // the CV line that shows it (1-based, as the page numbers the CV)
  text: string; // that line, as the profile holds it
};

export function hasLearningMarker(text: string): boolean {
  return foldText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .some((w) => LEARNING_MARKERS.has(w));
}

// A CV line a met requirement can be written from: the requirement's words and the line that shows it.
type MetLine = { requirement: string; skillId: SkillId; line: number; text: string };

// Pairs in the order given: one pair per distinct CV line (the first requirement that uses the line); at most `max` pairs.
function numberPairs(profile: Profile, candidates: MetLine[], max: number): BulletPair[] {
  const pairs: BulletPair[] = [];
  const usedLines = new Set<number>();
  for (const c of candidates) {
    if (pairs.length >= max) break;
    if (usedLines.has(c.line) || c.text.trim() === "" || hasLearningMarker(c.text)) continue;
    if (profile.cvLines[c.line - 1] !== c.text) continue; // "no evidence, never met": the cited line is the profile's own
    usedLines.add(c.line);
    pairs.push({ id: pairs.length + 1, requirement: c.requirement, skillId: c.skillId, line: c.line, text: c.text });
  }
  return pairs;
}

// The requirements one by one, as the eval of the bullets builds them (no sentences, no check). `profile` and `job` are the ENGINE's (`engineProfile` and
// `engineJobs[i]` of roadmapInputs). Musts, then nice-to-haves, each in the ad's order.
export function chooseBulletPairs(profile: Profile, job: Job, max: number = MAX_PAIRS): BulletPair[] {
  const result = match(profile, job);
  const lines = [...result.musts, ...result.nices].flatMap((r): MetLine[] =>
    r.met && r.metBy !== null ? [{ requirement: r.requirement.quote, skillId: r.metBy.skillId, line: r.metBy.evidence.line, text: r.metBy.evidence.text }] : [],
  );
  return numberPairs(profile, lines, max);
}

// CR-19: the pairs of the page. `view` is the engine view the fit report is drawn from (app/fitReport.ts: `sentences: true`, with the check's answers that
// belong to the ad and profile). The lines of the skill list (and of a same-name skill) first, then the lines the check cited: musts, then nice-to-haves, each
// in the ad's order. A line of the check is its main line, never an extra one, and names no skill of our list (`skillId` is empty).
export function chooseReportPairs(view: EngineView, max: number = MAX_PAIRS): BulletPair[] {
  const result = match(view.engineProfile, view.engineJob);
  const origin = originalOf(view);
  const checkedAlone = new Set<Requirement>((view.aiJudged ?? []).flatMap((x) => (x.sentence ? [] : [x.original])));
  const byList: MetLine[] = [];
  const byCheck: MetLine[] = [];
  for (const r of [...result.musts, ...result.nices]) {
    if (!r.met || r.metBy === null) continue;
    const sentence = view.sentences?.find((s) => s.engine === r.requirement);
    if (sentence) {
      for (const p of citedPieces(sentence)) {
        if (p.evidence === null) continue;
        const check = p.source === "AI";
        (check ? byCheck : byList).push({ requirement: sentence.representative.quote, skillId: check ? "" : (p.skillId ?? ""), line: p.evidence.line, text: p.evidence.text });
      }
    } else {
      const check = checkedAlone.has(origin.get(r.requirement) ?? r.requirement);
      (check ? byCheck : byList).push({ requirement: r.requirement.quote, skillId: check ? "" : r.metBy.skillId, line: r.metBy.evidence.line, text: r.metBy.evidence.text });
    }
  }
  return numberPairs(view.engineProfile, [...byList, ...byCheck], max);
}
