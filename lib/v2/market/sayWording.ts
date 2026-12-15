// CR-87: the stems of "how to talk about it". Code writes these three sentences; the model only fills in what comes after the stem, and that is checked (gapCheck.ts). Approved by the REVIEWER (an AI, not the owner) on 2026-12-15 (CR-103, docs/SWITCH-ON-WORDS.md, S14 to S17) for advice under a result with GAPS_ENABLED; the Market view's use of them stays DRAFT.

export const SAY_CV = (line: string) => `My CV says: “${line.replace(/\.$/, "")}”.`;
export const SAY_NOT_YET = (words: string) => `I have not yet ${words}.`;
export const SAY_PLAN = (words: string) => `I plan to ${words}.`;
export const SAY_NO_LENGTH = "My CV does not show the length of time this asks for."; // CR-88: written by code alone, for a requirement that asks for a length of time only
