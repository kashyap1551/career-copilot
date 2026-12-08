// CR-45 part 4: the words of /v2 (the CV step of v2). EVERY sentence here is DRAFT until the owner approves it (docs/v2/DRAFT-SENTENCES.md). The privacy
// words are NOT here: the page uses the existing ones (CV_INFO_LINE, CV_TICK, CV_TICK_NEEDED, LINK_PRIVACY_NOTICE in lib/privacy/messages.ts), unchanged.

export const V2_TITLE = "Career Co-pilot, version 2";
export const V2_LEDE = "Version 2 is built one step at a time. This round: the CV step.";
export const V2_STEPS = ["Your CV", "The job ad", "The result"] as const;
export const V2_NEXT_ROUND = "Next round.";
export const V2_BACK = "Back";
export const V2_NEXT = "Next";

export const V2_PROFILE_TITLE = "Your profile";
export const V2_PROFILE_NOTE = "Filled from your CV. Change anything that is not right.";
export const V2_PLACE = "Place";
export const V2_YEARS = "Years of work";
export const V2_EDU_DONE = "Education completed";
export const V2_EDU_NOW = "Education in progress";
export const V2_LANGUAGES = "Languages";
export const V2_LANGUAGE = "Language";
export const V2_LEVEL = "Level";
export const V2_ADD_LANGUAGE = "Add a language";
export const V2_REMOVE = "Remove";

export const V2_SKILLS_TITLE = "Your skills";
export const V2_GROUP_NAMES = { tool: "Tools", method: "Methods", domain: "Domains" } as const;
export const V2_NO_SKILLS = "No skill was found in the skills part of your CV.";
export const V2_KEPT = "kept by you";
export const V2_YOUR_WORD = "your word";

export const V2_UNCONFIRMED_TITLE = "Couldn't confirm";
export const V2_UNCONFIRMED_NOTE = "The reading named these, but the lines it cited do not show them. Nothing is dropped: keep the ones that are right.";
export const V2_KEEP = "Keep";
export const V2_WORD_TITLE = "Kept without a line";
export const V2_WORD_NOTE = "These are your word: they show on your profile and never count as proof. Point to the line of your CV that holds the words, and they count.";
export const V2_PICK_LINE = "Pick the line";
export const V2_PICK_NONE = "Choose a line";
export const V2_PICK_WRONG = "That line does not hold these words.";
export const V2_REASONS = {
  "no-line": "it cited no line",
  "unknown-line": "it cited a line that does not exist",
  "words-not-in-lines": "its words are not in the lines it cited",
} as const;

export const V2_EXPERIENCE_TITLE = "Experience and projects";
export const V2_READ_SUMMARY = (skills: number, unconfirmed: number) => `${skills} ${skills === 1 ? "skill" : "skills"} confirmed, ${unconfirmed} to check.`;
