import { numberLines } from "../cv/numberLines";

// CR-44 part E (docs/V2-PRD.md section 4.1): the CV text as LOGICAL lines. A PDF wraps a long line over several lines, and the v1 reader then cited the
// neighbouring line. Here pure code joins what was wrapped and keeps apart what is separate (bullets, headings, "Label:" lines, lines that start with a
// year). Nothing is dropped or reworded; a lost bracket is only NOTED (the PDF text layer may not have it). No AI, no network.

export type LogicalLine = { id: string; text: string; from: number[] };
export type LineNote = { id: string; kind: "lost-opening-bracket" | "lost-closing-bracket" };
export type LogicalLines = { lines: LogicalLine[]; notes: LineNote[] };

const HEADINGS = new Set([
  "profile", "summary", "about", "about me", "experience", "work experience", "professional experience", "education", "skills", "languages", "projects", "product work",
  "writing", "certifications", "interests", "publications", "volunteering", "awards", "courses", "profil", "berufserfahrung", "ausbildung", "kenntnisse", "sprachen", "projekte",
]);
// A line that ends with one of these is not finished, even when the next line starts with a capital.
const DANGLING = new Set(["and", "or", "of", "with", "to", "the", "a", "an", "in", "on", "at", "for", "by", "as", "from", "into", "und", "oder", "mit", "für", "von", "im", "zu", "der", "die", "das", "ein", "eine", "&"]);

const BULLET = /^([•·▪◦‣*–—]|-\s)/;
const LABEL = /^[\p{Lu}][\p{L}\p{N} &/-]{1,28}:\s/u;
const YEAR = /^(19|20)\d{2}\b/;
const TERMINAL = /[.!?]$/;

function isHeading(line: string): boolean {
  const bare = line.toLowerCase().replace(/[:\s]+$/, "");
  if (HEADINGS.has(bare)) return true;
  return line === line.toUpperCase() && /\p{L}/u.test(line) && line.split(/\s+/).length <= 4;
}

// Does `next` continue `line` (the PDF wrapped between them)?
function continues(line: string, next: string): boolean {
  if (isHeading(line) || isHeading(next) || BULLET.test(next) || LABEL.test(next) || YEAR.test(next)) return false;
  if (TERMINAL.test(line)) return false;
  const last = line.split(/\s+/).pop()!.toLowerCase().replace(/[,;:]+$/, "");
  const small = /^\p{Ll}/u.test(next);
  if (small) return true;
  // a list that the PDF broke in the middle: the line already holds a list (two commas or more) and the next one goes on with "item,"
  if ((line.match(/,/g) ?? []).length >= 2 && /^[\p{L}\p{N}.+#/-]+,/u.test(next)) return true;
  if (/[,;]$/.test(line) || /[\p{L}]-$/u.test(line)) return true;
  return DANGLING.has(last);
}

export function logicalLines(text: string): LogicalLines {
  const physical = numberLines(text);
  const lines: LogicalLine[] = [];
  physical.forEach((line, i) => {
    const previous = lines[lines.length - 1];
    if (previous && continues(previous.text, line)) {
      const hyphen = /[\p{L}]-$/u.test(previous.text) && /^\p{Ll}/u.test(line);
      previous.text = hyphen ? `${previous.text}${line}` : `${previous.text} ${line}`;
      previous.from.push(i + 1);
    } else {
      lines.push({ id: "", text: line, from: [i + 1] });
    }
  });
  lines.forEach((l, i) => (l.id = `L${i + 1}`));
  const notes: LineNote[] = [];
  for (const l of lines) {
    const open = (l.text.match(/\(/g) ?? []).length;
    const close = (l.text.match(/\)/g) ?? []).length;
    if (close > open) notes.push({ id: l.id, kind: "lost-opening-bracket" });
    else if (open > close) notes.push({ id: l.id, kind: "lost-closing-bracket" });
  }
  return { lines, notes };
}

// How the lines are shown to the AI: "L12: text".
export const formatLogical = (lines: LogicalLine[]): string => lines.map((l) => `${l.id}: ${l.text}`).join("\n");
