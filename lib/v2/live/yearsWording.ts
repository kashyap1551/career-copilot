// CR-140: DRAFT sentence (docs/WORDS-TO-APPROVE-1228.md, W1). Both numbers stand in the quoted words of the ad and of the CV.
export const YEARS_GAP = (asked: string, shown: string) => `The ad asks for ${asked}, your CV shows ${shown}.`;
// CR-145: DRAFT sentence (W31). The CV states no number: the months between its jobs' dates are counted, and the row shows those dates.
export const YEARS_FROM_DATES = (asked: string, periods: string, length: string) => `The ad asks for ${asked}. Your CV shows ${periods}: ${length}, counted from these dates.`;
// CR-148: DRAFT sentence (docs/WORDS-TO-APPROVE-1229.md): said after the sentence above, only when the counted jobs overlap
export const YEARS_SHARED = "Months that two jobs share count once.";
const many = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const YEARS_LENGTH = (months: number) => [...(months >= 12 ? [many(Math.floor(months / 12), "year")] : []), ...(months % 12 > 0 || months === 0 ? [many(months % 12, "month")] : [])].join(" ");
