import { MAX_AD_CHARS } from "../schemas/job";

// CR-56 B5: is the text we read from a page a job ad? Plain code, no AI: long enough, not longer than the ad box takes, and some sign of requirements: a heading or phrase that introduces them (English or
// German), or three or more list lines. It is a door, not a judge: it keeps a cookie notice or a news page from being sent on as an ad, and it lets the visitor see the text either way.

export const MIN_AD_CHARS = 300;

const CUES = [
  /\brequirements?\b/i, /\bqualifications?\b/i, /\byou bring\b/i, /\bwhat you(?:'ll| will)? bring\b/i, /\byour profile\b/i, /\bwho you are\b/i, /\bwe expect\b/i, /\bmust[- ]haves?\b/i, /\bskills?\b/i, /\bexperience\b/i,
  /\banforderungen\b/i, /\bqualifikation(?:en)?\b/i, /\bdein profil\b/i, /\bihr profil\b/i, /\bdas bringst du mit\b/i, /\bwas (?:du|sie) mitbringst?\b/i, /\bwas sie mitbringen\b/i, /\bvoraussetzungen\b/i, /\bkenntnisse\b/i, /\berfahrung\b/i,
];

export function looksLikeAd(text: string): boolean {
  const t = text.trim();
  if (t.length < MIN_AD_CHARS || t.length > MAX_AD_CHARS) return false;
  if (CUES.some((c) => c.test(t))) return true;
  return t.split("\n").filter((l) => /^[-*•]\s+\S/.test(l.trim())).length >= 3;
}
