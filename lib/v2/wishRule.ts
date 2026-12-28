import { quoteInText } from "./quoteInText";
import type { Group } from "./verdict";

// CR-70 B3: a requirement whose own line says it is a wish is not a must-have. Code lists it with the nice-to-haves; what the AI is asked does not change. Pure: no AI, no network. The ad is cut into its
// lines and each line into sentences; for the sentences that hold the quote, code finds the part the wish words speak of. It moves a requirement only when it is sure: the quote must lie in that part in
// EVERY sentence that holds it, and a part that says "must", "required" or "at least" is never moved. When in doubt the AI's "must" stays, because moving a real must-have would make the fit look better
// than it is. A heading above a list ("Nice to have:" on its own line) is not read: only the requirement's own line counts. The words were written from the round's examples and are not measured.

// words that speak of what FOLLOWS them: "We are particularly interested in …", "Ideally …", "Nice to have: …"
const LEADING = [
  /\b(?:particularly|especially) (?:interested in|keen (?:on|to))\b/i,
  /\bideally\b(?=\s*,?\s*[\p{L}\p{N}])/iu,
  /\bpreferably\b(?=\s*,?\s*[\p{L}\p{N}])/iu,
  /\bnice[- ]to[- ]haves?\s*:/i,
  /\bbonus(?: points)?\s*(?::|\bif\b|\bfor\b)/i,
  /\bplus\s*(?::|\bif\b)/i,
  /\bpreferred(?: (?:qualifications|skills|experience))?\s*:/i,
  /^\W*(?:preferred|desired) (?:qualifications|skills|experience)\b/i,
  /\bidealerweise\b/i,
  /\bvon vorteil\s*:/i,
];

// words that speak of what stands BEFORE them: "… is a plus", "… (preferred)"
const END = String.raw`(?=\s*(?:$|[.,;:!)\]]|but\b))`;
const TRAILING = [
  new RegExp(String.raw`\b(?:is|are|be|as|considered) an? (?:\w+ )?(?:plus|bonus|advantage)\b`, "i"),
  new RegExp(String.raw`\ba (?:(?:big|real|strong|definite|distinct|huge) )?(?:plus|bonus)\b${END}`, "i"),
  /\bbonus points\b/i,
  /\bnice[- ]to[- ]haves?\b/i,
  /\b(?:is|are|be|also|strongly|highly) (?:preferred|desirable|desired|advantageous|beneficial)\b/i,
  new RegExp(String.raw`\b(?:preferred|desirable|ideally|preferably)\b${END}`, "i"),
  /\bvon vorteil\b/i,
  /\bwünschenswert\b/i,
  /\bein plus\b/i,
  /\bgerne? gesehen\b/i,
];

const NOT_FIRM = /\b(?:not|no) (?:a |an )?(?:strictly )?(?:required|requirement|essential|mandatory|necessary|must(?:[- ]have)?)\b|\bnicht (?:zwingend(?: erforderlich)?|erforderlich)\b/gi;
const FIRM = /\bmust\b|\brequired\b|\brequires?\b|\bessential\b|\bmandatory\b|\bat least\b|\bminimum\b|\bzwingend\b|\berforderlich\b|\bmindestens\b/i;
const firm = (part: string) => FIRM.test(part.replace(NOT_FIRM, " "));

// what may stand before a leading word, or around a trailing one, without being a requirement of its own
const FILLER = /^(?:\W|we(?:'re|’re| are| would be)?|you(?:'re|’re| are| will| have)?|and|but|also|it|is|are|would|be|this|candidates?|applicants?|not|required|wir|sind)*$/i;

const DOT = "․"; // a stop that does not end a sentence, put aside while the line is cut
export const sentences = (adText: string): string[] =>
  adText.split(/\n+/).flatMap((line) =>
    line
      .replace(/\b(?:e\.g|i\.e|z\.B|d\.h|etc|vs|approx|incl|bzw|ca)\./gi, (found) => found.replaceAll(".", DOT))
      .split(/;|(?<=[.!?])\s+/)
      .map((s) => s.replaceAll(DOT, ".").trim())
      .filter((s) => s !== ""),
  );

// the pieces of a sentence between its commas and spaced dashes, with where each starts and ends
function pieces(sentence: string): { from: number; to: number }[] {
  const cuts = [...sentence.matchAll(/,|\s[-–—]\s/g)];
  return [0, ...cuts.map((c) => c.index + c[0].length)].map((from, i) => ({ from, to: cuts[i]?.index ?? sentence.length }));
}

function inWishPart(quote: string, sentence: string): boolean {
  const parts = pieces(sentence);
  const pieceAt = (at: number) => parts.findLastIndex((p) => p.from <= at);
  const holds = (from: number, to: number) => {
    const part = sentence.slice(from, to);
    return quoteInText(quote, part) && !firm(part);
  };

  const leading = LEADING.some((words) => {
    const found = words.exec(sentence);
    if (!found) return false;
    const i = pieceAt(found.index);
    const from = FILLER.test(sentence.slice(parts[i].from, found.index)) ? parts[i].from : found.index;
    // said at the start, it speaks of the whole sentence; said later, only of its own piece ("…, ideally in a spreadsheet")
    return holds(from, i === 0 ? sentence.length : parts[i].to);
  });
  if (leading) return true;

  return TRAILING.some((words) => {
    const found = words.exec(sentence);
    if (!found) return false;
    const i = pieceAt(found.index);
    const { from, to } = parts[i];
    const rest = sentence.slice(from, found.index) + sentence.slice(Math.min(to, found.index + found[0].length), to);
    if (FILLER.test(rest)) return holds(0, sentence.length); // the words stand alone after a comma: they speak of all before them
    if (holds(from, to)) return true;
    // a list that ends in the words ("milk, cold brew or filter coffee is a plus"), quoted as one requirement
    return /\b(?:or|and|oder|und)\b/i.test(sentence.slice(from, found.index)) && words.test(quote) && holds(0, sentence.length);
  });
}

export function groupByWish(group: Group, quote: string, adText: string): Group {
  if (group !== "must") return group;
  const holding = sentences(adText).filter((s) => quoteInText(quote, s));
  return holding.length > 0 && holding.every((s) => inWishPart(quote, s)) ? "nice" : group;
}
