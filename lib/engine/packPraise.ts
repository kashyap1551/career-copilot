import { normalizeText } from "./text";

// CR-38 (check P12): praise and trait words, English and German. A FIXED list: the words of the CR-38 prompt, each with its own forms (endings, the
// adverb, the plural). Another word of the same root is another word: "reliable" on a CV line does not allow "reliability". Pure code: no AI, no network.
// STATED LIMITS: praise in other words ("dedicated", "enthusiastic", "engagiert", "sorgfältig", "showing great skill") passes; the list does not read.

const german = (stem: string) => ["", "e", "en", "er", "es", "em"].map((end) => `${stem}${end}`);

export const PACK_PRAISE: string[][] = [
  ["strong", "stronger", "strongest", "strongly"],
  ["excellent", "excellently"],
  ["outstanding"],
  ["proven"],
  ["reliable", "reliably"],
  ["reliability"],
  ["attention to detail"],
  ["detail oriented"],
  ["motivated"],
  ["motivation"], // both languages
  ["passionate", "passionately"],
  ["fast learner", "fast learners"],
  ["hard working", "hardworking"],
  german("stark"),
  german("hervorragend"),
  german("ausgezeichnet"),
  german("zuverlässig"),
  ["zuverlässigkeit"],
  ["liebe zum detail"],
  german("motiviert"),
  german("leidenschaftlich"),
  [...german("belastbar"), "belastbarkeit"],
];

// Lower case, every kind of hyphen read as a space ("detail‑oriented" is "detail oriented"), one space between words.
const plain = (text: string) => normalizeText(text).replace(/-/g, " ").replace(/\s+/g, " ");
const patterns = PACK_PRAISE.map((forms) => forms.map((form) => ({ form, re: new RegExp(`(?<![\\p{L}\\p{N}])${form}(?![\\p{L}\\p{N}])`, "u") })));

// The first praise or trait word of the text that none of the sources has (in any of that word's own forms), or null.
export function findPraise(text: string, sources: string[]): string | null {
  const own = plain(text);
  const theirs = plain(sources.join("\n"));
  for (const word of patterns) {
    const said = word.find((f) => f.re.test(own));
    if (said && !word.some((f) => f.re.test(theirs))) return said.form;
  }
  return null;
}
