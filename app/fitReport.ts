import { conflictLine, levelName } from "@/lib/engine/explain";
import { noLevelReason } from "@/lib/engine/judgeable";
import { languageName, match, MODE_NAMES } from "@/lib/engine/match";
import type { FitLevel, Job, Requirement, RequirementResult, Skill } from "@/lib/engine/types";
import { citedPieces, engineView, originalOf, sentenceLabel, sentenceMissing, type SentencePiece, type SentenceView, type ViewExtraLine, type ViewExtras } from "@/lib/cv/engineView";
import { aiCountsSentence, aiRowText, thrownAwayLine } from "@/lib/engine/evidenceText";
import { CONFLICT_KIND, KINDS, KIND_WORDS, type BuiltProfile, type Kind } from "@/lib/cv/profile";
import type { SummaryPick } from "./summary";
import {
  countsSentence,
  fitLabelText,
  NO_REQUIREMENTS_SENTENCE,
  NO_SKILLS_PROFILE_SENTENCE,
  noMustHaveJudgeableSentence,
  NOT_JUDGED_SENTENCE,
  type RequirementRow,
} from "./skillsOnly";

// Step 4.3 (changed by docs/PLAN-FIT-LEVEL.md): the fit report for a confirmed profile. Pure functions (no AI, no
// network). It judges only the kinds of constraint the person set AND the ad
// states; every other kind is listed as "not judged", with the reason, and the
// label says which kinds were judged. The engine is not changed: the kinds the
// person did not set are passed to it as "not stated". See docs/PLAN-4.3.md.

export type ProfileReport = {
  fitLabel: string; // "Good (skills only)" or "Stretch (judged: skills, years)"
  level: FitLevel | null; // the level the label names; null when no level is shown (the list of saved ads sorts on it)
  namedReason: string | null; // the lead sentence of the explanation for a Long shot set by a conflict that can't be closed, else null
  explanation: string;
  counts: { mustsMet: number; mustsTotal: number; nicesMet: number; nicesTotal: number };
  rows: RequirementRow[];
  unlistedRequirements: number; // requirements not in our skill list yet: shown as "could not judge", never counted
  couldNotJudge: { musts: number; nices: number }; // the same, apart
  judged: Kind[];
  notJudged: string[];
  conflicts: string[];
  conflictKinds: Kind[]; // the kind of each conflict above, in the same order
  satisfied: string[]; // one short line for each judged kind that has no conflict ("Location: fine. ...")
  checkYourself: string[];
  picks: SummaryPick[]; // CR-31: one for each requirement as the page shows it, in the ad's order (app/summary.ts)
  // EC-1: present only when the check's answers were handed in (docs/PLAN-EVERY-CV.md 4.5). The rows judged by the AI, apart from `rows`.
  aiRows?: AiRow[];
  aiJudged?: { musts: number; nices: number };
  thrownAwayLine?: string | null;
};

export type AiRow = {
  quote: string; // the ad's own words
  importance: "must" | "nice";
  label: string; // the requirement's own skill name(s)
  verdict: "met" | "partly" | "none";
  text: string; // the line a person reads: the verdict, the CV line, the quote
  inferred: boolean;
};

// EC-10b: the extra cited lines of an AI answer, as the row text shows them (the CV line number and the quote), in order.
const moreLines = (more: ViewExtraLine[] | undefined) => (more ?? []).map((m) => ({ line: m.entry.evidence.line, quote: m.quote }));

const CAP: Record<Kind, string> = {
  location: "Location",
  language: "Language",
  workMode: "Work mode",
  years: "Years",
  startDate: "Start date",
};

// Does the ad state this kind in a way the engine can judge?
function statedByAd(kind: Kind, job: Job): boolean {
  const c = job.constraints;
  switch (kind) {
    case "location":
      return c.location !== null && c.remote !== null && c.remote !== "remote";
    case "language":
      return c.languages.length > 0;
    case "workMode":
      return c.remote !== null;
    case "years":
      return c.minYears !== null;
    case "startDate":
      return c.startDate !== null;
  }
}

// What the ad says for this kind, in words, or null.
function adSays(kind: Kind, job: Job): string | null {
  const c = job.constraints;
  switch (kind) {
    case "location":
      return c.location;
    case "language":
      return c.languages.length === 0
        ? null
        : c.languages.map((l) => `${languageName(l.code)}${l.level ? ` at ${l.level}` : ""}`).join(", ");
    case "workMode":
      return c.remote === null ? null : MODE_NAMES[c.remote];
    case "years":
      return c.minYears === null ? null : `${c.minYears} ${c.minYears === 1 ? "year" : "years"}`;
    case "startDate":
      return c.startDate;
  }
}

// `extras` (EC-1) carries the verified answers of a click and the kept unlisted skills (lib/cv/engineView.ts), and how many answers the proof threw
// away. Without it the report is exactly what it was.
export function profileReport(
  job: Job,
  built: BuiltProfile,
  skills: Skill[],
  unlisted: Skill[],
  extras?: ViewExtras & { thrownAway?: number },
): ProfileReport {
  const { profile, set } = built;

  // The engine only sees the kinds the person set and the requirements in our skill list: lib/cv/engineView.ts (the
  // same construction the roadmap uses; docs/PLAN-7.1.md section 5).
  // EC-9a: one ad sentence is one requirement for the level, the check and the page (lib/engine/sentences.ts).
  const view = engineView(job, built, { ...extras, sentences: true });
  const { engineJob, engineProfile, couldNotJudge } = view;
  const result = match(engineProfile, engineJob);
  // The ad's own requirement for each one the engine saw (rewritten ones go back to their original), and the other way round.
  const origin = originalOf(view);
  const originalReq = (r: Requirement) => origin.get(r) ?? r;
  const rewrittenFor = new Map<Requirement, Requirement>([...origin].map(([rewritten, original]) => [original, rewritten]));
  const aiByOriginal = new Map((view.aiJudged ?? []).map((x) => [x.original, x]));

  const judged = KINDS.filter((k) => set[k] && statedByAd(k, job));
  const notJudgedKinds = KINDS.filter((k) => !judged.includes(k));

  const nameOf = (id: string) =>
    skills.find((s) => s.id === id)?.name ?? unlisted.find((s) => s.id === id)?.name ?? id;
  const labelOf = (ids: string[]) => ids.map(nameOf).join(" or ");

  // EC-9a: a sentence of two or more pieces is ONE row. Its words, its result and the evidence of the pieces that count.
  const sentenceByFirst = new Map((view.sentences ?? []).map((sv) => [sv.pieces[0].index, sv]));
  const inSentence = new Set((view.sentences ?? []).flatMap((sv) => sv.pieces.map((p) => p.index)));
  const sentenceByEngine = new Map((view.sentences ?? []).flatMap((sv) => (sv.engine ? [[sv.engine, sv] as const] : [])));
  const word = (sv: SentenceView) => (sv.kind === "or" ? " or " : " and ");
  const uniq = (items: string[]) => [...new Set(items)];
  const listDetail = (label: string, why: SentencePiece["reason"], expectedDate: string | null) =>
    why === "in-progress"
      ? `${label}: in progress, expected ${expectedDate}`
      : why === "no-cv-line"
        ? `${label}: added by hand with no CV line, so it does not count. Add a line about it to your CV text and read again.`
        : `${label}: not on your profile`;
  // The evidence of the pieces that count, one text each; the pieces the check answered share ONE answer, so they are one text.
  const sentenceDetails = (sv: SentenceView): string[] => {
    const out: string[] = [];
    for (const p of citedPieces(sv)) {
      const label = labelOf(p.original.skillIds);
      if (p.source === "AI") {
        const aiPieces = sv.shown.filter((x) => x.source === "AI");
        out.push(
          aiRowText({
            label: uniq(aiPieces.map((x) => labelOf(x.original.skillIds))).join(word(sv)),
            verdict: p.verdict as "met" | "partly" | "none",
            line: p.evidence?.line ?? null,
            quote: p.quote,
            entryName: p.entry?.name ?? null,
            inferred: p.entry?.inferred ?? false,
            more: moreLines(p.more),
          }),
        );
      } else if (p.verdict === "met" && p.evidence) {
        out.push(`${p.source === "list" ? nameOf(p.skillId ?? "") : label}: CV line ${p.evidence.line}: "${p.evidence.text}"`);
      } else if (p.verdict === "notJudged") {
        out.push(`${label}: not in our skill list yet, so we could not judge it.`);
      } else {
        out.push(listDetail(label, p.reason, p.expectedDate));
      }
    }
    return out;
  };

  // Rows in the ad's order, musts then nice-to-haves; an unlisted requirement keeps its place and says "could not judge".
  const byRequirement = new Map<Requirement, RequirementResult>();
  for (const r of [...result.musts, ...result.nices]) byRequirement.set(r.requirement, r);
  type Unit = { requirement: Requirement; importance: "must" | "nice"; sentence: SentenceView | null };
  const units: Unit[] = job.requirements.flatMap((requirement, i): Unit[] => {
    const sentence = sentenceByFirst.get(i);
    if (sentence) return [{ requirement: sentence.representative, importance: sentence.importance, sentence }];
    return inSentence.has(i) ? [] : [{ requirement, importance: requirement.importance, sentence: null }];
  });
  const inOrder = [...units.filter((u) => u.importance === "must"), ...units.filter((u) => u.importance === "nice")];
  const rows: RequirementRow[] = inOrder.flatMap((unit): RequirementRow[] => {
    const requirement = unit.requirement;
    if (unit.sentence) {
      const sv = unit.sentence;
      if (sv.pieces.some((p) => p.source === "AI")) return []; // shown in the block of the rows judged by the AI
      return [
        {
          quote: sv.words,
          importance: sv.importance,
          label: sentenceLabel(sv, labelOf),
          status: sv.verdict === "met" ? "met" : sv.verdict === "notJudged" ? "unlisted" : "missing",
          detail: sentenceDetails(sv).join(" | "),
        },
      ];
    }
    if (aiByOriginal.has(requirement)) return [];
    const label = labelOf(requirement.skillIds);
    const base = { quote: requirement.quote, importance: requirement.importance, label };
    const r = byRequirement.get(rewrittenFor.get(requirement) ?? requirement);
    if (!r) {
      return [{ ...base, status: "unlisted" as const, detail: `${label}: not in our skill list yet, so we could not judge it.` }];
    }
    if (r.met && r.metBy) {
      // A requirement met by the same-name match was rewritten for the engine: say its own name, never the engine's id.
      const shown = rewrittenFor.has(requirement) ? label : nameOf(r.metBy.skillId);
      return [
        {
          ...base,
          status: "met" as const,
          detail: `${shown}: CV line ${r.metBy.evidence.line}: "${r.metBy.evidence.text}"`,
        },
      ];
    }
    if (r.reason === "in-progress") {
      return [{ ...base, status: "missing" as const, detail: `${label}: in progress, expected ${r.expectedDate}` }];
    }
    if (r.reason === "no-cv-line") {
      return [
        {
          ...base,
          status: "missing" as const,
          detail: `${label}: added by hand with no CV line, so it does not count. Add a line about it to your CV text and read again.`,
        },
      ];
    }
    return [{ ...base, status: "missing" as const, detail: `${label}: not on your profile` }];
  });

  // CR-31: the same results once more, as picks for the short report: the state of each requirement and the CV lines that show it.
  const linesOf = (pieces: SentencePiece[]) => [...new Set(pieces.flatMap((p) => (p.evidence && (p.verdict === "met" || p.verdict === "partly") ? [p.evidence.line] : [])))];
  const picks = units.map((unit): SummaryPick => {
    const sv = unit.sentence;
    if (sv) {
      const base = { quote: sv.words, importance: sv.importance };
      if (sv.verdict === "notJudged") return { ...base, state: "unjudged", lines: [] };
      const state = sv.verdict === "none" ? "missing" : sv.verdict === "partly" && sv.pieces.some((p) => p.source === "AI") ? "partly" : sv.verdict === "met" ? "met" : "missing";
      return { ...base, state, lines: state === "missing" ? [] : linesOf(citedPieces(sv)) };
    }
    const requirement = unit.requirement;
    const base = { quote: requirement.quote, importance: requirement.importance };
    const ai = aiByOriginal.get(requirement);
    if (ai) {
      const state = ai.verdict === "none" ? "missing" : ai.verdict;
      return { ...base, state, lines: state !== "missing" && ai.entry ? [ai.entry.evidence.line] : [] };
    }
    const r = byRequirement.get(rewrittenFor.get(requirement) ?? requirement);
    if (!r) return { ...base, state: "unjudged", lines: [] };
    return r.met && r.metBy ? { ...base, state: "met", lines: [r.metBy.evidence.line] } : { ...base, state: "missing", lines: [] };
  });

  // No filter is needed: the engine only saw the kinds that are judged (the others
  // were passed as "not stated"), so every conflict is of a judged kind. The grid
  // test R14 in tests/profileReport.test.ts checks that fact over 2,048 inputs.
  const conflicts = result.conflicts.map(conflictLine);
  const conflictKinds = result.conflicts.map((c) => CONFLICT_KIND[c.kind]);

  const notJudged: string[] = [];
  for (const k of notJudgedKinds) {
    const says = adSays(k, job);
    if (!set[k]) {
      notJudged.push(
        says !== null
          ? `${CAP[k]}: the ad says ${says}; not judged because you did not set yours.`
          : `${CAP[k]}: not judged (you did not set yours, and the ad does not say).`,
      );
    } else if (k === "location" && says !== null) {
      // The ad does name a city, so never say it "does not say" (docs/PLAN-4.3.md, R13). The engine
      // does not compare a city when the work mode is unknown, and a remote job needs none.
      notJudged.push(
        job.constraints.remote === "remote"
          ? `Location: the ad says ${says}, but the job is remote, so no city is needed; not judged.`
          : `Location: the ad says ${says} but not whether the job is on-site, hybrid or remote; not judged.`,
      );
    } else {
      notJudged.push(`${CAP[k]}: not judged (the ad does not say).`);
    }
  }
  // A judged kind can still have a part the engine could not compare (a language with no level).
  for (const n of result.notJudged) {
    const k = CONFLICT_KIND[n.kind];
    if (judged.includes(k)) notJudged.push(`${CAP[k]}: ${n.reason}`);
  }

  const unjudgedMusts = couldNotJudge.filter((r) => r.importance === "must").length;
  const unjudgedNices = couldNotJudge.length - unjudgedMusts;
  const noLevel = noLevelReason({
    requirements: job.requirements.length,
    judgedMusts: result.counts.mustsTotal,
    unjudgedMusts,
    // EC-8b (finding D-R2): a profile whose only skills are unlisted has none of its own in `profile.skills`; a must-have judged by the same-name match or
    // by an accepted answer of the check is a judgment on what the person has, so it counts as having skills. With neither, the rule is what it was.
    skillCount: profile.skills.length + (view.sameName?.length ?? 0) + (view.aiJudged?.length ?? 0),
  });

  const missing = result.musts
    .filter((m) => !m.met)
    .map((m) => {
      const sv = sentenceByEngine.get(m.requirement);
      return sv ? sentenceMissing(sv, labelOf) : labelOf(originalReq(m.requirement).skillIds);
    });
  const aiItems = view.aiJudged ?? [];
  const aiMusts = aiItems.filter((x) => x.original.importance === "must").length;
  const aiNices = aiItems.length - aiMusts;
  const counts =
    aiMusts > 0
      ? aiCountsSentence(result.counts.mustsTotal, result.counts.mustsMet, missing, aiMusts, unjudgedMusts)
      : countsSentence(result.counts.mustsTotal, missing, "on your profile", unjudgedMusts);
  let usual: string;
  if (judged.length === 0) {
    usual = `${counts} ${NOT_JUDGED_SENTENCE}`;
  } else {
    const found =
      conflicts.length === 0
        ? "No conflict was found in what you set."
        : conflicts.length === 1
          ? "1 conflict was found in what you set (listed below)."
          : `${conflicts.length} conflicts were found in what you set (listed below).`;
    const rest = notJudgedKinds.length > 0 ? ` Not judged here: ${notJudgedKinds.map((k) => KIND_WORDS[k]).join(", ")}.` : "";
    usual = `${counts} ${found}${rest}`;
  }

  // (b) A Long shot decided by a conflict that can't be closed soon says which one (the first, the one fitLevel names).
  let explanation = usual;
  let namedReason: string | null = null;
  if (noLevel === "no-requirements") {
    explanation = NO_REQUIREMENTS_SENTENCE;
  } else if (noLevel === "no-must-have-judgeable") {
    explanation = noMustHaveJudgeableSentence(unjudgedMusts);
  } else if (noLevel === "no-skills") {
    explanation = `${NO_SKILLS_PROFILE_SENTENCE} ${usual}`;
  } else if (result.decidedBy.startsWith("unclosable-conflict:")) {
    const decider = result.conflicts.find((c) => !c.closable);
    if (decider) {
      namedReason = `Long shot because of ${KIND_WORDS[CONFLICT_KIND[decider.kind]]}: ${decider.message} That can't be closed soon.`;
      explanation = `${namedReason} ${usual}`;
    }
  }

  // (c) One short line for each kind that was judged and is fine, in the fixed order. A kind with a conflict gets none; a
  // kind the engine could not compare gets none (a language is judged one by one: only those with a level and no conflict).
  const cannotCompare = new Set(result.notJudged.map((n) => CONFLICT_KIND[n.kind]));
  const satisfied: string[] = [];
  for (const k of judged) {
    if (conflictKinds.includes(k)) continue;
    const c = job.constraints;
    if (k === "language") {
      const parts = c.languages.flatMap((l) => {
        if (l.level === null) return [];
        const has = profile.constraints.languages.find((x) => x.code.toLowerCase() === l.code.toLowerCase());
        return has ? [`The ad asks for ${languageName(l.code)} at ${l.level}; your profile has ${has.level}.`] : [];
      });
      if (parts.length > 0) satisfied.push(`Language: fine. ${parts.join(" ")}`);
      continue;
    }
    if (cannotCompare.has(k)) continue;
    if (k === "location" && c.location !== null) satisfied.push(`Location: fine. The job is in ${c.location}, and ${c.location} is on your profile.`);
    else if (k === "workMode" && c.remote !== null)
      satisfied.push(`Work mode: fine. The job is ${MODE_NAMES[c.remote]}, and your profile accepts ${MODE_NAMES[c.remote]}.`);
    else if (k === "years" && c.minYears !== null && profile.constraints.years !== null)
      satisfied.push(`Years: fine. The ad asks for ${c.minYears} ${c.minYears === 1 ? "year" : "years"}; your profile has ${profile.constraints.years}.`);
    else if (k === "startDate" && c.startDate !== null && profile.constraints.availableFrom !== null)
      satisfied.push(`Start date: fine. The ad wants a start by ${c.startDate}; you are available from ${profile.constraints.availableFrom}.`);
  }

  const inner = judged.length === 0 ? "skills only" : `judged: skills, ${judged.map((k) => KIND_WORDS[k]).join(", ")}`;
  return {
    fitLabel: fitLabelText(levelName(result.level), noLevel, inner, unjudgedMusts, "profile", aiMusts),
    level: noLevel === null ? result.level : null,
    namedReason,
    explanation,
    counts: result.counts,
    rows,
    picks,
    unlistedRequirements: couldNotJudge.length,
    couldNotJudge: { musts: unjudgedMusts, nices: unjudgedNices },
    judged,
    notJudged,
    conflicts,
    conflictKinds,
    satisfied,
    checkYourself: result.checkYourself,
    ...(aiItems.length > 0 || (extras?.thrownAway ?? 0) > 0
      ? {
          aiRows: [...aiItems]
            .sort((a, b) => (a.original.importance === b.original.importance ? a.index - b.index : a.original.importance === "must" ? -1 : 1))
            .map((x): AiRow => {
              if (x.sentence) {
                const sv = x.sentence;
                return {
                  quote: sv.words,
                  importance: sv.importance,
                  label: sentenceLabel(sv, labelOf),
                  verdict: x.verdict,
                  inferred: sv.shown.some((p) => p.source === "AI" && (p.entry?.inferred ?? false)),
                  text: sentenceDetails(sv).join(" | "),
                };
              }
              const label = labelOf(x.original.skillIds);
              return {
                quote: x.original.quote,
                importance: x.original.importance,
                label,
                verdict: x.verdict,
                inferred: x.entry?.inferred ?? false,
                text: aiRowText({
                  label,
                  verdict: x.verdict,
                  line: x.entry?.evidence.line ?? null,
                  quote: x.quote,
                  entryName: x.entry?.name ?? null,
                  inferred: x.entry?.inferred ?? false,
                  more: moreLines(x.more),
                }),
              };
            }),
          aiJudged: { musts: aiMusts, nices: aiNices },
          thrownAwayLine: thrownAwayLine(extras?.thrownAway ?? 0),
        }
      : {}),
  };
}
