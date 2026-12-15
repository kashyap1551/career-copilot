// CR-101: what /privacy says about advice for the gaps and interview prep asked for under ONE checked ad (their own switches, GAPS_ENABLED and INTERVIEW_ENABLED), and about the CV file check
// (ATS_ENABLED). Shown only when the switch is on (app/privacy/v2/page.tsx). What each rests on is in lib/privacy/facts.ts (AFTER_SOURCES).
// DRAFT: AS_H and AS1 to AS7 are new sentences and are NOT approved. AT1 and AT2 are the owner's draft of docs/ats/WORDS-TO-APPROVE.md, section 2 (CR-89), not yet approved either. Nothing here may be
// switched on in Vercel before the owner says yes (docs/market/WORDS-TO-APPROVE.md, section "CR-101"). A change to one needs approval again.
// AS5 reuses the Market view's logging sentence (PM5, approved) word for word, and the page shows it unchanged: it is not repeated here.
// THE NUMBERS in AS6 (60) and AS7 (40) are the defaults of the server's settings: a changed setting in Vercel changes the sentence.

export const AFTER_PRIVACY_APPROVED = false;

// ---- advice and interview questions under a result ------------------------------------------------------------------------------------------

export const AFTER_AS_H = "Advice and interview questions under a result";
export const AFTER_AS1 =
  "“Get advice for the gaps”, under a result, sends your CV lines and up to 8 must-haves you do not fully meet from that ad to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5). Our server checks the CV lines again and refuses them if it still finds an email address, a phone number or a web link. The requirement lines come from the ad and are not cleaned.";
export const AFTER_AS2 =
  "“Prepare for the interview”, under a result, sends your CV lines, the ad's title and up to 8 of its requirements to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5). Our server checks the CV lines again and refuses them if it still finds an email address, a phone number or a web link. The title and the requirement lines come from the ad and are not cleaned.";
export const AFTER_AS3 =
  "Each of these requests asks OpenRouter for no data collection and for Zero Data Retention. If an answer comes back in the wrong form, our server asks once more, with the same text and the first answer.";
export const AFTER_AS4 =
  "The advice and the questions are shown on that page only. They are not saved, not in this browser and not on our server. Closing or reloading the page removes them.";
export const AFTER_AS6 = "Each running copy of our server answers at most 60 requests for advice a day, so the site as a whole can answer more.";
export const AFTER_AS7 = "Each running copy of our server answers at most 40 interview prep requests a day.";

// ---- the CV file check ----------------------------------------------------------------------------------------------------------------------

export const AFTER_AT1 = "CV file check";
export const AFTER_AT2 =
  "A PDF you choose on the CV file check page is read in your browser, on your device. The file and the text in it are not sent to our server or to an AI, and they are not saved. Closing or reloading the page removes them.";
