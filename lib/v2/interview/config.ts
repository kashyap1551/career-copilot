// CR-90: interview prep's switch and limit. Pure. Read when called, never at load.
//   INTERVIEW_ENABLED    "true" turns interview prep on, and only when the Market view is on too (V2_ENABLED and MARKET_ENABLED): it is made from an ad saved there. Unset: the demo page and the request
//                        do not exist, and no button is drawn.
//   INTERVIEW_DAILY_CAP  the most interview requests a server instance answers a day; default 40 (a brake, as MARKET_DAILY_CAP is).
//   INTERVIEW_MAX_USD    CR-92: the most one call to the AI may cost, counted before it is sent (cost.ts); default 0.10. A request makes a second call only when the first answer had the wrong shape.
// BEFORE the owner turns it on: the privacy page does not mention it yet. The new words are drafted in docs/interview/WORDS-TO-APPROVE.md.

import type { Env } from "../live/config";
import { marketEnabled } from "../market/config";

export const interviewEnabled = (env: Env = process.env): boolean => marketEnabled(env) && env.INTERVIEW_ENABLED?.trim().toLowerCase() === "true";

export const INTERVIEW_DAILY_CAP_DEFAULT = 40;
export function interviewDailyCap(env: Env = process.env): number {
  const raw = env.INTERVIEW_DAILY_CAP?.trim();
  return raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : INTERVIEW_DAILY_CAP_DEFAULT;
}

export const INTERVIEW_MAX_USD_DEFAULT = 0.1;
export function interviewMaxUsd(env: Env = process.env): number {
  const raw = env.INTERVIEW_MAX_USD?.trim();
  return raw !== undefined && /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : INTERVIEW_MAX_USD_DEFAULT;
}
