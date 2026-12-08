// CR-62: the words /privacy shows when the version 2 switch is on (app/privacy/v2/page.tsx), with version 1's sentences that stay true (lib/privacy/messages.ts).
// APPROVED by the owner on 2026-12-08, word for word: P1 to P10 and J1 to J7 of docs/v2/DRAFT-SENTENCES.md. A change to one needs the owner's approval again, and V2_WORDING_APPROVED_ON changes in the same
// commit. The two headings are DRAFT. What each sentence rests on is in lib/privacy/facts.ts (V2_SOURCES).
// THE NUMBERS in P1 (the model), P8 (20), J7 (100) are the defaults of the server's settings: a changed setting in Vercel changes the sentence. P10's 40,000 is fixed in the code.

import { LINK_READ_PRIVACY } from "../joblink/messages";

export const V2_WORDING_APPROVED_ON = "2026-12-08";

// ---- DRAFT headings -----------------------------------------------------------------------------------------------------------------------------

export const V2_HEADING_LIMITS = "The limits of a check";
export const V2_HEADING_LINK = "Reading a job link";

// ---- the check ----------------------------------------------------------------------------------------------------------------------------------

export const V2_P1 =
  "A CV file you choose is read on your device. When you press “Check my fit”, your numbered CV lines and the whole job ad go to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5).";
export const V2_P2 =
  "Before that, an automatic check takes email addresses, most phone numbers and some web links out of your CV lines. It can miss some formats, and it does not remove your name or address. Our server checks the lines again and refuses them if it still finds one. The job ad is not cleaned: an email address or phone number in it is sent as it is.";
export const V2_P3 =
  "One check asks the AI four times: twice to read your CV lines (once for what you have done, once for where you are, when you are available and any work permit your CV states), once to read the ad, and once to compare the ad's requirements with your CV lines.";
export const V2_P4 =
  "Every one of these requests asks OpenRouter for no data collection and for Zero Data Retention.";
export const V2_P5 =
  "If an answer comes back in the wrong form, our server asks that step once more, with the same text and the first answer, unless that could take the check past its limit. After an error or a busy answer it does not ask again by itself.";
export const V2_P6 =
  "Our server code keeps nothing from a check: no database, no file, no cache. The result is shown on the screen and is not saved.";
export const V2_P7 =
  "Each time our server asks the AI, it logs one short line: which step it was, which model, which version of our instructions, whether it worked and any error number, how long it took, the amount of text sent and received (counted in tokens), whether it had to ask twice, and the check's total so far.";
export const V2_P7B =
  "For each check it also logs one short line: the number of steps, the tokens and an estimated cost, or what went wrong.";
export const V2_P7C =
  "These lines never hold your CV, the job ad, a name, a quote, your access code or your IP address.";
export const V2_P7D =
  "Our host, Vercel, keeps these logs for 1 hour on the plan we use.";
export const V2_P8 =
  "Each running copy of our server answers at most 20 checks a day (the day starts at midnight UTC), so the site as a whole can answer more. A check that fails still counts.";
export const V2_P9 =
  "Two services receive your text from us: Vercel hosts our server, which receives it first, and OpenRouter passes it to the company that runs the AI model.";
export const V2_P10 =
  "Before each step our server estimates the most that step could use. If that could take one check past 40,000 tokens (a token is a small piece of text), the check stops there, says so and shows no result. What was already sent stays sent.";

// ---- the job link -------------------------------------------------------------------------------------------------------------------------------

// J1 is the sentence already shown under the ad box while a link is in it.
export const V2_J1 = LINK_READ_PRIVACY;
export const V2_J2 =
  "Nothing is opened until you press “Read this link”. The text we read comes back into the box for you to check and change. It goes to the AI only if you then press “Check my fit”.";
export const V2_J3 =
  "Our request says it comes from “CareerCopilot-LinkReader” and carries no cookie and no login.";
export const V2_J4 =
  "Before opening a web page, our server reads the site's rules for automatic readers (robots.txt) and does not open a page they close. For Greenhouse and Lever links it asks their public job service instead.";
export const V2_J5 =
  "We do not open links to LinkedIn, Indeed, Glassdoor, StepStone, XING or Monster.";
export const V2_J6 =
  "Our server keeps a site's robots.txt, under the site's name, in its memory for a while (up to 500 sites). It logs nothing about a link.";
export const V2_J7 =
  "Each running copy of our server reads at most 100 links a day, so the site as a whole can read more.";
