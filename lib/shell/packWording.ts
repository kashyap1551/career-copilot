import { PACK_COUNTS, PACK_MAX_LINES, PACK_MAX_REQUIREMENTS } from "../engine/packLimits";
import type { PackDrop, PackReason } from "../engine/packCheck";

// CR-32: the words of the interview pack, in one place. Pure text. Approved by the reviewer: PACK_BUTTON, PACK_SHORT and DEMO_PACK_NONE as written in
// docs/PLAN-INTERVIEW-PACK.md; every other sentence in CR-34 and CR-35 (docs/CR-32-CHANGED-SENTENCES.md). The privacy words of the pack are in
// lib/privacy/messages.ts.

// ---- the buttons and the notice -----------------------------------------------------------------------------------------------------------------
export const PACK_BUTTON = "Make my interview pack";
export const PACK_SHORT = "The interview pack sends ad lines and up to 30 lines of your CV to our server and an AI service (Groq).";
export const PACK_WAITING = "Making the pack...";
export const PACK_HIDE = "Hide the interview pack";
export const PACK_SHOW = "Show my interview pack";

// ---- the pack ---------------------------------------------------------------------------------------------------------------------------------
export const PACK_TITLE = "Interview pack";
export const PACK_LABEL = "Written by AI from your CV lines and checked by code. Read each point beside its CV line before you use it.";
export const PACK_QUESTIONS = "Likely questions, with an outline of an answer";
export const PACK_GAPS = "What is missing, and how to talk about it";
export const PACK_NO_GAPS = "No must-have of this ad is missing.";
export const PACK_GAP_NONE = "No advice passed the checks for this one.";
export const PACK_ASK = "Questions you could ask the employer";
export const PACK_WHY = "Why me";
export const PACK_SECTION_EMPTY = "Nothing passed the checks here.";
// CR-33, approved by the reviewer in CR-34: under a question drawn from a requirement the report shows as missing.
export const PACK_NO_OUTLINE = "No answer outline: the fit report shows this requirement as missing.";
export const packSource = (line: number, quote: string) => `CV line ${line}: "${quote}"`;

const s = (n: number, one: string, many: string) => (n === 1 ? one : many);
export const packFewQuestions = (n: number) => `Only ${n} ${s(n, "question", "questions")} passed the checks (a full pack has at least ${PACK_COUNTS.questionsMin}).`;
export const packFewAsk = (n: number) => `Only ${n} ${s(n, "question", "questions")} for the employer passed the checks (a full pack has ${PACK_COUNTS.ask}).`;
export const packFewWhy = (n: number) => `Only ${n} “why me” ${s(n, "point", "points")} passed the checks (a full pack has at least ${PACK_COUNTS.whyMin}).`;
export const packLeftOutRequirements = (n: number) => `${n} ${s(n, "requirement of the ad was", "requirements of the ad were")} left out: one pack takes at most ${PACK_MAX_REQUIREMENTS}.`;
export const packLeftOutLines = (n: number) => `${n} ${s(n, "line of your CV was", "lines of your CV were")} left out: one pack takes at most ${PACK_MAX_LINES}.`;

// ---- what was dropped, and why ----------------------------------------------------------------------------------------------------------------
export const PACK_REASON_WORDS: Record<PackReason, string> = {
  empty: "an empty text",
  "bad-citation": "the quoted words are not on the cited CV line",
  "wrong-language": "wrong language", // the reviewer's words (CR-33)
  "wrong-address": "wrong form of address", // the reviewer's words (CR-34)
  "new-number": "a number or date that is in neither your CV lines nor the ad",
  "new-skill": "a skill that is in neither your CV lines nor the ad",
  "new-name": "a name that is in neither your CV lines nor the ad",
  "new-claim": "a word for a role or a result that the cited CV line does not have",
  praise: "praise the CV line does not show", // the reviewer's words (CR-38)
  "points-for-missing": "answer points for a missing requirement", // the reviewer's words (CR-33)
  "unknown-requirement": "a question drawn from a requirement that was not sent", // approved by the reviewer (CR-34)
  "not-a-gap": "advice for something that is not a missing must-have",
  "repeated-gap": "a second advice for the same must-have",
  "no-point": "a question with no point left",
  "over-count": "more than a full pack holds", // the reviewer's words (CR-33)
};
export const packDroppedHead = (n: number) => `${n} ${s(n, "item was", "items were")} dropped by the checks:`;
// One line for each reason, in the order of PACK_REASON_WORDS.
export function packDroppedLines(dropped: PackDrop[]): string[] {
  return (Object.keys(PACK_REASON_WORDS) as PackReason[]).flatMap((reason) => {
    const n = dropped.filter((d) => d.reason === reason).length;
    return n === 0 ? [] : [`${n}: ${PACK_REASON_WORDS[reason]}`];
  });
}

// ---- when there is no pack -----------------------------------------------------------------------------------------------------------------------
export const PACK_NONE_PASSED = "Nothing passed the checks, so no pack is shown. You can try again in a minute.";
export const PACK_FAILED = "The interview pack could not be made.";
export const PACK_CONTACT = "Some CV lines still contain an email address, a phone number or a web link, so nothing was sent. Remove it from your CV text, press 'Send for reading' again, then make the pack.";
// The route's refusals of a request the page never sends.
export const PACK_SEND_JSON = 'Send JSON like { "title": "the job title", "company": "", "requirements": [], "lines": [] }.';
export const PACK_WRONG_FIELDS = "Send the ad's title and company, 1 to 12 requirements and 1 to 30 CV lines.";

// ---- the download -----------------------------------------------------------------------------------------------------------------------------
export const PACK_DOWNLOAD = "Download as a text file";

// ---- the demo ----------------------------------------------------------------------------------------------------------------------------------
export const DEMO_PACK_NONE = "No prepared pack for this ad.";
export const DEMO_PACK_SHOW = "Show the prepared interview pack";
export const DEMO_PACK_NO_ADVICE = "No prepared advice for this one.";
