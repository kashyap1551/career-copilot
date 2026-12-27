// CR-132 (part 5, finding F9): an ad that calls a job a beginner's job and also asks for years of experience. Plain code over the job's title and the ad's own words. A word list, not a
// proof: a title it does not know says nothing, which is the safe side.

import type { LiveRow } from "./pipeline";

const BEGINNER = /(?<![\p{L}])(junior|entry[- ]level|trainee|graduate|berufseinsteiger(in)?|berufsanfänger(in)?|einsteiger(in)?|absolvent(in|en)?)(?![\p{L}])/iu;
const WORDS: Record<string, number> = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10 };
const NUMBER = String.raw`(\d{1,2}|${Object.keys(WORDS).join("|")})`;
// "5 years", "3+ years", "three to five years", "4-6 years", "5 bis 7 Jahre": the first number is the least that is asked
const YEARS = new RegExp(String.raw`(?<![\p{L}\d])${NUMBER}\s*\+?\s*(?:(?:-|–|to|bis|or|oder)\s*(?:\d{1,2}|${Object.keys(WORDS).join("|")})\s*)?(?:years?|jahre[n]?)(?![\p{L}])`, "iu");

export function juniorYears(title: string | null, rows: LiveRow[]): number | null {
  if (!title || !BEGINNER.test(title)) return null;
  for (const r of rows) {
    if (r.group !== "must" || r.type !== "experience") continue;
    const found = YEARS.exec(r.quote);
    if (!found) continue;
    const years = WORDS[found[1].toLowerCase()] ?? Number(found[1]);
    if (years >= 3) return years;
  }
  return null;
}
