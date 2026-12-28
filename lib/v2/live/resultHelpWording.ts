// CR-132 (part 5): which CV a result is about, and what the words of a result mean. DRAFT: the owner has not seen these words (docs/WORDS-TO-APPROVE-1227.md, N9 to N15).
// The counts in WORDS_LINES are the thresholds of lib/v2/verdict.ts (85, 65 and 40 in 100, and three judged); tests/cr132/result.test.ts keeps the two together.

const MAX_FIRST = 60;
export const CV_CHECKED = (file: string | null, first: string) => {
  const begins = `“${first.length > MAX_FIRST ? `${first.slice(0, MAX_FIRST)}…` : first}”`;
  return file ? `CV checked: ${file}, which begins ${begins}.` : `CV checked: the text that begins ${begins}.`;
};

// CR-148: DRAFT sentence (docs/WORDS-TO-APPROVE-1229.md): the numbers before a CV's lines, explained with the first one on the page
export const LINE_KEY = (id: string) => `“${id}” means line ${id.replace(/^L/, "")} of your CV, as this check read it.`;

export const WORDS_TITLE = "What the words mean";
export const WORDS_LINES = [
  "Must-have: the ad says you need it. Nice to have: the ad calls it a plus. Task: something you would do in the job.",
  "Strong: at least 17 in 20 of the judged must-haves are met. Good: at least 13 in 20. Stretch: at least 8 in 20. Long shot: fewer. A partly met one counts as half.",
  "A missing must-have language, place or working time also means Long shot.",
  "Not enough to judge: fewer than 3 requirements could be judged, or fewer than half of the must-haves.",
];
