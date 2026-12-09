import type { Level, Verdict } from "../verdict";

// CR-65: the figures of the number cards, from the verdict code already counts (lib/v2/verdict.ts): the must-haves, qualities left out. "Missing" is what was judged and is neither met nor partly, as the
// verdict sentence says it (lib/v2/live/wording.ts, LIVE_VERDICT_LINE); what could not be judged is in no card.
export type CardCounts = { met: number; partly: number; missing: number; total: number };

// CR-73: the colour beside a verdict's word in the demo's list; the word is always written, the colour says nothing alone
const TONES: Record<Level, "met" | "partly" | "missing" | "none"> = { Strong: "met", Good: "met", Stretch: "partly", "Long shot": "missing", "Not enough to judge": "none" };
export const levelTone = (level: Level) => TONES[level];

export const cardCounts = (v: Verdict): CardCounts => ({ met: v.mustMet, partly: v.mustPartly, missing: v.mustJudged - v.mustMet - v.mustPartly, total: v.mustTotal });
