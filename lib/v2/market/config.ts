// CR-87: the market view's switch and limits. Pure. Read when called, never at load.
//   MARKET_ENABLED    "true" turns the market view on, and only when V2_ENABLED is on too. Unset: the pages and the two requests do not exist, and nothing the live site does changes.
//   MARKET_DAILY_CAP  the most market requests a server instance answers a day; default 60 (a brake, as V2_DAILY_CHECK_CAP is).
// The privacy page says what it sends and keeps once the switch is on (CR-94, lib/privacy/messagesMarket.ts).

import { liveEnabled, type Env } from "../live/config";

export const marketEnabled = (env: Env = process.env): boolean => liveEnabled(env) && env.MARKET_ENABLED?.trim().toLowerCase() === "true";

// CR-101: the advice for the gaps of one checked ad has its own switch and does not need the Market view.
//   GAPS_ENABLED      "true" turns the advice under a result on, and only when V2_ENABLED is on too. The Market view's own advice button keeps working when the Market view is on (gapsOpen).
//                     The advice requests share the Market view's daily cap (MARKET_DAILY_CAP).
export const gapsEnabled = (env: Env = process.env): boolean => liveEnabled(env) && env.GAPS_ENABLED?.trim().toLowerCase() === "true";
export const gapsOpen = (env: Env = process.env): boolean => gapsEnabled(env) || marketEnabled(env);

// CR-132 (finding F13): the menu's "Applications" is version 1's board of saved ads. With version 2 on nothing saves an ad, so the menu leaves it out. Asked here, beside the menu's other switch.
export const menuHasBoard = (env: Env = process.env): boolean => !liveEnabled(env);

export const MARKET_DAILY_CAP_DEFAULT = 60;
export function marketDailyCap(env: Env = process.env): number {
  const raw = env.MARKET_DAILY_CAP?.trim();
  return raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : MARKET_DAILY_CAP_DEFAULT;
}

export const MARKET_MAX_ADS = 30; // the most ads kept in the browser
export const MAX_REQUIREMENTS = 60; // the most requirements one ad names to the grouping
export const MAX_REQUIREMENT_CHARS = 12_000; // their words, together, for ONE ad: an ad is at most 8,000 characters
export const MAX_GROUP_REQUIREMENTS = 600; // CR-100: the most requirements one grouping request names, over all the saved ads
export const MAX_GROUP_CHARS = 100_000; // their words, together, over all the saved ads (30 ads of 8 requirements are about 31,000)
