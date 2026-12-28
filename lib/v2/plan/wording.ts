// CR-141: the words of "Plan my CV for this ad". DRAFT: the owner has not seen them (docs/WORDS-TO-APPROVE-1228.md).

export const PLAN_BUTTON = "Plan my CV for this ad";
export const PLAN_BUTTON_NOTE = "What to move up, say more clearly, shorten and not claim. Made on your device from this result, without AI.";
export const PLAN_TITLE = "Your CV plan for this ad";
export const PLAN_BACK = "Back to the result";
export const PLAN_COPY = "Copy the plan";
export const PLAN_COPIED = "Copied.";
export const PLAN_COPY_FAILED = "Your browser did not allow copying. Select the text on the page instead.";
export const PLAN_PRINT = "Print";
export const PLAN_CV = "Your CV";
export const PLAN_ASKS = "The ad asks";

export const MOVE_TITLE = "Move up";
export const MOVE_NOTE = "These lines prove must-haves but stand low in your CV. Put them where a reader sees them sooner: a task first under its job, a training or language in a short summary at the top.";
export const MOVE_NONE = "Nothing to move: no must-have is proven only by lines low in your CV.";
export const CLEARER_TITLE = "Say it clearer";
export const CLEARER_NOTE = "The ad asks for more than these lines show. If there is more to say, say it in the line. Write only what is true.";
export const CLEARER_NONE = "Nothing here: no requirement is met only in part.";
export const LEAVE_TITLE = "Leave out or shorten";
export const LEAVE_NOTE = "A suggestion only: no requirement of this ad rests on these lines. They may matter for another job, and every job on your CV should keep a line or two.";
export const LEAVE_NONE = "Nothing to suggest: every longer line has something to do with this ad.";
export const CLAIM_TITLE = "Don’t claim";
export const CLAIM_NOTE = "Your CV does not show these. Do not write that you have what you do not.";
export const CLAIM_NONE = "Nothing here: no requirement was found missing.";

export const CLAIM_ADVICE = {
  tool: "If you have used it, add one line that says where. If not, leave it out.",
  experience: "If you have done it, add a line that says where. If you have done something close, name it as what it was.",
  education: "If you are studying for it, say so, with the date you expect to finish. If not, leave it out.",
  language: "Write your true level. Change it only if your level has really got higher.",
  logistics: "If you are not sure you can meet this, ask the employer before you apply.",
  quality: "Show it with something you did, not with the word.",
  years: "Do not stretch the years. Say how long it was and what you did in that time.",
} as const;
