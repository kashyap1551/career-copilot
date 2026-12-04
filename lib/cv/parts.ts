import { MAX_SKILLS } from "../engine/fromCv";
import { MAX_CV_LINES } from "./limits";

// EC-7 (docs/PLAN-EVERY-CV.md): a long CV is read in parts of WHOLE lines, because one reading of a CV that names very many skills can fail or stop
// early without saying so. Pure code: no AI, no network. The CV reader, its instructions and its schema are not changed by this.
//
// FIRST VALUES, to tune from real readings (the owner decided them 2026-12-03). All the numbers of the split are here, in one place.
export const MAX_ITEMS_PER_PART = 30; // the estimated skills of one part
export const MAX_PART_CHARS = 6_000; // the characters of one part (half of the whole CV limit)
export const MAX_PARTS = 10; // a CV that would need more parts is not read at all (EC-7c)
export const PART_GAP_MS = 25_000; // the wait between two parts on the page, for the AI service's allowance of tokens a minute
const LIST_MIN_PIECES = 6; // a list-like line has at least this many comma pieces
const LIST_MAX_AVG_PIECE_CHARS = 35; // ...whose average length is at most this
const LIST_MAX_DIGIT_PIECES = 1; // ...of which at most this many hold a digit (grants and posts hold years and amounts)
const PLAIN_LINE_ESTIMATE = 0.5; // the estimated skills of a line that is not list-like
const HEADING_MAX_CHARS = 60; // a heading-like line is at most this long
const MAX_HEADINGS_MOVED = 3; // how many heading-like lines at the end of a part move on with the next line

// The version of the split RULES. Bump it whenever a split rule changes in code without a number changing: what counts as a comma piece, a list
// line or a heading, or how a part is closed. A saved reading made under the old rule is then not used again.
export const SPLIT_RULES_VERSION = "1";

// Every number that changes how a CV is read in parts, and the version of the rules, for the fingerprint of the baseline run and its saved readings (EC-7c): a reading made with
// other numbers is not used again. PART_GAP_MS is not here: a wait changes no reading.
export const SPLIT_SETTINGS = {
  maxItemsPerPart: MAX_ITEMS_PER_PART,
  maxPartChars: MAX_PART_CHARS,
  maxParts: MAX_PARTS,
  listMinPieces: LIST_MIN_PIECES,
  listMaxAvgPieceChars: LIST_MAX_AVG_PIECE_CHARS,
  listMaxDigitPieces: LIST_MAX_DIGIT_PIECES,
  plainLineEstimate: PLAIN_LINE_ESTIMATE,
  headingMaxChars: HEADING_MAX_CHARS,
  maxHeadingsMoved: MAX_HEADINGS_MOVED,
  maxSkills: MAX_SKILLS,
  splitRulesVersion: SPLIT_RULES_VERSION,
};

const PAIRS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

// The pieces of a line between the commas that are outside a pair of brackets; trimmed, empty ones left out. A bracket with no partner protects nothing.
// A comma between two digits is a thousands separator ("85,000") and does not cut.
export function commaPieces(line: string): string[] {
  const inside = new Set<number>();
  const open: number[] = [];
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "(" || c === "[" || c === "{") open.push(i);
    else if (c in PAIRS) {
      let j = open.length - 1;
      while (j >= 0 && line[open[j]] !== PAIRS[c]) j--;
      if (j < 0) continue;
      for (let k = open[j]; k <= i; k++) inside.add(k);
      open.length = j;
    }
  }
  const pieces: string[] = [];
  let start = 0;
  for (let i = 0; i <= line.length; i++) {
    if (i < line.length && (line[i] !== "," || inside.has(i) || (/\d/.test(line[i - 1] ?? "") && /\d/.test(line[i + 1] ?? "")))) continue;
    const piece = line.slice(start, i).trim();
    if (piece !== "") pieces.push(piece);
    start = i + 1;
  }
  return pieces;
}

// A line that looks like a list of skills: many short comma pieces, few of them with a digit, and no sentence end inside. A publication line has
// sentence ends and a grant line has years and amounts, so they are not.
export function isListLike(line: string): boolean {
  const pieces = commaPieces(line);
  if (pieces.length < LIST_MIN_PIECES || line.includes(". ") || pieces.filter((p) => /\d/.test(p)).length > LIST_MAX_DIGIT_PIECES) return false;
  return pieces.reduce((n, p) => n + p.length, 0) / pieces.length <= LIST_MAX_AVG_PIECE_CHARS;
}

// How many skills a line is expected to give.
export const lineEstimate = (line: string): number => (isListLike(line) ? commaPieces(line).length : PLAIN_LINE_ESTIMATE);

// A line that looks like a heading: no comma, short, and followed by a longer line.
function isHeadingLike(lines: string[], i: number): boolean {
  const next = lines[i + 1];
  return next !== undefined && !lines[i].includes(",") && lines[i].length <= HEADING_MAX_CHARS && next.length > lines[i].length;
}

export type CvPart = { firstLine: number; lines: string[] }; // firstLine: the page's own number of the part's first line (from 1)

// Cuts the numbered lines into parts of whole lines, in order; nothing is left out or changed. A part closes before the next line would push it over
// MAX_ITEMS_PER_PART or MAX_PART_CHARS. Heading-like lines at its end move on with that line. A line that alone is over a limit makes its own part.
export function splitIntoParts(lines: string[]): CvPart[] {
  const parts: CvPart[] = [];
  const part = (from: number, to: number) => ({ firstLine: from + 1, lines: lines.slice(from, to) });
  const items = (from: number, to: number) => lines.slice(from, to).reduce((n, l) => n + lineEstimate(l), 0);
  const chars = (from: number, to: number) => lines.slice(from, to).reduce((n, l) => n + l.length, 0);
  let start = 0; // the first line of the open part
  for (let i = 1; i < lines.length; i++) {
    if (items(start, i + 1) <= MAX_ITEMS_PER_PART && chars(start, i + 1) <= MAX_PART_CHARS) continue;
    let cut = i;
    while (cut > start && i - cut < MAX_HEADINGS_MOVED && isHeadingLike(lines, cut - 1)) cut--;
    if (cut === start) continue; // the open part is only headings: they stay with this line
    parts.push(part(start, cut));
    start = cut;
  }
  if (lines.length > 0) parts.push(part(start, lines.length));
  return parts;
}

// The first line number a request to /api/cv names: 1 when it names none. null when it is not usable (not a whole number from 1, or the last line
// would be past the most lines a CV can have here).
export function firstLineOf(body: unknown, count: number): number | null {
  const raw = (body as { firstLine?: unknown } | null)?.firstLine;
  if (raw === undefined) return 1;
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 1 || raw + count - 1 > MAX_CV_LINES) return null;
  return raw;
}

// The list-like lines from which no skill was taken (EC-7), as the page's line numbers. A line whose skills were returned but cut by the cap counts
// as taken: there only the cap message speaks (EC-7c). Lines from `unreadFrom` on were not read at all: they have their own message.
export function uncitedListLines(lines: string[], skills: { line: number }[], unreadFrom?: number, removed: { line: number; why: string }[] = []): number[] {
  const cited = new Set([...skills, ...removed.filter((r) => r.why === "too-many")].map((s) => s.line));
  return lines.flatMap((l, i) => {
    const n = i + 1;
    return (unreadFrom === undefined || n < unreadFrom) && !cited.has(n) && isListLike(l) ? [n] : [];
  });
}
