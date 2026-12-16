// CR-90: what interview prep says. Approved by the REVIEWER, not the owner, on 2026-12-14 (docs/interview/WORDS-TO-APPROVE.md); INTERVIEW_OWN_WORDS is the owner's own sentence from the round. A changed or
// new sentence is DRAFT until approved. INTERVIEW_CUT_OFF and INTERVIEW_TOO_COSTLY: approved by the REVIEWER (an AI, not the owner) on 2026-12-15 (CR-103, docs/SWITCH-ON-WORDS.md, S22 and S23).

export const INTERVIEW_DAILY_CAP_REACHED = "The daily limit of interview prep requests for this site is reached. Try again tomorrow.";
export const INTERVIEW_INVALID = "Interview prep could not read that request.";
export const INTERVIEW_CUT_OFF = "The answer was too long and was cut off, so no question is shown. You can try again."; // CR-92; approved 2026-12-15 (CR-103, S22)
export const INTERVIEW_TOO_COSTLY = "This ad and CV are too long for interview prep, so nothing was sent."; // CR-92; approved 2026-12-15 (CR-103, S23)

export const INTERVIEW_TITLE = "Interview prep";
export const INTERVIEW_SENDS = "Preparing sends your CV lines, the ad's title and the requirements it asks about to the AI.";
export const INTERVIEW_BUTTON = "Prepare for the interview";
export const INTERVIEW_BUSY = "Writing questions…";
export const INTERVIEW_NONE = "No question passed the check, so none is shown. You can try again.";
export const INTERVIEW_NOTHING = "This ad has no requirement the check could judge, so there is nothing to ask about.";
export const INTERVIEW_LABEL = "Likely questions, written by AI. Nobody knows the real ones. Each point rests on a CV line; read it first."; // CR-118: shortened from 143 to 106 characters (the layout rule allows 110); approved by the reviewer (an AI), at the owner's request, 16 Dec 2026, because the meaning is unchanged (docs/interview/WORDS-TO-APPROVE.md, I7)
export const INTERVIEW_DEMO_LABEL = "Likely questions. In this demo they were written by hand, not by AI.";
export const INTERVIEW_OWN_WORDS = "Use your own words; this is a starting point.";
// CR-107: the tag under a question (it replaces the long "Your CV shows this only in part. The ad says: ..." line) and the toggle that holds the CV line. APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 (docs/interview/WORDS-TO-APPROVE.md, I21 to I24).
export const INTERVIEW_TAG_STRENGTH = "Strength";
export const INTERVIEW_TAG_PARTLY = "Partly";
export const INTERVIEW_TAG_GAP = "Gap";
export const INTERVIEW_FROM_CV = "From your CV";
export const INTERVIEW_STRENGTH = "Your CV shows this";
export const INTERVIEW_PARTLY = "Your CV shows this only in part";
export const INTERVIEW_MISSING = "Your CV does not show this";
export const INTERVIEW_ASKS = "The ad says";
export const INTERVIEW_CLEAR_ASK = "Remove every ad, all advice, interview questions and your notes from this browser?"; // R3: said for "Clear Market view" when interview prep is on
export const INTERVIEW_LINE = (id: string) => `CV line ${id.replace(/^L/, "")}`;
export const INTERVIEW_NO_LINE = "No line of your CV is shown for this one.";
export const INTERVIEW_DROPPED = (n: number, of: number) => `${n} of ${of} questions did not pass the check and ${n === 1 ? "is" : "are"} not shown.`;
export const INTERVIEW_LEFT_OUT = (n: number) => `${n} ${n === 1 ? "point" : "points"} did not pass the check and ${n === 1 ? "is" : "are"} not shown.`;

// the demo
export const INTERVIEW_DEMO_NOTE = "A demo: the person, the CV and the job ads are invented. No AI is used on this page.";
