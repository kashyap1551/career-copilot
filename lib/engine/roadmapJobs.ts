import { engineView, originalOf, type EngineView, type SentenceView } from "../cv/engineView";
import type { BuiltProfile } from "../cv/profile";
import { isUnlistedId, noLevelReason, splitJudgeable } from "./judgeable";
import type { Job, Requirement } from "./types";

// Step 7.1 (docs/PLAN-7.1.md sections 5 and 6, Amendments 3 and 4): which saved ads the gap list and the roadmap can use.
// Pure code: no AI, no network, no store.

// From this many saved ads we could judge the roadmap is shown as a real feature; below it, the printout labels it a test view
// (the command-line report, lib/engine/report-text.ts) and the page shows one threshold line instead.
export const ROADMAP_FROM_JOBS = 10;

export type RoadmapExclusion = "no-requirements" | "no-must-have-judgeable";

export type RoadmapBasis = {
  judged: Job; // `splitJudgeable(job).judged`: only requirements in our skill list; no blanking (that is `engineView`, which needs the profile)
  unjudgedMusts: number; // the must-haves not in our skill list (the caveat "(n must-haves not judged)")
  excluded: RoadmapExclusion | null; // why the ad is left out of the gap list and the roadmap, or null when it counts
};

// CR-21, EC-11c (docs/PLAN-EC-11c.md): what the "What to learn" box, the roadmap report and the analytics count for ONE sentence of two or more pieces,
// by the verdict the fit report gives it. The engine is not changed:
//  - not judged: one requirement set aside;
//  - an "or" sentence: ONE requirement that accepts the skills of every judged piece, so any one of them meets or unlocks it;
//  - any other sentence: its pieces (the same skills once), so all must be met and each unmet one can be named. If it is missing and also has a piece we
//    could not judge, ONE such piece is set aside too, so the job keeps its "not judged" caveat.
// Every piece carries the sentence's weight (a must if any piece is a must).
function countedAs(sentence: SentenceView, seen: (r: Requirement) => Requirement): Requirement[] {
  const weighted = (r: Requirement): Requirement => ({ ...r, importance: sentence.importance });
  const open = sentence.pieces.find((p) => p.verdict === "notJudged");
  if (sentence.verdict === "notJudged") return [weighted(open!.original)];
  const judged = sentence.pieces.filter((p) => p.verdict !== "notJudged").map((p) => seen(p.original));
  if (sentence.kind === "or") return [{ ...weighted(sentence.representative), skillIds: [...new Set(judged.flatMap((r) => r.skillIds))] }];
  const once = [...new Map(judged.map((r) => [r.skillIds.join(" "), weighted(r)])).values()];
  return open ? [...once, weighted(open.original)] : once;
}

// The engine's view of one ad for those three: `engineView` for each requirement on its own (the same-name ids, the profile, the blanked constraints),
// with every sentence of two or more pieces counted once. The verdicts are `engineView`'s sentence verdicts, the fit report's own, without the check's
// answers (these three count saved ads, and answers are not saved). With no such sentence the result is `engineView`'s.
export function roadmapView(job: Job, built: BuiltProfile): EngineView {
  const alone = engineView(job, built);
  const { sentences } = engineView(job, built, { sentences: true });
  if (!sentences) return alone;
  const rewritten = new Map([...originalOf(alone)].map(([r, original]) => [original, r]));
  const seen = (r: Requirement) => rewritten.get(r) ?? r;
  const byFirst = new Map(sentences.map((s) => [s.pieces[0].index, s]));
  const inSentence = new Set(sentences.flatMap((s) => s.pieces.map((p) => p.index)));
  const requirements = job.requirements.flatMap((r, i) => {
    const sentence = byFirst.get(i);
    if (sentence) return countedAs(sentence, seen);
    return inSentence.has(i) ? [] : [seen(r)];
  });
  const { judged, couldNotJudge } = splitJudgeable({ ...job, requirements });
  return { engineJob: { ...alone.engineJob, requirements: judged.requirements }, engineProfile: alone.engineProfile, couldNotJudge };
}

// `built` (EC-2, docs/PLAN-EVERY-CV.md 4.4): the profile in use, when there is one. With it, "judged" and "not judged" are what `engineView` says,
// so a requirement met by the SAME-NAME match (a kept unlisted skill of the person with the very same id) counts as judged here exactly as it
// does in the report, and an ad sentence counts once (`roadmapView`). Without it, or with a profile that keeps no unlisted skill and no sentence of
// two or more pieces, the result is what it always was (`splitJudgeable`).
export function roadmapBasis(job: Job, built: BuiltProfile | null = null): RoadmapBasis {
  let judged: Job;
  let couldNotJudge;
  if (built === null) {
    ({ judged, couldNotJudge } = splitJudgeable(job));
  } else {
    const view = roadmapView(job, built);
    // `judged` keeps the ad's own constraints (no blanking): only the requirements come from the view.
    judged = { ...job, requirements: view.engineJob.requirements };
    couldNotJudge = view.couldNotJudge;
  }
  const unjudgedMusts = couldNotJudge.filter((r) => r.importance === "must").length;
  const reason = noLevelReason({
    requirements: job.requirements.length,
    judgedMusts: judged.requirements.filter((r) => r.importance === "must").length,
    unjudgedMusts,
    // "no-skills" depends on the profile and adding skills fixes neither of the two ad reasons: pass 1 so it never fires.
    skillCount: 1,
  });
  return { judged, unjudgedMusts, excluded: reason === "no-skills" ? null : reason };
}

// Amendment 6 (2): in the box, a requirement with one listed and one unlisted alternative ("Power BI or Looker") keeps only its
// listed skill ids, so no raw `new:` id reaches a gap row or the ranking. A requirement whose ids are ALL unlisted is left
// unchanged (never an empty list; `splitJudgeable` has already set those aside). The input is not changed.
export function listedAlternatives(job: Job): Job {
  return {
    ...job,
    requirements: job.requirements.map((r) => {
      const listed = r.skillIds.filter((id) => !isUnlistedId(id));
      return listed.length === 0 || listed.length === r.skillIds.length ? r : { ...r, skillIds: listed };
    }),
  };
}
