// CR-54 part C: the words of the v2 check in the app. Shown only when V2_ENABLED is on. The owner approved the sentences a visitor can see on 2026-12-08 (docs/v2/GO-LIVE-WORDING.md; recorded in CR-63);
// where a comment below still says DRAFT, that file is the later record. A new or changed sentence is DRAFT until he approves it.
// The privacy sentences (LIVE_INFO, LIVE_TICK) say where the text goes when v2 is on; they are not on the /privacy page yet (that page is static and is changed in the round that switches v2 on).

import { MAX_CV_PAGES } from "../../cv/limits";
import { LINK_AD_LABEL } from "../../joblink/messages";
import { V2_MAX_AD_CHARS, V2_MAX_CV_CHARS } from "./config";

// what the server answers
export const DAILY_CAP_REACHED = "The daily limit of checks for this site is reached. Try again tomorrow.";
export const NOT_AVAILABLE = "Not available.";
// CR-63 B: for a visitor, so it names no setting (approved by the owner 2026-12-08; version 1 says the same of its own missing access code).
export const MISSING_SETTINGS = "This site is not set up to read yet. Please try again later.";
// CR-60 part C: the check stopped before it could pass its token cap. APPROVED by the owner 2026-12-08 (CR-62).
export const TOKEN_CAP_REACHED = "This check stopped before it finished, to keep its cost down. Trying again may work."; // CR-61b: since the size limits, the stop only follows a repair
// CR-61b: a CV or an ad that is too long, said by the page and by the server. The two sentences are the approved ones of version 1's page and server, with version 2's limits.
export const LIVE_CV_TOO_LONG = (chars: number) => `Too long: ${chars.toLocaleString("en-US")} of ${V2_MAX_CV_CHARS.toLocaleString("en-US")} characters.`;
export const LIVE_AD_TOO_LONG = `This ad is too long. The limit is ${V2_MAX_AD_CHARS.toLocaleString("en-US")} characters.`;
// CR-62 C: a CV file that is not counted (more than 20 pages, or far beyond the limit). Version 1's sentence for a file with version 2's number. DRAFT until the owner approves it.
export const LIVE_CV_FILE_TOO_LONG = `This CV is too long. The limit is ${MAX_CV_PAGES} pages or ${V2_MAX_CV_CHARS.toLocaleString("en-US")} characters.`;
// the reasons the code gives when the AI's own reason cannot be used
export const UNCONFIRMED_REASON = "The AI named a CV line that does not show this, so it is not counted.";
export const NO_ANSWER_REASON = "The AI gave no answer for this.";

// the page
export const LIVE_TITLE = "Career Co-pilot";
export const LIVE_LEDE = "Add your CV, paste a job ad, and see where you stand, requirement by requirement.";
// CR-56: the ad box takes the text or a job link; the words are the shared ones of lib/joblink/messages.ts (DRAFT).
export const LIVE_AD_LABEL = LINK_AD_LABEL;
export const LIVE_CHECK = "Check my fit";
export const LIVE_CHECKING = "Checking…";
export const LIVE_NEXT_AD = "Next: the job ad";
export const LIVE_INFO =
  "When you press “Check my fit”, your CV lines and the job ad are sent to OpenRouter and on to the company that runs the AI model. Each request asks for no data collection and for Zero Data Retention. Nothing is stored on this site's server.";
export const LIVE_TICK = "I understand that my CV lines and the job ad are sent to OpenRouter and to the company that runs the AI model, which reads them and answers.";
export const LIVE_TICK_NEEDED = "Tick the box first, so we know you agree to the text being sent.";
export const LIVE_AD_PROBLEM = "Paste the job ad first.";

export const LIVE_VERDICT_TITLE = "Where you stand";
export const LIVE_VERDICT_LINE = (v: { mustMet: number; mustPartly: number; mustJudged: number; mustTotal: number }) =>
  `Of ${v.mustTotal} must-have ${v.mustTotal === 1 ? "requirement" : "requirements"}: ${v.mustMet} met, ${v.mustPartly} partly, ${v.mustJudged - v.mustMet - v.mustPartly} missing; ${v.mustTotal - v.mustJudged} could not be judged.`;
export const LIVE_BLOCKER = "A must-have language or logistics requirement is missing.";
export const LIVE_REQUIREMENTS_TITLE = "Requirement by requirement";
export const LIVE_GROUPS = { must: "Must-have", nice: "Nice to have", task: "Task" } as const;
export const LIVE_STATUS = { met: "Met", partly: "Partly", missing: "Missing", cant_tell: "Can't tell", unconfirmed: "Couldn't confirm" } as const;
// CR-55 C: the small label on a reason. DRAFT until the owner approves it. CR-56 A: the code label is "Checked by code" (was "Rule"), the reviewer's answer.
export const LIVE_BY_AI = "Written by AI";
export const LIVE_BY_RULE = "Checked by code";
export const LIVE_CITED = "Your CV lines";
export const LIVE_QUALITIES_TITLE = "What a CV can't show";
export const LIVE_QUALITIES_NOTE = "Your CV can't show these. Show them in your letter or interview.";
export const LIVE_HINTS = "Lines that may hint at it";
export const LIVE_DROPPED = (n: number) => `${n} ${n === 1 ? "requirement" : "requirements"} the AI listed could not be found in the ad and ${n === 1 ? "was" : "were"} left out.`;
export const LIVE_AGAIN = "Check another ad";
