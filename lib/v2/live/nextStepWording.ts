// CR-132 (part 5): "What you can do today" and the note about a junior ad that asks for years. DRAFT: the owner has not seen these words (docs/WORDS-TO-APPROVE-1227.md, N1 to N8).
// Every sentence that names a requirement takes the ad's own words.

import type { StepKind } from "./nextStep";

export const NEXT_TITLE = "What you can do today";

const named = (quotes: string[]) => {
  const q = quotes.map((quote) => `“${quote}”`);
  return q.length < 2 ? q.join("") : `${q.slice(0, -1).join(", ")} and ${q.at(-1)}`;
};

export const NEXT_STEP: Record<StepKind, (quote: string, ...more: string[]) => string> = {
  apply: () => "You meet every must-have. Read the CV lines under each one once, then apply.",
  // CR-148 (DRAFT): every missing thing of this kind is named, and "that one evening will not change" is said in simpler words
  ask: (q, ...more) =>
    more.length === 0
      ? `“${q}” is a must-have that can't be changed quickly. Ask the employer whether it is fixed before you spend time on the application.`
      : `${named([q, ...more])} are must-haves that can't be changed quickly. Ask the employer whether they are fixed before you spend time on the application.`,
  sharpen: (q) => `“${q}” is met only in part. If there is more to say than your CV says, add one line that says it. Write only what is true.`,
  state: (q) => `The check could not judge “${q}”. If you have it, say so in plain words on your CV. Write only what is true.`,
  missing: (q) => `Your CV does not show “${q}”. If you have done it, add a line that says where. If you have not, do not write that you have.`,
  none: () => "None of this ad’s must-haves was found on your CV. If you do have some, your CV does not say so yet: add them. If you do not, an ad where you meet more is likely a better use of today.",
};

export const JUNIOR_YEARS = (years: number) =>
  `The ad calls this a beginner’s job and also asks for ${years} years of experience. The ad contradicts itself there, not you. You can ask the employer which of the two they mean.`;
