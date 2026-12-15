// CR-94: what /privacy says about the Market view and interview prep, shown only when their switch is on (app/privacy/v2/page.tsx). Word for word section 3 of docs/market/WORDS-TO-APPROVE.md and section 4
// of docs/interview/WORDS-TO-APPROVE.md. A change to one needs approval again. What each rests on is in lib/privacy/facts.ts (MARKET_SOURCES).
// WHO APPROVED: PI1 to PI3, the reviewer (not the owner) at the owner's request, 2026-12-14. PH, PM1 to PM6, R1 and R2: round CR-94, the owner's instruction, calls them approved (2026-12-14); no earlier
// record of their approval exists.
// THE NUMBERS in PM6 (60) and PI3 (40) are the defaults of the server's settings, and PM4 and PI1 name the model: a changed setting in Vercel changes the sentence.

export const MARKET_PRIVACY_APPROVED_ON = "2026-12-14";

// ---- the Market view's section ------------------------------------------------------------------------------------------------------------------

export const MARKET_PH =
  "Market view";
export const MARKET_PM1 =
  "If you press “Add to Market view” on a result, that ad's title, company and requirements, what the check found for each, and your CV lines are saved in this browser (localStorage). Market view also keeps the advice you ask for and your notes there. None of it is saved on our server.";
// DRAFT (CR-100): changed on 2026-12-15 because the skills are now grouped for all saved ads together, by a button. NOT approved yet: it needs the owner's yes before the Market view is switched on.
export const MARKET_PM2 =
  "“Group the skills” sends the requirement lines of all the ads saved in this browser (the must-haves and nice-to-haves, not the conditions), to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5), to say what each line is about and to put the skills into groups. It sends them again each time you press it. “Add to Market view” sends nothing. Your CV is not sent for this.";
export const MARKET_PM3 =
  "“Get advice for the gaps” sends your CV lines and up to 8 must-haves you do not fully meet the same way. Our server checks the CV lines again and refuses them if it still finds an email address, a phone number or a web link. The requirement lines come from the ad and are not cleaned.";
export const MARKET_PM4 =
  "Both requests ask OpenRouter for no data collection and for Zero Data Retention. If an answer comes back in the wrong form, our server asks once more, with the same text and the first answer.";
export const MARKET_PM5 =
  "Each time, our server logs one short line: which step it was, which model, which version of our instructions, whether it worked and any error number, how many tokens were sent and received, an estimated cost and how long it took. It never holds your CV, the ad, a name, a quote, your access code or your IP address.";
export const MARKET_PM6 =
  "Each running copy of our server answers at most 60 Market view requests a day, so the site as a whole can answer more.";

// ---- interview prep, the end of that section ---------------------------------------------------------------------------------------------------

export const MARKET_PI1 =
  "“Prepare for the interview” sends your CV lines, the ad's title and up to 8 of its requirements to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5). Our server checks the CV lines again and refuses them if it still finds an email address, a phone number or a web link. The title and the requirement lines come from the ad and are not cleaned. The request asks OpenRouter for no data collection and for Zero Data Retention. If an answer comes back in the wrong form, our server asks once more, with the same text and the first answer.";
export const MARKET_PI2 =
  "The questions are kept in your browser with the ad, and go when you remove the ad or clear Market view. None of it is saved on our server.";
export const MARKET_PI3 =
  "Each time, our server logs the same one short line as for Market view. Each running copy answers at most 40 interview prep requests a day.";

// ---- said in place of two sentences of the page when the Market view is on -----------------------------------------------------------------------

// for V2_P6 (lib/privacy/messagesV2.ts)
export const MARKET_R1 =
  "Our server code keeps nothing from a check: no database, no file, no cache. The result is shown on the screen and is not saved, unless you press “Add to Market view”.";
// for CLAIM_C9 (lib/privacy/messages.ts)
export const MARKET_R2 =
  "'Delete everything saved on this device' removes your saved profile, all your saved ads and your Market view from this browser, and forgets the access code and the tick kept in this tab. It does not delete anything held by the AI service or the hosting service.";
