// CR-150, the second walk: DRAFT words (docs/WORDS-TO-APPROVE-1229.md). Nobody has approved them.

export const CLOSE_NOTE = "These lines use words the ad uses to describe the work. This check does not count them as proof of anything. If the work is similar, keep them near the top of their job.";
// the third look: said under the headline, beside the count it speaks of
export const LEVEL_COUNTED = (quotes: string) => `Counted as met, although the CV line does not say how well: ${quotes}.`;
export const QUALITIES_UNCOUNTED = "They are not counted in the numbers above.";
// the third look, finished: beside the status word, and under a trait whose words name a piece of work
export const LEVEL_NOT_STATED = "level not stated";
export const TRAIT_WORK = "These lines show the work it names, not how well you did it:";
// the fourth look: words only, no status and no count moves
export const EDUCATION_DONE = "If you have finished it and your CV does not list it, add it with the year.";
export const LEVEL_READ = (quote: string, level: string) => `“${quote}” names no level from A1 to C2, so this check read it as ${level}. Ask the employer whether yours is enough.`;
export const SETTLE_YOURSELF = "Your CV cannot settle this. Check it yourself against the ad.";
