import { quotesMatch } from "../engine/quoteMatch";
import type { CheckedRequirement, CheckedResult } from "./check";
import type { AdKey, PairKey } from "./keys";
import { stripForQuote } from "./quoteInText";
import { LEVELS, levelDistance, verdict, type Judged, type Level, type Status } from "./verdict";

// CR-44 part E: scoring the AI's answers against the hand-written keys. Pure code; the bars are those of docs/V2-PRD.md section 5, fixed in
// docs/v2/DAY0-PLAN.md before any call.

const words = (s: string) => new Set(stripForQuote(s).split(" ").filter(Boolean));

// How well does the AI's quote fit the key's? A quote that contains the other (with a real word), or the share of common words.
export function similarity(a: string, b: string): number {
  const sa = words(a);
  const sb = words(b);
  const common = [...sa].filter((w) => sb.has(w)).length;
  const union = new Set([...sa, ...sb]).size;
  const jaccard = union === 0 ? 0 : common / union;
  return (quotesMatch(stripForQuote(a), stripForQuote(b)) ? 1 : 0) + jaccard;
}
const MIN_SIMILARITY = 0.5;

// For each key requirement: the index of the AI's requirement (whose quote is in the ad) that fits it best, or -1.
export function mapKeyToRead(key: AdKey, checked: CheckedRequirement[]): number[] {
  return key.requirements.map((k) => {
    let best = -1;
    let bestScore = MIN_SIMILARITY - 1e-9;
    checked.forEach((c, i) => {
      if (!c.inAd) return;
      const s = similarity(k.quote, c.quote);
      if (s > bestScore) {
        best = i;
        bestScore = s;
      }
    });
    return best;
  });
}

export type AdScore = {
  adId: string;
  lang: string;
  kind: string;
  keyTotal: number;
  found: number;
  mustNiceFound: number; // key musts and nices that were found
  groupRight: number; // of those, the AI's group (must or nice) is the key's
  tasksTotal: number;
  tasksFound: number; // key tasks found, in the group "task"
  aiTotal: number;
  invented: number; // the AI's quote is not in the ad
};

export function scoreAd(key: AdKey, checked: CheckedRequirement[]): AdScore {
  const map = mapKeyToRead(key, checked);
  const pairs = key.requirements.map((k, i) => ({ k, c: map[i] >= 0 ? checked[map[i]] : null }));
  const mustNice = pairs.filter((p) => p.c && p.k.group !== "task");
  const tasks = key.requirements.filter((k) => k.group === "task");
  return {
    adId: key.id,
    lang: key.lang,
    kind: key.kind,
    keyTotal: key.requirements.length,
    found: pairs.filter((p) => p.c).length,
    mustNiceFound: mustNice.length,
    groupRight: mustNice.filter((p) => p.c!.group === p.k.group).length,
    tasksTotal: tasks.length,
    tasksFound: pairs.filter((p) => p.k.group === "task" && p.c && p.c.group === "task").length,
    aiTotal: checked.length,
    invented: checked.filter((c) => !c.inAd).length,
  };
}

export type PairScore = {
  pairId: string;
  adId: string;
  cv: string;
  lang: string;
  kind: string;
  compared: number; // key requirements the AI also found
  statusAgree: number;
  evidenceAgree: number;
  askedEvidence: number; // the AI said met or partly (before the check), for a requirement whose quote is in the ad
  refused: number; // of those, the check refused
  validAfter: boolean; // after the check, every met or partly cites a valid line
  keyLevel: Level;
  aiLevel: Level;
  distance: number;
  aiJudged: number;
};

const hasEvidence = (s: Status) => s === "met" || s === "partly";

export function scorePair(pair: PairKey, key: AdKey, checked: CheckedRequirement[], results: CheckedResult[]): PairScore {
  const map = mapKeyToRead(key, checked);
  const resultOf = (id: string) => results.find((r) => r.requirement === id);
  let compared = 0;
  let statusAgree = 0;
  let evidenceAgree = 0;
  key.requirements.forEach((k, i) => {
    if (map[i] < 0) return;
    const ai = resultOf(checked[map[i]].id);
    const keyStatus = pair.rows.find((r) => r.requirement === k.id)!.status;
    const aiStatus: Status = ai ? ai.status : "cant_tell";
    compared++;
    if (aiStatus === keyStatus) statusAgree++;
    if (hasEvidence(aiStatus) === hasEvidence(keyStatus)) evidenceAgree++;
  });
  const real = checked.filter((c) => c.inAd);
  const asked = real.map((c) => resultOf(c.id)).filter((r) => r && (r.asked === "met" || r.asked === "partly"));
  const keyItems: Judged[] = key.requirements.map((k) => ({ group: k.group, type: k.type, status: pair.rows.find((r) => r.requirement === k.id)!.status }));
  const aiItems: Judged[] = real.map((c) => ({ group: c.group, type: c.type, status: resultOf(c.id)?.status ?? "cant_tell" }));
  const keyV = verdict(keyItems);
  const aiV = verdict(aiItems);
  return {
    pairId: pair.id,
    adId: key.id,
    cv: pair.cv,
    lang: key.lang,
    kind: key.kind,
    compared,
    statusAgree,
    evidenceAgree,
    askedEvidence: asked.length,
    refused: asked.filter((r) => r!.refused !== null).length,
    validAfter: results.every((r) => !hasEvidence(r.status) || r.refused === null),
    keyLevel: keyV.level,
    aiLevel: aiV.level,
    distance: levelDistance(keyV.level, aiV.level),
    aiJudged: aiV.judged,
  };
}

// ---- the bars (docs/V2-PRD.md section 5) ----------------------------------------------------------------------------------------------------------

export type Bar = { name: string; value: number | null; shown: string; target: string; met: boolean };
const pct = (num: number, den: number) => (den === 0 ? null : (100 * num) / den);
const fmt = (num: number, den: number) => (den === 0 ? "n/a" : `${((100 * num) / den).toFixed(1)}% (${num} of ${den})`);
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((n, x) => n + f(x), 0);

export const BARS = {
  found: 90, // % of the key's requirements found
  invented: 2, // % at most
  groupRight: 90,
  tasksFound: 80,
  status: 75,
  evidence: 90,
  sameLevel: 80,
};
export const BUDGET = { tokensPerPair: 15_000, secondsPerPair: 90 };

// CR-45 part 1: a model's verdict must beat the easy answer, "always the most common key level". A tie takes the lower level of the scale.
export function baseline(pairs: PairScore[]): { level: Level | null; same: number; of: number } {
  let best: { level: Level; same: number } | null = null;
  for (const level of LEVELS) {
    const same = pairs.filter((p) => p.keyLevel === level).length;
    if (same > 0 && (best === null || same > best.same)) best = { level, same };
  }
  return best === null ? { level: null, same: 0, of: 0 } : { ...best, of: pairs.length };
}

// the table of key level (rows) against model level (columns), only for the key levels that occur, in the order of the scale
export function levelTable(pairs: PairScore[]): { key: Level; counts: Record<Level, number> }[] {
  return LEVELS.filter((k) => pairs.some((p) => p.keyLevel === k)).map((key) => ({
    key,
    counts: Object.fromEntries(LEVELS.map((l) => [l, pairs.filter((p) => p.keyLevel === key && p.aiLevel === l).length])) as Record<Level, number>,
  }));
}

export function bars(ads: AdScore[], pairs: PairScore[], cost: { tokens: number; seconds: number }[]): Bar[] {
  const make = (name: string, num: number, den: number, target: number, atMost = false): Bar => {
    const v = pct(num, den);
    return { name, value: v, shown: fmt(num, den), target: `${atMost ? "at most" : "at least"} ${target}%`, met: v !== null && (atMost ? v <= target : v >= target) };
  };
  const out: Bar[] = [
    make("Ad reading: key requirements found", sum(ads, (a) => a.found), sum(ads, (a) => a.keyTotal), BARS.found),
    make("Ad reading: invented (quote not in the ad)", sum(ads, (a) => a.invented), sum(ads, (a) => a.aiTotal), BARS.invented, true),
    make("Ad reading: must or nice right", sum(ads, (a) => a.groupRight), sum(ads, (a) => a.mustNiceFound), BARS.groupRight),
    make("Ad reading: tasks found", sum(ads, (a) => a.tasksFound), sum(ads, (a) => a.tasksTotal), BARS.tasksFound),
    make("Matching: status agrees with the key", sum(pairs, (p) => p.statusAgree), sum(pairs, (p) => p.compared), BARS.status),
    make("Matching: has evidence or none agrees", sum(pairs, (p) => p.evidenceAgree), sum(pairs, (p) => p.compared), BARS.evidence),
  ];
  const valid = pairs.filter((p) => p.validAfter).length;
  out.push({ name: "Matching: after the check every met or partly cites a valid line", value: pct(valid, pairs.length), shown: `${valid} of ${pairs.length} pairs`, target: "all pairs", met: pairs.length > 0 && valid === pairs.length });
  const same = pairs.filter((p) => p.distance === 0).length;
  out.push(make("Verdict: same level as the key", same, pairs.length, BARS.sameLevel));
  const base = baseline(pairs);
  const beats = pairs.length > 0 && same > base.same;
  out.push({
    name: "Verdict: beats always answering the most common key level",
    value: pct(same, pairs.length),
    shown: pairs.length === 0 ? "n/a" : `${((100 * same) / pairs.length).toFixed(1)}% against ${((100 * base.same) / base.of).toFixed(1)}% (always ${base.level})`,
    target: "more than the always-answer",
    met: beats,
  });
  const within = pairs.filter((p) => p.distance <= 1).length;
  out.push({ name: "Verdict: within one level in every pair", value: pct(within, pairs.length), shown: `${within} of ${pairs.length} pairs`, target: "all pairs", met: pairs.length > 0 && within === pairs.length });
  const thin = pairs.filter((p) => p.aiLevel !== "Not enough to judge" && p.aiJudged < 3).length;
  out.push({ name: "Verdict: never one with fewer than 3 judged", value: thin, shown: `${thin} pairs`, target: "0 pairs", met: thin === 0 });
  const tokens = Math.max(0, ...cost.map((c) => c.tokens));
  const seconds = Math.max(0, ...cost.map((c) => c.seconds));
  out.push({ name: "Budget: most tokens in a pair", value: tokens, shown: `${tokens}`, target: `at most ${BUDGET.tokensPerPair}`, met: cost.length > 0 && tokens <= BUDGET.tokensPerPair });
  out.push({ name: "Budget: most seconds in a pair", value: seconds, shown: `${seconds}`, target: `at most ${BUDGET.secondsPerPair}`, met: cost.length > 0 && seconds <= BUDGET.secondsPerPair });
  return out;
}
