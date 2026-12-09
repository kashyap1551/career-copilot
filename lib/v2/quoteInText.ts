import { normalizeText } from "../engine/text";

// CR-44 part E (docs/V2-PRD.md section 4.2 and 4.3): is the quote the AI gave really in the ad, or in the CV line it cites? Both sides are normalised (the
// project's normalizeText: capitals, spaces, curly quotes, dashes) and then stripped of brackets, colons, commas, stops and the like, which a PDF can lose.
// A quote may have gaps marked with an ellipsis; every part must be found, in order. A quote of fewer than 3 letters or digits is never in. Pure code.

const MIN_CHARS = 3;
export const stripForQuote = (s: string) =>
  normalizeText(s)
    .replace(/[^\p{L}\p{N}\s]/gu, " ") // everything that is not a letter, a digit or a space
    .replace(/\s+/g, " ")
    .trim();

export function quoteInText(quote: string, text: string): boolean {
  const haystack = ` ${stripForQuote(text)} `;
  const parts = quote.split(/…|\.\.\./).map(stripForQuote).filter((p) => p !== "");
  if (parts.length === 0) return false;
  let from = 0;
  for (const part of parts) {
    if (part.replace(/\s/g, "").length < MIN_CHARS) return false;
    const at = haystack.indexOf(` ${part} `, from);
    if (at < 0) return false;
    from = at + part.length + 1;
  }
  return true;
}

// CR-75 B: a quote that differs from the cited CV line only by a small misspelling (a CV read from a PDF can carry "Mircosoft Excel"; the AI understands it and often writes the corrected spelling in its quote).
// Tried only when quoteInText has failed, and nothing else gets looser. It returns the span of the CV LINE ITSELF that the quote matches, never the quote: what the visitor sees stays the CV's own words, and
// the zero-tolerance check (lib/v2/check.ts) runs again on that span. The rules, all of which must hold:
//  - the same number of words after stripForQuote, in the same order; a quote with ellipsis parts has each part found on its own, in order, as quoteInText does;
//  - at least 3 words in all, or one word of 6 letters or more;
//  - at least half of the words exact (a quote of one word has no other word to be exact, so it may differ in that one);
//  - a differing word is within 1 edit of its pair, or 2 when both words have 8 letters or more; two neighbouring letters swapped count as 1 (the optimal string alignment distance); it keeps its first letter;
//    a number, and a word of 3 letters or fewer, must match exactly ("C#" is not "C++", "2019" is not "2018", "SQL" is not "SQLite").
const SOME_LETTERS = 6;
const SOME_WORDS = 3;

// the number of edits (a letter added, dropped or changed, or two neighbouring letters swapped) between two words, or more than `most` if there are more
function edits(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// can the two words be the same word, spelt differently? (equal words: yes)
function sameWord(quoted: string, written: string): boolean {
  if (quoted === written) return true;
  if (/\d/.test(quoted) || /\d/.test(written)) return false;
  if (quoted.length <= 3 || written.length <= 3) return false;
  if (quoted[0] !== written[0]) return false;
  return edits(quoted, written, 2) <= (quoted.length >= 8 && written.length >= 8 ? 2 : 1);
}

type Written = { word: string; from: number; to: number }; // a word of the line, and where its text starts and ends in the line

function wordsOf(line: string): Written[] {
  const out: Written[] = [];
  for (const token of line.matchAll(/\S+/g)) {
    for (const word of stripForQuote(token[0]).split(" ").filter((w) => w !== "")) out.push({ word, from: token.index, to: token.index + token[0].length });
  }
  return out;
}

export function quoteNearText(quote: string, line: string): string | null {
  const parts = quote.split(/…|\.\.\./).map((p) => stripForQuote(p).split(" ").filter((w) => w !== "")).filter((p) => p.length > 0);
  if (parts.length === 0) return null;
  const all = parts.flat();
  if (all.length < SOME_WORDS && !all.some((w) => w.length >= SOME_LETTERS)) return null;
  const written = wordsOf(line);
  const spans: string[] = [];
  let differing = 0;
  let from = 0;
  for (const part of parts) {
    let best: { at: number; wrong: number } | null = null;
    for (let at = from; at + part.length <= written.length; at++) {
      let wrong = 0;
      let fits = true;
      for (let i = 0; i < part.length && fits; i++) {
        const w = written[at + i].word;
        if (w !== part[i]) {
          wrong += 1;
          fits = sameWord(part[i], w);
        }
      }
      if (fits && (best === null || wrong < best.wrong)) best = { at, wrong };
    }
    if (best === null) return null;
    differing += best.wrong;
    from = best.at + part.length;
    const cut = line.slice(written[best.at].from, written[best.at + part.length - 1].to);
    spans.push(cut.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""));
  }
  if (differing > Math.max(1, Math.floor(all.length / 2))) return null;
  return spans.join(" … ");
}
