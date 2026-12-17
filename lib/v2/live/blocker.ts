import { blockerKinds, THRESHOLD, verdict, type Judged, type Level, type Verdict } from "../verdict";
import { LIVE_BLOCKER_BOTH, LIVE_BLOCKER_LANGUAGE, LIVE_BLOCKER_LOGISTICS, LIVE_BLOCKER_WHY } from "./wording";

// CR-106: the sentence under the counts when a must-have language or logistics requirement is missing: it names only the kind that really is. Null when neither is. Pure code.
export const liveBlocker = (kinds: { language: boolean; logistics: boolean }): string | null =>
  kinds.language && kinds.logistics ? LIVE_BLOCKER_BOTH : kinds.language ? LIVE_BLOCKER_LANGUAGE : kinds.logistics ? LIVE_BLOCKER_LOGISTICS : null;

// the sentence for a list of judged requirements, counted by the verdict's own test
export const blockerSentence = (items: Judged[]): string | null => liveBlocker(blockerKinds(items));

// CR-120: the level the count alone would read, from the half-points and the judged must-haves, in whole numbers (the verdict's own test, with no blocker): 85% Strong, 65% Good, 40% Stretch.
export function levelByCount(points: number, mustJudged: number): Level {
  const full = 2 * mustJudged;
  const atLeast = (percent: number) => points * 100 >= percent * full;
  return atLeast(THRESHOLD.strong) ? "Strong" : atLeast(THRESHOLD.good) ? "Good" : atLeast(THRESHOLD.stretch) ? "Stretch" : "Long shot";
}

// CR-120: why the label is Long shot when a missing must-have language or logistics requirement sets it: one plain line, from the verdict and the rows only (no word of an ad or a CV). Null when no blocker
// sets the label. The level by the count is named only when it would be higher than Long shot. Pure code; it decides nothing: lib/v2/verdict.ts does.
export function blockerWhy(v: Verdict, items: Judged[]): string | null {
  if (!v.blocker || v.level !== "Long shot") return null;
  const would = levelByCount(v.points, v.mustJudged);
  return LIVE_BLOCKER_WHY(would === "Long shot" ? null : would, blockerKinds(items));
}

// the same, for a checked ad: a job condition is never counted (as in the result page's own sentence)
export const blockerWhyOf = (report: { rows: { group: Judged["group"]; type: Judged["type"]; status: Judged["status"]; rule?: string | null }[] }): string | null => {
  const items = report.rows.filter((r) => r.rule !== "condition").map((r) => ({ group: r.group, type: r.type, status: r.status }));
  return blockerWhy(verdict(items), items);
};
