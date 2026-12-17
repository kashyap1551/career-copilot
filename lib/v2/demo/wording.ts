// CR-73: the words of the version 2 demo, beside the live result's own (lib/v2/live/wording.ts). EVERY sentence here is APPROVED by the owner 2026-12-09, from the approval sheet (CR-84), L29 to L38 of the record in docs/v2; a new or changed one needs his approval again.

export const DEMO2_TITLE = "Ten job ads, already checked";
export const DEMO2_PREPARED = "These results were prepared in advance and are part of this page. No AI is used here. Code checked every proof line and counted each verdict.";
export const DEMO2_GUIDE_NAME = "How to use the demo";
export const DEMO2_GUIDE = ["Pick a job ad.", "See where you stand.", "Read the proof under each requirement."];
export const DEMO2_CV = "The invented CV, line by line";
export const DEMO2_LIST = "The ten ads";
export const DEMO2_MUSTS = (met: number, total: number) => `${met} of ${total} must-haves met`;
// CR-81: the list line says why two "3 of 4" differ: what is partly, missing and not judged follows, each only when above 0. APPROVED by the owner 2026-12-09, from the approval sheet (CR-84) (L46).
export const DEMO2_LINE = (v: { mustMet: number; mustPartly: number; mustJudged: number; mustTotal: number }) =>
  [DEMO2_MUSTS(v.mustMet, v.mustTotal), v.mustPartly > 0 && `${v.mustPartly} partly`, v.mustJudged - v.mustMet - v.mustPartly > 0 && `${v.mustJudged - v.mustMet - v.mustPartly} missing`, v.mustTotal - v.mustJudged > 0 && `${v.mustTotal - v.mustJudged} could not be judged`]
    .filter(Boolean)
    .join(", ");
export const DEMO2_BACK = "Back to the ads";
export const DEMO2_RESULT = "The result";
export const DEMO2_OWN = "Check your own CV";
// CR-120: this replaces the old access sentence on the page. Approved by the reviewer (an AI), at the owner's request, 16 Dec 2026 (L54 of the record of sentences).
export const DEMO2_ACCESS = "Needs an access code. Ask for one at contact@chinmaykashyap.com."; // CR-127: the same sentence as the code box (L62)
// CR-120: L56 to L58, APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026 (CR-121; docs/v2/DRAFT-SENTENCES.md).
export const DEMO2_ATS_TITLE = "CV file check on the invented CV";
export const DEMO2_ATS_NOTE = "The invented CV as a PDF, read in advance by the same check as the CV file check. No AI is used.";
export const DEMO2_AFTER_NOTE = "The advice and the questions below were written in advance by an AI from the invented CV and the ad, and checked by code. Nothing is asked of an AI here.";
