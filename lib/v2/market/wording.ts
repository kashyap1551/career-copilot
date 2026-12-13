// CR-87: what the market view says. EVERY SENTENCE HERE IS DRAFT until the owner approves it (docs/market/WORDS-TO-APPROVE.md).

export const MARKET_DAILY_CAP_REACHED = "The daily limit of Market view requests for this site is reached. Try again tomorrow.";
export const MARKET_INVALID = "Market view could not read that request.";
export const MARKET_REQUIREMENTS_TOO_LONG = "This ad's requirements are too long for Market view.";

// the page
export const MARKET_TITLE = "Market view";
export const MARKET_PRIVATE = "Saved only in this browser. Nothing is saved on our server.";
export const MARKET_INTRO = (n: number) => `Counted from the ${n} job ${n === 1 ? "ad" : "ads"} you added. It is not a picture of the whole job market.`;
export const MARKET_EMPTY = "No ads yet. Check a job ad, then press “Add to Market view” on its result.";
export const MARKET_CHECK_AD = "Check a job ad";
export const MARKET_UNREADABLE = "What this browser saved for Market view cannot be read. Clear it to start again.";
export const MARKET_NOT_SAVED = "This browser would not save it. Private browsing or a full storage can do that.";
export const MARKET_UNREACHED = "Could not reach the server. Check your connection and try again.";

// the demo
export const MARKET_DEMO_NOTE = "A demo: the person, the CV and the 8 job ads are invented. No AI is used on this page.";
export const MARKET_DEMO_CV = "The invented CV";

// the dashboard
export const MARKET_SKILLS_TITLE = "Skills the ads ask for";
export const MARKET_ASKED_LABEL = "Ads that ask for it";
export const MARKET_MET_LABEL = "You meet it";
export const MARKET_ASKED = (asked: number, total: number, must: number, nice: number) => `${asked} of ${total} (${must} must-have, ${nice} nice-to-have)`;
export const MARKET_MET = (met: number, asked: number, partly: number, cantTell: number) => `in ${met} of ${asked}${partly > 0 ? `, partly in ${partly}` : ""}${cantTell > 0 ? `, can’t tell in ${cantTell}` : ""}`;
export const MARKET_LEGEND = "Grey: how many ads ask (darker: as a must-have). Green: in how many you meet it (lighter: partly).";
export const MARKET_FITS_TITLE = "Where you fit best";
export const MARKET_MUSTS = (met: number, judged: number) => `meets ${met} of ${judged} judged must-haves`;
export const MARKET_OPENERS_TITLE = "Skills that would open the most ads";
export const MARKET_OPENERS_NOTE = "An ad is open to you when its fit is Good or Strong. This counts the ads that are not open now and would be if you met the skill.";
export const MARKET_OPENS = (n: number) => `would open ${n} more ${n === 1 ? "ad" : "ads"}`;
export const MARKET_NO_OPENERS = "No single skill would open another ad.";
export const MARKET_NO_TITLE = "A job ad without a title";

// each ad and its advice
export const MARKET_ADS_TITLE = "Your ads";
export const MARKET_DEMO_ADS_TITLE = "The ads";
export const MARKET_NO_GAPS = "No must-have is missing or only partly met.";
export const MARKET_GAP_BUTTON = "Get advice for the gaps";
export const MARKET_GAP_BUSY = "Writing advice…";
export const MARKET_GAP_SENDS = "Getting advice sends your CV lines and the must-haves you do not fully meet to the AI.";
export const MARKET_ADVICE_LABEL = "Advice, written by AI. Code removes parts that seem to claim experience your CV does not show, and can miss some. Read it before you repeat it.";
export const MARKET_ADVICE_DEMO = "Advice. In this demo it was written by hand, not by AI.";
export const MARKET_PARTLY = "partly met";
export const MARKET_MISSING = "missing";
export const MARKET_CLOSEST = "The closest thing on your CV";
export const MARKET_NO_CLOSEST = "No line of your CV is shown for this one.";
export const MARKET_PROJECT = (weeks: "1" | "2") => `A project to prove it (${weeks === "1" ? "1 week" : "2 weeks"})`;
export const MARKET_SAY = "How to talk about it";
export const MARKET_YEARS_ONLY = "A project cannot add years of work, so none is suggested here. Be open about how long you have worked.";
export const MARKET_YEARS_SOME = "A project cannot add years. It can show the kind of work; be open about how long you have worked.";
export const MARKET_LEFT_OUT = (n: number) => `${n} ${n === 1 ? "part" : "parts"} of the advice did not pass the check and ${n === 1 ? "is" : "are"} not shown.`;
export const MARKET_NOT_ANSWERED = "No advice came back for this one.";
export const MARKET_REMOVE = "Remove this ad";
export const MARKET_CLEAR = "Clear Market view";
export const MARKET_CLEAR_ASK = "Remove every ad, all advice and your notes from this browser?";
export const MARKET_CLEAR_YES = "Yes, clear it";
export const MARKET_CLEAR_NO = "Keep it";

// "this is wrong"
export const MARKET_WRONG = "This is wrong";
export const MARKET_WRONG_LABEL = "What is wrong? The note stays in this browser.";
export const MARKET_WRONG_SAVE = "Save note";
export const MARKET_WRONG_SAVED = "Note saved in this browser.";
export const MARKET_NOTE = "Your note";

// on the result of a check
export const MARKET_ADD = "Add to Market view";
export const MARKET_ADDING = "Adding…";
export const MARKET_ADD_SENDS = "Compare this ad with others. Adding it sends its requirement lines to the AI, to name the skills; the result and your CV lines are saved only in this browser.";
export const MARKET_ADDED = "Added to Market view.";
export const MARKET_SEE = "See Market view";
export const MARKET_OTHER_CV = "Market view holds ads checked with another CV. Clear it first.";
export const MARKET_FULL = "Market view holds 30 ads. Remove one first.";
