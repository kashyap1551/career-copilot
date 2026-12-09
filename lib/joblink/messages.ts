// CR-56 B: every sentence a person reads about a job link. DRAFT wording: each one is on docs/v2/DRAFT-SENTENCES.md and in the round report until the owner approves it. The first two are the round's own words.
// No node: import, because the pages use this file too.
import type { LeftOut } from "./trimAd";

export const LINK_BLOCKED = "This site doesn't let us read its job pages. Copy the ad's text and paste it here instead.";
export const LINK_NOT_AN_AD = "This page doesn't look like a job ad. Paste the ad's text instead.";

// One sentence for each other way a read can stop, each saying why and asking for the text.
export const LINK_BAD = "That link can't be opened here. Paste the ad's text instead.";
export const LINK_UNREACHABLE = "We couldn't open that page. Paste the ad's text instead.";
export const LINK_MISSING = "The site says that page isn't there. Paste the ad's text instead.";
export const LINK_SLOW = "That page took too long to answer. Paste the ad's text instead.";
export const LINK_TOO_BIG = "That page is too big to read here. Paste the ad's text instead.";
export const LINK_NOT_PAGE = "That link isn't a web page we can read. Paste the ad's text instead.";
export const LINK_DAILY = "Reading links is used up for today. Paste the ad's text instead.";

// The page: the button, the note that shows the text it read, and the one sentence for the privacy page.
export const LINK_READ_BUTTON = "Read this link";
export const LINK_READING = "Reading the link…";
export const LINK_AD_LABEL = "The job ad (paste the text, or its link)";
export const LINK_AD_PLACEHOLDER = "Paste the job ad's text, or its link, here…";
export const LINK_TEXT_READ = "This is the text we read from the link. Check it and change what you like. Nothing has gone to the AI yet.";
export const LINK_READ_PRIVACY = "If you paste a link, our server opens that page to read the ad. It does not store the link or the page. The job site sees our server's request, not your address.";
export const LINK_NEEDS_READING = "That is a link. Press “Read this link” first, to see the text we read from it.";

// CR-68: an ad over the limit came back shorter. APPROVED by the owner 2026-12-09 (docs/v2/DRAFT-SENTENCES.md, L24).
const LEFT_OUT_NAMES: Record<LeftOut, string> = { company: "about the company", benefits: "benefits", legal: "equal-opportunity and legal text", scam: "scam warnings" };
export const LINK_LEFT_OUT = (kinds: readonly LeftOut[]) => `To fit the limit, we left out: ${kinds.map((k) => LEFT_OUT_NAMES[k]).join(", ")}. The requirements and tasks are kept.`;

export type LinkFailure =
  | "bad-link" | "blocked-site" | "robots" | "not-public" | "too-many-redirects" | "timeout" | "too-big" | "not-html" | "network" | "status" | "status-missing" | "not-an-ad" | "cap";

export function linkMessage(code: LinkFailure): string {
  switch (code) {
    case "blocked-site":
    case "robots":
      return LINK_BLOCKED;
    case "not-an-ad":
      return LINK_NOT_AN_AD;
    case "bad-link":
    case "not-public":
      return LINK_BAD;
    case "status-missing":
      return LINK_MISSING;
    case "timeout":
      return LINK_SLOW;
    case "too-big":
      return LINK_TOO_BIG;
    case "not-html":
      return LINK_NOT_PAGE;
    case "cap":
      return LINK_DAILY;
    case "too-many-redirects":
    case "network":
    case "status":
      return LINK_UNREACHABLE;
  }
}
