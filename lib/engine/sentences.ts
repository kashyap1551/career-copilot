import type { Requirement } from "./types";

// EC-9a (D-S1 option A, docs/DECISIONS.md 2026-11-30): ONE AD SENTENCE, ONE ANSWER. The ad reader sometimes makes several requirements out of one ad
// sentence (the same words each time). Plain code joins them again. Pure: no AI, no network, no profile, no screen.
//
//  - A SENTENCE is the requirements of ONE ad reading whose words (the quote, trimmed, every run of spaces made one) are the same. Different words are
//    never joined, even when the skills are the same. A requirement alone is a sentence of one and nothing changes for it.
//  - A sentence is a MUST if any of its pieces is a must.
//  - An "or" sentence has a stand-alone "or" or "oder" (any letter case), or "and/or", or "und/oder" (EC-9d: the German twin, same rule), in its words,
//    and no stand-alone "and" or "und" outside "and/or" and "und/oder".
//    Every other sentence is an "all" sentence, which includes a mixed one ("Excel or SQL and Python"): the safe side, it can only under-claim.
//    (Limit: English and German only.)
//  - What a sentence is, once its pieces are judged (`groupVerdict`):
//      "all": met when every piece is met; if no piece is failing (partly or none) but one is not judged yet: not judged; otherwise none when no piece
//             is met or partly, else partly.
//      "or":  met when any piece is met; otherwise not judged if any piece is not judged; otherwise partly if any piece is partly; otherwise none.
//    A partly counts as missing in the level (rule R2); a sentence that is not judged is out of the counts and says "At best" in the label (R7).

export type PieceVerdict = "met" | "partly" | "none" | "notJudged";
export type SentenceKind = "or" | "all";

// The ad's words, trimmed, with every run of white space made one space. Nothing else changes (case and punctuation stay).
export const squeezeWords = (quote: string): string => quote.trim().replace(/\s+/g, " ");

// A word of its own: not part of a longer word ("for", "operator", "Sandwich").
const stand = (word: string) => new RegExp(`(?<![\\p{L}\\p{N}])${word}(?![\\p{L}\\p{N}])`, "iu");
const OR_WORDS = stand("(?:or|oder)");
const AND_WORDS = stand("(?:and|und)");
const AND_OR = /(?<![\p{L}\p{N}])(?:and\/or|und\/oder)(?![\p{L}\p{N}])/giu;

export function sentenceKind(words: string): SentenceKind {
  const hasAndOr = new RegExp(AND_OR.source, "iu").test(words);
  const rest = words.replace(AND_OR, " ");
  const hasOr = OR_WORDS.test(rest) || hasAndOr;
  return hasOr && !AND_WORDS.test(rest) ? "or" : "all";
}

export type SentenceGroup = {
  words: string; // the shared words, trimmed and squeezed
  kind: SentenceKind;
  importance: "must" | "nice"; // must when any piece is a must
  indexes: number[]; // the places of the pieces in the list given, ascending
};

// Every requirement belongs to exactly one group; the groups come in the order of their first piece.
export function sentenceGroups(requirements: Requirement[]): SentenceGroup[] {
  const byWords = new Map<string, SentenceGroup>();
  requirements.forEach((r, i) => {
    const words = squeezeWords(r.quote);
    const found = byWords.get(words);
    if (found) {
      found.indexes.push(i);
      if (r.importance === "must") found.importance = "must";
      return;
    }
    byWords.set(words, { words, kind: sentenceKind(words), importance: r.importance, indexes: [i] });
  });
  return [...byWords.values()];
}

export function groupVerdict(kind: SentenceKind, pieces: PieceVerdict[]): PieceVerdict {
  const has = (v: PieceVerdict) => pieces.includes(v);
  if (kind === "or") {
    if (has("met")) return "met";
    if (has("notJudged")) return "notJudged";
    return has("partly") ? "partly" : "none";
  }
  if (pieces.every((v) => v === "met")) return "met";
  const failing = has("partly") || has("none");
  if (!failing) return "notJudged"; // every piece is met or not judged, and at least one is not judged
  return has("met") || has("partly") ? "partly" : "none";
}

// EC-9b: the sentences of two or more requirements, by place in the ad reading ("Q<n>", n from 1), for the eval's reports (needs no answers).
export function joinedSentences(requirements: Requirement[]): { ids: string[]; words: string; kind: SentenceKind; importance: "must" | "nice" }[] {
  return sentenceGroups(requirements)
    .filter((g) => g.indexes.length > 1)
    .map((g) => ({ ids: g.indexes.map((i) => `Q${i + 1}`), words: g.words, kind: g.kind, importance: g.importance }));
}
