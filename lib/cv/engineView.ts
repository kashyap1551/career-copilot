import { isUnlistedId, splitJudgeable } from "../engine/judgeable";
import { checkRequirement } from "../engine/match";
import { groupVerdict, sentenceGroups, type PieceVerdict, type SentenceGroup, type SentenceKind } from "../engine/sentences";
import type { Evidence, Job, Profile, ProfileSkill, Requirement, RequirementResult, SkillId } from "../engine/types";

import type { BuiltProfile, KeptEntry } from "./profile";

export type { KeptEntry };

// Step 7.1a (docs/PLAN-7.1.md sections 5 and 6) and EC-1 (docs/PLAN-EVERY-CV.md 4.2 and 4.4): what the rules engine is handed for ONE ad and the
// profile in use. Pure code: no AI, no network. It is the construction that `profileReport` (app/fitReport.ts) does before it calls match(),
// kept in one place so the report and the roadmap cannot disagree:
// - the ad keeps only the requirements in our skill list (docs/PLAN-FIT-LEVEL.md (a)); the others come back as `couldNotJudge`;
// - the engine only sees the kinds the person set: the ad's languages and city are blanked when unset;
// - the work mode is always passed on: an unset work mode means "all three accepted", so it can cause no conflict, and the
//   city check still runs when only a city is set.
//
// EC-1 adds two ways a requirement that is "not in our skill list" can still be judged, both by rewriting its ids BEFORE the engine, which is
// not changed (match.ts, fit.ts and unlock.ts do not know about this file):
//  - the SAME-NAME match, by plain code, no click: every id of the requirement is unlisted and a KEPT unlisted skill of the person has exactly the
//    same id. The requirement gets the id "kept:<slug>" and the profile gets one `have` skill with that id and the entry's own CV line.
//  - the verified ANSWERS of a click (the proof, lib/engine/evidenceProof.ts): met gets "ev:<n>" and a `have` skill with the entry's CV line;
//    partly and none get "ev:<n>" and NO skill, so the engine counts them as missing. A requirement with no answer is left alone and is set aside
//    as "could not judge" exactly as before.
//
// EC-9a (D-S1 option A, lib/engine/sentences.ts) adds ONE AD SENTENCE, ONE ANSWER, only when the caller asks (`extras.sentences: true`; the page's report and the
// eval do, the plan of a check and the roadmap do not): the requirements whose words are the same are judged as pieces (list, same-name, the check's answer,
// which applies to every piece of the sentence that needed the AI), the sentence gets ONE result ("or": any piece; any other sentence: all pieces), and the
// engine sees ONE requirement for it, with the id "sent:<n>" (n the place of its first piece, from 1) and, when it is met, one `have` skill with the evidence
// of the piece that counts. A sentence that is not judged is one entry of `couldNotJudge`. `sentences` says how each sentence came out. With no sentence of
// two or more pieces the result is exactly what it was.
// EC-11b (owner decision 2026-12-01, D-S1 amendment): in a sentence that was sent, the check's proven answer also decides every piece the skill list judged
// "none" (source "AI"); a piece the list judged "met" is never lowered, and a sentence with no proven answer is as before.
//
// The rewritten ids are for the engine only. The view says how to get back: `originalOf` (rewritten requirement -> the ad's own) and
// `originOfId` (rewritten id -> the original skill ids), and `displayNamer` writes names for them. With no answers and no kept entries the result
// is exactly what it was before EC-1, with no extra field.

export type EngineView = {
  engineJob: Job;
  engineProfile: Profile;
  couldNotJudge: Requirement[];
  // Present only when something was rewritten:
  originalOf?: Map<Requirement, Requirement>;
  originOfId?: Map<string, string[]>;
  aiJudged?: AiJudgedItem[]; // the requirements judged by an accepted answer, in the ad's order
  sameName?: { original: Requirement; entry: KeptEntry }[]; // the requirements met by the same-name match
  sentences?: SentenceView[]; // EC-9a: the sentences of two or more pieces (only with `extras.sentences`)
};

// EC-9a: one piece of a sentence and how it was judged.
export type SentencePiece = {
  index: number; // its place in the ad's list
  original: Requirement;
  verdict: PieceVerdict;
  source: "list" | "same-name" | "AI" | "not judged";
  evidence: Evidence | null; // the CV line that shows it (met; for the AI also partly)
  skillId: SkillId | null; // the skill the line is shown under (list and same-name)
  entry: KeptEntry | null; // the check's entry, or the kept skill of the same-name match
  quote: string | null; // the check's quote
  more?: ViewExtraLine[]; // the check's proven extra lines (EC-10b)
  reason: RequirementResult["reason"]; // why a piece judged by the list is not met
  expectedDate: string | null; // for "in-progress"
};

export type SentenceView = {
  words: string;
  kind: SentenceKind;
  importance: "must" | "nice";
  pieces: SentencePiece[];
  verdict: PieceVerdict; // what the sentence is (lib/engine/sentences.ts groupVerdict)
  shown: SentencePiece[]; // the pieces whose evidence counts: for a met "or" sentence the first met piece, else every piece
  representative: Requirement; // the ad's own requirement standing for the sentence: its first piece with the sentence's importance
  engine: Requirement | null; // the requirement the engine saw (null: the sentence is not judged)
};

// An accepted answer, tied to the requirement by its place in the ad's list. met needs an entry.
// EC-10b: `more` holds the PROVEN extra lines of the answer, in order (the entry as the page names it, and the quote). The engine uses the main line only.
export type ViewExtraLine = { entry: KeptEntry; quote: string };
export type ViewAnswer = { index: number; verdict: "met" | "partly" | "none"; entry: KeptEntry | null; quote: string | null; more?: ViewExtraLine[] };
export type ViewExtras = { answers?: ViewAnswer[]; unlistedKept?: KeptEntry[]; sentences?: boolean };
// For a sentence of two or more pieces there is ONE item: `original` is the sentence's representative, `sentence` says the rest.
export type AiJudgedItem = { index: number; original: Requirement; verdict: ViewAnswer["verdict"]; entry: KeptEntry | null; quote: string | null; more?: ViewExtraLine[]; sentence?: SentenceView };

// CR-19: the pieces whose CV line a sentence's row cites, in order: the pieces that count (`shown`), and of those the check answered only the first (they share
// one answer, so the row names its line once). The report's row text (app/fitReport.ts) and the CV bullets (lib/engine/bulletPairs.ts) both read it here.
export function citedPieces(sv: SentenceView): SentencePiece[] {
  const firstAi = sv.shown.find((p) => p.source === "AI");
  return sv.shown.filter((p) => p.source !== "AI" || p === firstAi);
}

// The words of a sentence of two or more pieces, for the fit report and the typed-skills-list report: its label (every piece's own name, joined by "or" or
// "and"), and what is named as missing (an "or" sentence names all its alternatives, any other sentence only the pieces that are not met).
const joinedNames = (sv: SentenceView, pieces: SentencePiece[], labelOf: (ids: string[]) => string) =>
  [...new Set(pieces.map((p) => labelOf(p.original.skillIds)))].join(sv.kind === "or" ? " or " : " and ");
export const sentenceLabel = (sv: SentenceView, labelOf: (ids: string[]) => string) => joinedNames(sv, sv.pieces, labelOf);
export const sentenceMissing = (sv: SentenceView, labelOf: (ids: string[]) => string) =>
  joinedNames(sv, sv.kind === "or" ? sv.pieces : sv.pieces.filter((p) => p.verdict !== "met"), labelOf);

const NO_MAP: Map<Requirement, Requirement> = new Map();

// The map back (empty when nothing was rewritten).
export const originalOf = (view: EngineView): Map<Requirement, Requirement> => view.originalOf ?? NO_MAP;

// A name for any id the engine saw, the original one for a rewritten id: "Wound care", never "ev:3".
export function displayNamer(view: EngineView, nameOf: (id: string) => string): (id: string) => string {
  return (id) => {
    const origin = view.originOfId?.get(id);
    return origin ? origin.map(nameOf).join(" or ") : nameOf(id);
  };
}

export function engineView(job: Job, built: BuiltProfile, extras?: ViewExtras): EngineView {
  const { profile, set } = built;
  // The kept entries come from the caller, or from the profile itself when it holds them (EC-2 puts them there).
  const kept = extras?.unlistedKept ?? built.unlistedKept ?? [];
  const answers = extras?.answers ?? [];

  // Rewrite what can be judged now.
  const rewritten = new Map<number, Requirement>();
  const originalOfMap = new Map<Requirement, Requirement>();
  const originOfId = new Map<string, string[]>();
  const added: ProfileSkill[] = [];
  const aiJudged: AiJudgedItem[] = [];
  const sameName: { original: Requirement; entry: KeptEntry }[] = [];

  const rewrite = (i: number, r: Requirement, id: string, skill: { evidence: Evidence } | null) => {
    const next: Requirement = { ...r, skillIds: [id] };
    rewritten.set(i, next);
    originalOfMap.set(next, r);
    originOfId.set(id, r.skillIds);
    if (skill && !added.some((s) => s.skillId === id)) added.push({ kind: "have", skillId: id, evidence: skill.evidence });
  };

  // EC-9a: the sentences of two or more pieces, when the caller asks for them.
  const multi: SentenceGroup[] = extras?.sentences === true ? sentenceGroups(job.requirements).filter((g) => g.indexes.length > 1) : [];
  const groupOfIndex = new Map<number, SentenceGroup>();
  for (const g of multi) for (const i of g.indexes) groupOfIndex.set(i, g);

  job.requirements.forEach((r, i) => {
    if (!r.skillIds.every(isUnlistedId)) return; // judged by the skill list: never touched
    // 1. the same-name match: the same id on both sides (never a near spelling)
    for (const id of r.skillIds) {
      const hit = kept.find((k) => k.skillId === id);
      if (hit) {
        rewrite(i, r, `kept:${hit.skillId.replace(/^new:/, "")}`, hit);
        sameName.push({ original: r, entry: hit });
        return;
      }
    }
    // 2. the verified answer of a click, if there is one (the first for this requirement)
    // The answer of a check is for the place that was sent; a sentence is sent once, so it applies to every piece of the sentence that needs the AI.
    const sentence = groupOfIndex.get(i);
    const a = answers.find((x) => x.index === i) ?? (sentence ? answers.find((x) => sentence.indexes.includes(x.index)) : undefined);
    if (!a) return;
    if (a.verdict === "met") {
      if (a.entry === null) return; // a met answer with no entry cannot be shown: left alone
      rewrite(i, r, `ev:${i + 1}`, a.entry);
    } else {
      rewrite(i, r, `ev:${i + 1}`, null);
    }
    aiJudged.push({ index: i, original: r, verdict: a.verdict, entry: a.entry, quote: a.quote, ...(a.more ? { more: a.more } : {}) });
  });

  // EC-9a: one result for each sentence of two or more pieces, and ONE requirement for the engine.
  const sentenceViews: SentenceView[] = [];
  const placed = new Map<number, Requirement>(); // the place of a sentence's first piece -> what the engine list holds there (absent: nothing)
  if (multi.length > 0) {
    const judging: Profile = { ...profile, ...(added.length > 0 ? { skills: [...profile.skills, ...added] } : {}) };
    const aiAt = new Map(aiJudged.map((x) => [x.index, x]));
    const sameNameOf = new Map(sameName.map((x) => [x.original, x.entry]));
    for (const g of multi) {
      // EC-11b (owner decision 2026-12-01, D-S1 amendment): a sentence that was sent has ONE proven answer (it applies to the pieces that were sent). That answer
      // also decides every piece the skill list judged "none": a listed piece judged "met" is never lowered, and a sentence with no proven answer is as before.
      const sentAnswer = g.indexes.map((i) => aiAt.get(i)).find((x) => x !== undefined);
      const pieces: SentencePiece[] = g.indexes.map((i) => {
        const original = job.requirements[i];
        const seenPiece = rewritten.get(i) ?? original;
        const base = { index: i, original, skillId: null, entry: null, quote: null, evidence: null, reason: null, expectedDate: null };
        const hit = sameNameOf.get(original);
        if (hit) return { ...base, verdict: "met" as const, source: "same-name" as const, evidence: hit.evidence, skillId: hit.skillId, entry: hit };
        const ai = aiAt.get(i);
        if (ai) return { ...base, verdict: ai.verdict, source: "AI" as const, evidence: ai.entry?.evidence ?? null, skillId: ai.entry?.skillId ?? null, entry: ai.entry, quote: ai.quote, ...(ai.more ? { more: ai.more } : {}) };
        if (seenPiece.skillIds.every(isUnlistedId)) return { ...base, verdict: "notJudged" as const, source: "not judged" as const };
        const res = checkRequirement(judging, seenPiece);
        if (res.met && res.metBy) return { ...base, verdict: "met" as const, source: "list" as const, evidence: res.metBy.evidence, skillId: res.metBy.skillId };
        if (sentAnswer) {
          return { ...base, verdict: sentAnswer.verdict, source: "AI" as const, evidence: sentAnswer.entry?.evidence ?? null, skillId: sentAnswer.entry?.skillId ?? null, entry: sentAnswer.entry, quote: sentAnswer.quote, ...(sentAnswer.more ? { more: sentAnswer.more } : {}) };
        }
        return { ...base, verdict: "none" as const, source: "list" as const, reason: res.reason, expectedDate: res.expectedDate };
      });
      const verdict = groupVerdict(g.kind, pieces.map((p) => p.verdict));
      const shown = g.kind === "or" && verdict === "met" ? [pieces.find((p) => p.verdict === "met")!] : pieces;
      const representative = g.indexes.map((i) => job.requirements[i]).find((r) => r.importance === g.importance)!;
      let engine: Requirement | null = null;
      if (verdict === "notJudged") {
        // One entry of "could not judge": a piece that is not in our list (so the engine set-aside rule takes it), with the sentence's weight.
        const open = pieces.find((p) => p.verdict === "notJudged")!.original;
        placed.set(g.indexes[0], open.importance === g.importance ? open : { ...open, importance: g.importance });
      } else {
        const id = `sent:${g.indexes[0] + 1}`;
        engine = { ...representative, skillIds: [id] };
        originalOfMap.set(engine, representative);
        originOfId.set(id, [...new Set(pieces.flatMap((p) => p.original.skillIds))]);
        if (verdict === "met") added.push({ kind: "have", skillId: id, evidence: shown[0].evidence! });
        placed.set(g.indexes[0], engine);
      }
      sentenceViews.push({ words: g.words, kind: g.kind, importance: g.importance, pieces, verdict, shown, representative, engine });
    }
    // The check's answers are counted for a sentence once: one item for it, in the place of its first piece answered by the check.
    const kept = aiJudged.filter((x) => !groupOfIndex.has(x.index));
    for (const sv of sentenceViews) {
      const first = sv.pieces.find((p) => p.source === "AI" && aiAt.has(p.index)); // the piece that was SENT (EC-11b: a listed piece the answer decided is not it)
      if (first) kept.push({ index: first.index, original: sv.representative, verdict: sv.verdict as ViewAnswer["verdict"], entry: first.entry, quote: first.quote, ...(first.more ? { more: first.more } : {}), sentence: sv });
    }
    aiJudged.length = 0;
    aiJudged.push(...kept.sort((a, b) => a.index - b.index));
  }

  const listed = multi.length > 0 ? job.requirements.flatMap((r, i) => (groupOfIndex.has(i) ? (placed.has(i) ? [placed.get(i)!] : []) : [rewritten.get(i) ?? r])) : null;
  const seen =
    rewritten.size > 0 || multi.length > 0
      ? { ...job, requirements: listed ?? job.requirements.map((r, i) => rewritten.get(i) ?? r) }
      : job;
  const { judged: judgedJob, couldNotJudge } = splitJudgeable(seen);
  const engineJob: Job = {
    ...judgedJob,
    constraints: {
      ...job.constraints,
      languages: set.language ? job.constraints.languages : [],
      location: set.location ? job.constraints.location : null,
    },
  };
  const engineProfile = {
    ...profile,
    ...(added.length > 0 ? { skills: [...profile.skills, ...added] } : {}),
    constraints: {
      ...profile.constraints,
      workModes: set.workMode ? profile.constraints.workModes : (["onsite", "hybrid", "remote"] as const).slice(),
    },
  };
  if (rewritten.size === 0 && multi.length === 0) return { engineJob, engineProfile, couldNotJudge };
  return {
    engineJob,
    engineProfile,
    couldNotJudge,
    originalOf: originalOfMap,
    originOfId,
    aiJudged,
    sameName,
    ...(multi.length > 0 ? { sentences: sentenceViews } : {}),
  };
}
