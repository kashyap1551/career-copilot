// CR-31: the words of the short report, the short notices, the bundle button and the plans page, in one place. APPROVED by the reviewer on 2026-12-05
// (recorded in CR-32; owner's delegation for CR-31 to CR-33; list in docs/CR-31-CHANGED-SENTENCES.md). Pure text. The long
// sentences the short lines stand for are unchanged and stay where they were (lib/privacy/messages.ts, lib/saved/messages.ts, lib/cv/partMessages.ts).

// ---- B: the short line of each long notice, and the word that opens the full text ---------------------------------------------------------------

export const DETAILS = "Details";
export const CV_SHORT = "'Send for reading' sends your CV lines to our server and an AI service (Groq); your name and address are not removed.";
export const AD_SHORT = "'Read this ad' sends the whole ad text, as it is, to our server and an AI service (Groq).";
export const CHECK_SHORT = "The check sends the ad's requirement lines and your CV lines to our server and an AI service (Groq).";
export const bulletsShort = (maxLines: number) => `Writing bullets sends ad lines and up to ${maxLines} lines of your CV to our server and an AI service (Groq).`;
export const SAVE_SHORT = "Saving keeps it in this browser only, where anyone who uses this browser can see it.";
export const UNCITED_SHORT = "To get skills from these lines, send only them; that new reading replaces this one.";
export const HAND_SHORT = "A skill added by hand has no CV line, so it does not count.";
// The note of the confirm box, moved here word for word (it was typed in app/ConfirmBox.tsx).
export const HAND_NOTE = `${HAND_SHORT} To make it count, add a line about it to your CV text above and press “Send for reading” again.`;

// ---- A: the short report ------------------------------------------------------------------------------------------------------------------------

export const SUMMARY_TITLE = "In short";
export const SUMMARY_MET = "Top met requirements";
export const SUMMARY_MISSING = "Top missing requirements";
export const SUMMARY_NONE_MET = "No requirement is shown as met.";
export const SUMMARY_NONE_MISSING = "No requirement is shown as missing.";
export const SUMMARY_PARTLY = "Partly";
export const SEE_FULL_REPORT = "See full report";
export const HIDE_FULL_REPORT = "Hide full report";
export const mustsMetLine = (met: number, total: number) => `${met} of ${total} ${total === 1 ? "must-have" : "must-haves"} met`;

const joined = (n: number[]) => (n.length === 1 ? `${n[0]}` : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`);
// Which line shows a requirement: a line of the CV, or of the typed list of skills. Null when there is none.
export function citeText(lines: number[], source: "cv" | "list"): string | null {
  if (lines.length === 0) return null;
  const word = lines.length === 1 ? "line" : "lines";
  return source === "cv" ? `CV ${word} ${joined(lines)}` : `your list, ${word} ${joined(lines)}`;
}

// ---- C: the bundle button. It sells nothing. -------------------------------------------------------------------------------------------------

// CR-36 E: two more planned items of the bundle, the reviewer's words. Neither is built.
const PLAN_HIRING_MANAGER = "Hiring manager finder: likely hiring managers at the company, and a work email where a data provider has one";
const PLAN_WORKFLOW = "Application workflow: reminders, and follow-up emails drafted for you to send";

export const BUNDLE_BUTTON = "Complete bundle for this ad: €9";
// The owner's words (CR-31 C), with the two items of CR-36 after the four.
export const BUNDLE_NOTE = `Not available yet. A planned paid bundle: a CV tailored to this ad, a cover letter in English or German, a short brief on the company, and a mock interview. ${PLAN_HIRING_MANAGER}. ${PLAN_WORKFLOW}. Career Co-pilot is a portfolio project: nothing is sold and no payment is taken.`;
export const BUNDLE_LINK = "See the plans";

// ---- D: the plans page -----------------------------------------------------------------------------------------------------------------------

export const PLANS_TITLE = "Plans";
export const PLANS_DESCRIPTION = "Planned prices. Nothing is for sale.";
// The owner's words (CR-31 D).
export const PLANS_TOP = "Planned prices. Nothing is for sale; this page shows how the product could earn money.";
export const PLAN_FREE = "Free";
export const PLAN_FREE_ITEMS = [
  "Fit report with your CV line as proof",
  "What to learn across your saved ads",
  "CV bullets for an ad",
  "Interview pack", // built in CR-32
];
export const PLAN_BUNDLE = "Complete bundle";
export const PLAN_BUNDLE_PRICE = "€9 per ad (planned)";
export const PLAN_BUNDLE_ITEMS = ["A CV tailored to the ad", "A cover letter in English or German", "A short brief on the company", "A mock interview", PLAN_HIRING_MANAGER, PLAN_WORKFLOW];
// The footer link of the first screen.
export const LINK_PLANS = "Plans";
