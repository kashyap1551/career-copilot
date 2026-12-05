import { normalizeText } from "./text";

// CR-38: the eval's pass line 7, fixed before the run: an answer point "only repeats" its CV line when, ignoring case, punctuation and a leading "You",
// "Du" or "Sie", every word of it is on the line it cites. It is a measure of the eval, not a check: nothing is dropped for it. It says nothing of the
// opposite: a point with one new word can still say no more than its line. Pure code.

const wordsOf = (text: string): string[] => normalizeText(text).match(/[\p{L}\p{N}]+/gu) ?? [];

export function repeatsItsLine(point: string, line: string): boolean {
  const words = wordsOf(point);
  if (["you", "du", "sie"].includes(words[0] ?? "")) words.shift();
  const onLine = new Set(wordsOf(line));
  return words.every((w) => onLine.has(w));
}
