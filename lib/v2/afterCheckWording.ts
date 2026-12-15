// CR-101: the words of what stands under a result when advice for the gaps or interview prep is on without the Market view.
// APPROVED by the reviewer (an AI, not the owner) on 2026-12-15 (CR-103), as numbered in docs/SWITCH-ON-WORDS.md: S1 (AFTER_NOT_SAVED), S2 (AFTER_GAPS_TITLE) and, with the reviewer's own new words, S24 to S26.
// Every other word there is a sentence of the Market view (lib/v2/market/wording.ts) or of interview prep (lib/v2/interview/wording.ts), approved or not as those files say.

export const AFTER_GAPS_TITLE = "Advice for the gaps";
export const AFTER_NOT_SAVED = "This is shown only on this page. Nothing here is saved: closing or reloading the page removes it.";

// CR-103: what the server answers when advice or interview prep is refused (S24 to S26). The Market view's own refusals (MARKET_DAILY_CAP_REACHED, MARKET_INVALID) are unchanged and still DRAFT.
export const GAP_DAILY_CAP_REACHED = "The daily limit of advice requests for this site is reached. Try again tomorrow."; // S24
export const GAP_INVALID = "Advice for the gaps could not read that request."; // S25
export const REQUIREMENTS_TOO_MANY = "This ad has too many requirements to send."; // S26
