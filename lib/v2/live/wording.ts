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
// CR-68: what the live check of 2026-12-08 found. APPROVED by the owner 2026-12-09 (L21 to L23, CR-72).
export const LIVE_AD_WARNING = "This doesn't look like a job ad. Check the text in the box before you run the check.";
export const LIVE_NO_MUSTS = "No must-have requirements were found in this text, so there is nothing to count. Check that it is the job ad, with its requirements.";
export const LIVE_AD_OVER = (over: number) => `It is ${over.toLocaleString("en-US")} ${over === 1 ? "character" : "characters"} over.`;
// the reasons the code gives when the AI's own reason cannot be used
export const UNCONFIRMED_REASON = "The AI named a CV line that does not show this, so it is not counted.";
export const NO_ANSWER_REASON = "The AI gave no answer for this.";

// the page
export const LIVE_TITLE = "Career Co-pilot";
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
// CR-108 (F2): the CV step's old inline sentence "Add your CV text first.", now shown in the quiet style while the box is empty, so that the button that waits says why. Same words as before.
export const LIVE_CV_EMPTY = "Add your CV text first.";

export const LIVE_VERDICT_TITLE = "Where you stand";
export const LIVE_VERDICT_LINE = (v: { mustMet: number; mustPartly: number; mustJudged: number; mustTotal: number }) =>
  `Of ${v.mustTotal} must-have ${v.mustTotal === 1 ? "requirement" : "requirements"}: ${v.mustMet} met, ${v.mustPartly} partly, ${v.mustJudged - v.mustMet - v.mustPartly} missing; ${v.mustTotal - v.mustJudged} could not be judged.`;
// CR-81: the one fact of the old sentence "Of 4 must-have requirements: 3 met, ...; 1 could not be judged." that no card shows. APPROVED by the owner 2026-12-09, from the approval sheet (CR-84) (L45).
export const LIVE_UNJUDGED = (n: number) => `${n} must-${n === 1 ? "have" : "haves"} could not be judged.`;
// CR-106: the sentence under the counts names only the kind that is really missing. APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 (docs/v2/DRAFT-SENTENCES.md, L47 to L49). It replaces the CR-54 sentence "A must-have language or
// logistics requirement is missing.", which said both kinds when only one was.
export const LIVE_BLOCKER_LANGUAGE = "A must-have language requirement is missing.";
export const LIVE_BLOCKER_LOGISTICS = "A must-have logistics requirement is missing.";
export const LIVE_BLOCKER_BOTH = "A must-have language requirement and a must-have logistics requirement are missing.";
// CR-120: the line under the label when a missing must-have language or logistics requirement sets the label. L55, reworded and APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 (CR-121; docs/v2/DRAFT-SENTENCES.md). `would` is the level the count alone would read.
// The forms for "both kinds" and for "the count alone would be Long shot" are made from the approved one in the same way.
export const LIVE_BLOCKER_WHY = (would: string | null, kinds: { language: boolean; logistics: boolean }): string => {
  const what = kinds.language && kinds.logistics ? "a must-have language and a must-have logistics requirement are missing" : kinds.language ? "a must-have language is missing" : "a must-have logistics requirement is missing";
  return would === null ? `${what.charAt(0).toUpperCase()}${what.slice(1)}, so it is Long shot.` : `By the count this would be ${would}, but ${what}, so it is Long shot.`;
};
export const LIVE_SHOW_FULL_LINE = "Show the full line"; // CR-107: under a CV line cut at about 120 characters; APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 (docs/v2/DRAFT-SENTENCES.md, L50)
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

// CR-65: the new look (the hero of "/", the number cards, the sidebar). EVERY sentence in this block is DRAFT until the owner approves it (docs/v2/DRAFT-SENTENCES.md). No number is written here: the figures
// are handed in from the code's own counts (lib/v2/live/cards.ts).
export const LIVE_HERO_TITLE = "See how well you fit a job before you apply";
// CR-123: under the two buttons of the front page: which of them needs the access code. APPROVED by the reviewer (an AI), at the owner's request, 17 Dec 2026 (docs/v2/DRAFT-SENTENCES.md, L60).
export const LIVE_HERO_CODES = "The demo needs no code. Checking your own CV needs an access code. Ask for one at contact@chinmaykashyap.com."; // CR-127 (L63), under the hero's two buttons
export const LIVE_HERO_LINE = "Add your CV and paste a job ad. You see where you stand, requirement by requirement, with lines from your own CV as proof.";
export const LIVE_HEADLINE = (met: number, total: number) => `You meet ${met} of ${total} must-have ${total === 1 ? "requirement" : "requirements"}`;
export const LIVE_CHECKED_LINE = "Checked against your CV, line by line.";
export const LIVE_FIT_LABEL = "Must-haves met";
export const LIVE_CARD_WORD = { met: "met", partly: "partly", missing: "missing" } as const;
export const LIVE_CARD_NOTE = { met: "Must-haves you meet", partly: "Must-haves you meet in part", missing: "Must-haves you do not meet" } as const;
export const LIVE_NAV_NAME = "Main";
export const LIVE_NAV_NEW = "New check";
export const LIVE_NAV_FIT = "Your fit";
export const LIVE_PROOF_TITLE = "Proof, not a score";
export const LIVE_PROOF_LINE = "The CV lines shown with a match are your own, word for word.";
export const LIVE_MENU = "Menu";
export const LIVE_MENU_CLOSE = "Close menu";

// CR-66: a condition of the job that asks nothing of the person (remote work with no place named), listed apart and not counted. APPROVED by the owner 2026-12-08 (CR-67 A2).
export const LIVE_CONDITIONS_TITLE = "Conditions of the job";
export const LIVE_CONDITIONS_NOTE = "These ask nothing of you, so they are not counted.";

// CR-67: the sections below the tool on "/". The file sentence is the approved one that stood in the page itself (docs/v2/GO-LIVE-WORDING.md), now also in "Your CV stays yours". The three sentences after
// it were APPROVED by the owner on 2026-12-09 (docs/v2/DRAFT-SENTENCES.md, L17 to L19; CR-72), and so were the two made-up lines of the example (fixtures/example-row.ts, L20).
export const LIVE_FILE_NOTE = `The file is read on your device. Your CV is not sent until you press “${LIVE_CHECK}”.`;
export const LIVE_EXAMPLE_MARK = "Example: the job line and the CV line are made up.";
export const LIVE_STAYS_TITLE = "Your CV stays yours";
export const LIVE_LAST_TITLE = "Check your fit before you apply";

// CR-74: what a failed check says when it was not a wrong answer of the AI. APPROVED by the owner 2026-12-09, from the approval sheet (CR-84), L40 and L41.
export const LIVE_UNREACHED = "The AI service could not be reached. Please try again.";
export const LIVE_INTERNAL = "Something went wrong on our side. Please try again.";

// CR-75: when the AI matched a requirement to a CV line that has a small misspelling, the row says so, and the result counts them. APPROVED by the owner 2026-12-09, from the approval sheet (CR-84), L42 and L43.
export const LIVE_TYPO_NOTE = (cvWords: string) => `Your CV spells this “${cvWords}”. Check the spelling before you send it.`;
export const LIVE_TYPOS = (n: number) => `${n} possible ${n === 1 ? "typo" : "typos"} in your CV.`;

// CR-108 (F1): APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 (L51). Said after the link to the CV file check under a result, which opens in a new tab so that the result stays on this one.
export const LIVE_ATS_NEW_TAB = "(opens in a new tab)";

// CR-108 (F5): APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 (L52). Said above the agreement box under a result, so that a person knows it covers the buttons below (advice, interview prep), not only the check that was made.
export const LIVE_AFTER_TICK_LEADIN = "Each button below sends your CV lines to the AI. This tick covers them.";
