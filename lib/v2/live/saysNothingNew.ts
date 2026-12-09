// CR-81 (1): under a requirement the page showed the CV line and then the AI's reason, and the reason often said the same again ("L3: Wrote SQL queries to reconcile order data" and "You wrote SQL queries to
// reconcile order data."). Plain code decides when a reason adds nothing: every word of it, but the little words below, is a word of the CV lines it cites (a plural counts as its singular; numbers count as
// words, so another year is news). It never hides a reason that has a word of its own, and it only looks at a reason when there is a cited line to repeat.
const LITTLE = new Set(["a", "an", "the", "you", "your", "to", "in", "of", "for", "from", "and", "at", "on", "with", "by", "as", "it", "is", "are", "was", "were", "be", "been", "has", "have", "had"]);

const wordsOf = (text: string): string[] =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w !== "" && !LITTLE.has(w))
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));

export function saysNothingNew(reason: string, lines: { text: string }[]): boolean {
  if (lines.length === 0) return false;
  const known = new Set(lines.flatMap((l) => wordsOf(l.text)));
  const mine = wordsOf(reason);
  return mine.length > 0 && mine.every((w) => known.has(w));
}
