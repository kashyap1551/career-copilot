// CR-44 part E (docs/V2-PRD.md section 4.4): the verdict. Plain code from the statuses; no AI. The values are the starting values of the PRD, to be
// calibrated in the eval. Integer half-points are used so that 85% is exactly 85% (no rounding in a comparison).

export type Status = "met" | "partly" | "missing" | "cant_tell" | "unconfirmed";
export type Group = "must" | "nice" | "task";
export type ReqType = "tool" | "experience" | "education" | "quality" | "language" | "logistics";
export type Judged = { group: Group; type: ReqType; status: Status };
export const LEVELS = ["Not enough to judge", "Long shot", "Stretch", "Good", "Strong"] as const;
export type Level = (typeof LEVELS)[number];

export const MIN_JUDGED = 3;
export const THRESHOLD = { stretch: 40, good: 65, strong: 85 } as const; // percent of the judged must-haves

export type Verdict = {
  level: Level;
  judged: number; // met, partly or missing, in all groups, qualities left out
  mustTotal: number; // the must-haves that are not qualities
  mustJudged: number;
  mustMet: number;
  mustPartly: number;
  points: number; // the musts' score in half points: 2 for met, 1 for partly
  blocker: boolean;
  qualities: number; // requirements of type quality, in any group: never counted (CR-45)
};

const isJudged = (s: Status) => s === "met" || s === "partly" || s === "missing";

export function verdict(allItems: Judged[]): Verdict {
  // CR-45 part 1: a requirement of type "quality" is never counted: not judged, not in the score, not in the coverage. The report lists them apart.
  const items = allItems.filter((i) => i.type !== "quality");
  const qualities = allItems.length - items.length;
  const musts = items.filter((i) => i.group === "must");
  const mustJudgedItems = musts.filter((i) => isJudged(i.status));
  const mustMet = mustJudgedItems.filter((i) => i.status === "met").length;
  const mustPartly = mustJudgedItems.filter((i) => i.status === "partly").length;
  const points = 2 * mustMet + mustPartly;
  const judged = items.filter((i) => isJudged(i.status)).length;
  const blocker = musts.some((i) => (i.type === "language" || i.type === "logistics") && i.status === "missing");
  const base = { judged, mustTotal: musts.length, mustJudged: mustJudgedItems.length, mustMet, mustPartly, points, blocker, qualities };

  // Not enough: fewer than 3 judged, no must judged, or fewer than half of the musts judged (the coverage rule)
  if (judged < MIN_JUDGED || mustJudgedItems.length === 0 || 2 * mustJudgedItems.length < musts.length) return { ...base, level: "Not enough to judge" };
  if (blocker) return { ...base, level: "Long shot" };
  const full = 2 * mustJudgedItems.length; // half points when every judged must is met
  const atLeast = (percent: number) => points * 100 >= percent * full;
  const level: Level = atLeast(THRESHOLD.strong) ? "Strong" : atLeast(THRESHOLD.good) ? "Good" : atLeast(THRESHOLD.stretch) ? "Stretch" : "Long shot";
  return { ...base, level };
}

// CR-106: which of the two kinds of must-have the blocker is made of, by the same test as `blocker` above, so that the page can name only what is really missing
export function blockerKinds(allItems: Judged[]): { language: boolean; logistics: boolean } {
  const missing = (type: ReqType) => allItems.some((i) => i.group === "must" && i.type === type && i.status === "missing");
  return { language: missing("language"), logistics: missing("logistics") };
}

export const levelDistance = (a: Level, b: Level): number => Math.abs(LEVELS.indexOf(a) - LEVELS.indexOf(b));
