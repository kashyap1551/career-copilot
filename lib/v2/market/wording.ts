// CR-87: what the market view says. EVERY SENTENCE HERE IS DRAFT until the owner approves it (docs/market/WORDS-TO-APPROVE.md), EXCEPT the sentences of advice for the gaps under a result (MARKET_NO_GAPS, MARKET_GAP_*, MARKET_ADVICE_LABEL,
// MARKET_PARTLY, MARKET_MISSING, MARKET_CLOSEST, MARKET_NO_CLOSEST, MARKET_PROJECT, MARKET_SAY, MARKET_YEARS_*, MARKET_LEFT_OUT, MARKET_NOT_ANSWERED): approved by the REVIEWER (an AI, not the owner) on 2026-12-15 (CR-103, docs/SWITCH-ON-WORDS.md,
// S3 to S21). The Market view's own use of them, and every other sentence here, stays DRAFT.

export const MARKET_DAILY_CAP_REACHED = "The daily limit of Market view requests for this site is reached. Try again tomorrow.";
export const MARKET_INVALID = "Market view could not read that request.";

// the page
export const MARKET_TITLE = "Market view";
export const MARKET_PRIVATE = "Saved only in this browser. Nothing is saved on our server.";
export const MARKET_INTRO = (n: number) => `Counted from the ${n} job ${n === 1 ? "ad" : "ads"} you added. It is not a picture of the whole job market.`;
export const MARKET_EMPTY = "No ads yet. Check a job ad, then press “Add to Market view” on its result.";
export const MARKET_CHECK_AD = "Check a job ad";
export const MARKET_UNREADABLE = "Your saved Market view cannot be read. Clear it to start again.";
export const MARKET_NOT_SAVED = "Your browser did not save it. This can happen in private browsing or when storage is full.";
export const MARKET_UNREACHED = "Could not reach the server. Check your connection and try again.";

// the demo
export const MARKET_DEMO_NOTE = "A demo: the person, the CV and the 8 job ads are invented. No AI is used on this page.";
export const MARKET_DEMO_CV = "The invented CV";

// the dashboard
const ads = (n: number) => `${n} ${n === 1 ? "ad" : "ads"}`;
export const MARKET_SKILLS_TITLE = "Skills the ads ask for";
export const MARKET_ASKED_LABEL = "Ads that ask for it";
export const MARKET_MET_LABEL = "You meet it";
export const MARKET_ASKED = (asked: number, total: number, must: number, nice: number) => `${asked} of ${ads(total)} (${must} as a must-have, ${nice} as a nice-to-have)`;
export const MARKET_MET = (met: number, asked: number, partly: number, cantTell: number) => `in ${met} of ${ads(asked)}${partly > 0 ? `, partly in ${partly}` : ""}${cantTell > 0 ? `, can’t tell in ${cantTell}` : ""}`;
export const MARKET_LEGEND = "Grey bar: ads that ask for the skill, darker for a must-have. Green bar: ads where you meet it, lighter for partly.";
export const MARKET_FITS_TITLE = "Where you fit best";
// "judged" must-haves are met, partly or missing; the rest of the total could not be judged. Never "0 of 0".
export const MARKET_MUSTS = (met: number, judged: number, total: number) => {
  if (judged === 0) return total === 0 ? "no must-haves in this ad" : "no must-have could be judged";
  return `${met} of ${judged} ${judged === 1 ? "must-have" : "must-haves"} met${total > judged ? `, ${total - judged} could not be judged` : ""}`;
};
export const MARKET_OPENERS_TITLE = "Skills that would make the most ads a good fit";
export const MARKET_OPENERS_NOTE = "This counts ads that are not a Good or Strong fit now, but would be if you met the skill.";
export const MARKET_OPENS = (n: number) => `would make ${n} more ${n === 1 ? "ad" : "ads"} a good fit`;
export const MARKET_NO_OPENERS = "No single skill would make another ad a good fit.";
export const MARKET_NO_TITLE = "Untitled job ad";

// each ad and its advice
export const MARKET_ADS_TITLE = "Your ads";
export const MARKET_DEMO_ADS_TITLE = "The ads";
export const MARKET_NO_GAPS = "No must-have is missing or only partly met.";
export const MARKET_GAP_BUTTON = "Get advice for the gaps";
export const MARKET_GAP_BUSY = "Writing advice…";
export const MARKET_GAP_SENDS = "Getting advice sends the AI your CV lines and the must-haves you do not fully meet.";
export const MARKET_ADVICE_LABEL = "Advice, written by AI. Code removes parts that seem to claim experience your CV does not show, but it can miss some. Read it before you repeat it.";
export const MARKET_ADVICE_DEMO = "Advice written by hand for this demo, not by AI.";
export const MARKET_PARTLY = "partly met";
export const MARKET_MISSING = "missing";
export const MARKET_CLOSEST = "The closest thing on your CV";
export const MARKET_NO_CLOSEST = "No line of your CV is shown for this one.";
export const MARKET_FROM_CV = "From your CV"; // CR-107: the toggle that holds the closest CV line; APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 (docs/market/WORDS-TO-APPROVE.md, H18)
export const MARKET_PROJECT = (weeks: "1" | "2") => `A project to prove it (${weeks === "1" ? "1 week" : "2 weeks"})`;
export const MARKET_SAY = "How to talk about it";
export const MARKET_YEARS_ONLY = "A project cannot add years of work, so none is suggested here. Be open about how long you have worked.";
export const MARKET_YEARS_SOME = "A project cannot add years, but it can show the kind of work. Be open about how long you have worked.";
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
export const MARKET_ADD_SENDS = "Compare this ad with others. Adding it sends nothing: the result and your CV lines are saved only in this browser."; // CR-100: the AI now works on all saved ads together, when you press the grouping button
export const MARKET_ADDED = "Added to Market view.";
export const MARKET_SEE = "See Market view";
export const MARKET_OTHER_CV = "Market view holds ads checked with another CV. Clear Market view first.";
export const MARKET_FULL = "Market view is full at 30 ads. Remove one first.";

// CR-100 (DRAFT, docs/market/WORDS-TO-APPROVE.md): the skills of all saved ads grouped by the AI in one pass; code checks the answer and counts
const requirements = (n: number) => `${n} ${n === 1 ? "requirement" : "requirements"}`;
export const MARKET_GROUP_BUTTON = "Group the skills";
export const MARKET_GROUP_BUSY = "Grouping…";
export const MARKET_GROUP_SENDS = "Grouping sends the AI the requirement lines of all your saved ads, not your CV. The AI says what each line is about and puts the same skill from different ads into one group. Code checks its answer and does the counting.";
export const MARKET_GROUP_WAITING = (n: number) => `${n} ${n === 1 ? "ad is" : "ads are"} not grouped yet.`;
export const MARKET_GROUP_DONE = (adCount: number, skills: number) => `${ads(adCount)} grouped into ${skills} ${skills === 1 ? "skill" : "skills"}.`;
export const MARKET_GROUP_LEFT_OUT = (p: { twice: number; left: number; unnamed: number; stray?: number }): string | null => {
  const parts = [p.twice > 0 ? `${requirements(p.twice)} in two groups or with two types` : null, p.left > 0 ? `${requirements(p.left)} with no type or in no group` : null, p.unnamed > 0 ? `${requirements(p.unnamed)} with a skill name that cannot be shown` : null, (p.stray ?? 0) > 0 ? `${requirements(p.stray!)} put in a group without being a skill` : null].filter((x) => x !== null);
  return parts.length === 0 ? null : `The AI’s answer did not pass every check. Left out of the skill counts: ${parts.join(", ")}.`;
};
export const MARKET_GROUP_IGNORED = (n: number) => `The AI also listed ${requirements(n)} that ${n === 1 ? "is" : "are"} not in your ads. ${n === 1 ? "It was" : "They were"} ignored.`;
export const MARKET_GROUP_TOO_LONG = "The requirements of your saved ads are too long to group. Remove an ad and try again.";

// CR-102 (DRAFT, docs/market/WORDS-TO-APPROVE.md, section "CR-102"): what the grouping found, the lines inside each group, moving a line and renaming a group
export const MARKET_KINDS_TITLE = "Other things the ads ask for";
export const MARKET_KINDS_NOTE = "Counted by code from what the AI called each line. Each kind counts an ad once.";
export const MARKET_KIND_YEARS = "Years of experience";
export const MARKET_KIND_DEGREE = "A degree or certificate";
export const MARKET_KIND_LANGUAGE = "A language";
export const MARKET_LINES_SHOW = (n: number) => `Show the ${n} ad ${n === 1 ? "line" : "lines"}`;
export const MARKET_MOVE_LABEL = (summary: string) => `Move this line to another group: ${summary}`;
export const MARKET_MOVE_PICK = "Move to…";
export const MARKET_NOT_A_SKILL = "Not a skill";
export const MARKET_RENAME = "Rename this group";
export const MARKET_RENAME_LABEL = "New name for this group";
export const MARKET_RENAME_SAVE = "Save name";
export const MARKET_RENAME_CANCEL = "Cancel";
export const MARKET_NAME_BAD = "That name cannot be shown as a skill name. Use up to 5 words and no link.";
export const MARKET_EDIT_NOTE = "Your moves and new names are kept only in this browser, and the counts follow them. Grouping again leaves them as you made them.";
export const MARKET_NOT_COUNTED_TITLE = "Lines that are not counted as a skill";
export const MARKET_NOT_COUNTED_NOTE = "A personal quality or something else, as the AI read it. Move a line into a group if it is a skill.";

