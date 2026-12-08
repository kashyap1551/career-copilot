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
