// CR-87: the market view's switch and limits. Pure. Read when called, never at load.
//   MARKET_ENABLED    "true" turns the market view on, and only when V2_ENABLED is on too. Unset: the pages and the two requests do not exist, and nothing the live site does changes.
//   MARKET_DAILY_CAP  the most market requests a server instance answers a day; default 60 (a brake, as V2_DAILY_CHECK_CAP is).
// BEFORE the owner turns it on: the privacy page does not mention it yet. The new words are drafted in docs/market/WORDS-TO-APPROVE.md.

import { liveEnabled, type Env } from "../live/config";

export const marketEnabled = (env: Env = process.env): boolean => liveEnabled(env) && env.MARKET_ENABLED?.trim().toLowerCase() === "true";

export const MARKET_DAILY_CAP_DEFAULT = 60;
export function marketDailyCap(env: Env = process.env): number {
  const raw = env.MARKET_DAILY_CAP?.trim();
  return raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : MARKET_DAILY_CAP_DEFAULT;
}

export const MARKET_MAX_ADS = 30; // the most ads kept in the browser
export const MAX_REQUIREMENTS = 60; // the most requirements one request names
export const MAX_REQUIREMENT_CHARS = 12_000; // their words, together: an ad is at most 8,000 characters
