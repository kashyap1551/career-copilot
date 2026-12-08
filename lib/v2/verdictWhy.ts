import { LEVELS, MIN_JUDGED, THRESHOLD, verdict, type Group, type Level, type ReqType, type Status } from "./verdict";

// CR-49 part B: why a verdict came out as it did, from statuses only. Pure code: no AI, no network, and no word from an ad or a CV (rows are ids, group, type, status).
// It does not decide anything: lib/v2/verdict.ts does, and this file only shows the counts that rule used, the threshold that was crossed, and which rows moved it.

export type WhyRow = { id: string; group: Group; type: ReqType; ai: Status; key: Status | null }; // key: null for a requirement the key does not have

export type Explained = {
  level: Level;
  judged: number;
  mustTotal: number;
  mustJudged: number;
  mustMet: number;
  mustPartly: number;
  mustMissing: number;
  mustCantTell: number;
  niceJudged: number;
  niceMet: number;
  qualities: number;
  points: number;
  full: number; // the most the points could be: 2 for each judged must
  percent: number | null; // points as a percent of full; null when no must is judged
  blocker: boolean;
  rule: string; // the rule that decided, in plain words
  toNext: string | null; // what the next level up needs
};

const isJudged = (s: Status) => s === "met" || s === "partly" || s === "missing";
const pct = (n: number) => n.toFixed(1);

export function explain(items: { group: Group; type: ReqType; status: Status }[]): Explained {
  const v = verdict(items);
  const counted = items.filter((i) => i.type !== "quality");
  const musts = counted.filter((i) => i.group === "must");
  const nices = counted.filter((i) => i.group === "nice");
  const count = (list: typeof musts, s: Status) => list.filter((i) => i.status === s).length;
  const full = 2 * v.mustJudged;
  const percent = full === 0 ? null : (100 * v.points) / full;
  const base = {
    judged: v.judged,
    mustTotal: v.mustTotal,
    mustJudged: v.mustJudged,
    mustMet: v.mustMet,
    mustPartly: v.mustPartly,
    mustMissing: count(musts, "missing"),
    mustCantTell: count(musts, "cant_tell") + count(musts, "unconfirmed"),
    niceJudged: nices.filter((i) => isJudged(i.status)).length,
    niceMet: count(nices, "met"),
    qualities: v.qualities,
    points: v.points,
    full,
    percent,
    blocker: v.blocker,
  };
  let rule: string;
  if (v.judged < MIN_JUDGED) rule = `Not enough to judge: fewer than ${MIN_JUDGED} judged (${v.judged})`;
  else if (v.mustJudged === 0) rule = "Not enough to judge: no must-have judged";
  else if (2 * v.mustJudged < v.mustTotal) rule = `Not enough to judge: fewer than half of the must-haves judged (${v.mustJudged} of ${v.mustTotal})`;
  else {
    const p = percent!;
    const would: Level = p >= THRESHOLD.strong ? "Strong" : p >= THRESHOLD.good ? "Good" : p >= THRESHOLD.stretch ? "Stretch" : "Long shot";
    if (v.blocker) rule = `Long shot: a must-have of type language or logistics is missing (${pct(p)}% of the judged must-haves would be ${would})`;
    else if (v.level === "Strong") rule = `Strong: ${pct(p)}% of the judged must-haves is at least ${THRESHOLD.strong}`;
    else if (v.level === "Good") rule = `Good: ${pct(p)}% of the judged must-haves is at least ${THRESHOLD.good} and under ${THRESHOLD.strong}`;
    else if (v.level === "Stretch") rule = `Stretch: ${pct(p)}% of the judged must-haves is at least ${THRESHOLD.stretch} and under ${THRESHOLD.good}`;
    else rule = `Long shot: ${pct(p)}% of the judged must-haves is under ${THRESHOLD.stretch}`;
  }
  let toNext: string | null = null;
  const next = LEVELS[LEVELS.indexOf(v.level) + 1];
  const need = next === "Strong" ? THRESHOLD.strong : next === "Good" ? THRESHOLD.good : next === "Stretch" ? THRESHOLD.stretch : null;
  if (need !== null && full > 0 && !v.blocker && v.level !== "Not enough to judge") {
    const points = Math.ceil((need * full) / 100);
    toNext = `${next} needs ${need}: ${points} of ${full} half-points, ${points - v.points} more`;
  }
  return { ...base, level: v.level, rule, toNext };
}

export type Flip = { id: string; group: Group; type: ReqType; from: Status; to: Status; before: Level; after: Level; moves: boolean };

const asItems = (rows: WhyRow[], flip?: (r: WhyRow) => boolean) => rows.map((r) => ({ group: r.group, type: r.type, status: flip && flip(r) && r.key !== null ? r.key : r.ai }));
const differs = (r: WhyRow) => r.key !== null && r.key !== r.ai;

// each row whose status differs from the key's, set alone to the key's status: the level it would give
export function flipEffects(rows: WhyRow[]): Flip[] {
  const before = verdict(asItems(rows)).level;
  return rows.filter(differs).map((r) => {
    const after = verdict(asItems(rows, (x) => x === r)).level;
    return { id: r.id, group: r.group, type: r.type, from: r.ai, to: r.key!, before, after, moves: before !== after };
  });
}

// every differing row set to the key's status together
export function flipAll(rows: WhyRow[]): { level: Level; changed: number } {
  return { level: verdict(asItems(rows, differs)).level, changed: rows.filter(differs).length };
}
