import { numberLines } from "../cv/numberLines";

// CR-44 part E (docs/V2-PRD.md section 4.1): the CV text as LOGICAL lines. A PDF wraps a long line over several lines, and the v1 reader then cited the
// neighbouring line. Here pure code joins what was wrapped and keeps apart what is separate (bullets, headings, "Label:" lines, lines that start with a
// year). Nothing is dropped or reworded; a lost bracket is only NOTED (the PDF text layer may not have it). No AI, no network.

export type LogicalLine = { id: string; text: string; from: number[] };
export type LineNote = { id: string; kind: "lost-opening-bracket" | "lost-closing-bracket" };
export type LogicalLines = { lines: LogicalLine[]; notes: LineNote[] };

const HEADINGS = new Set([
  "profile", "summary", "about", "about me", "experience", "work experience", "professional experience", "education", "skills", "languages", "projects", "product work",
  "writing", "tools", "tech stack", "core skills", "competencies", "skills and tools", "technical skills", "key skills", "it-kenntnisse", "edv-kenntnisse", "fähigkeiten", "certifications", "interests", "publications", "volunteering", "awards", "courses", "profil", "berufserfahrung", "ausbildung", "kenntnisse", "sprachen", "projekte",
]);
// A line that ends with one of these is not finished, even when the next line starts with a capital.
const DANGLING = new Set(["and", "or", "of", "with", "to", "the", "a", "an", "in", "on", "at", "for", "by", "as", "from", "into", "und", "oder", "mit", "für", "von", "im", "zu", "der", "die", "das", "ein", "eine", "&"]);

const BULLET = /^([•·▪◦‣*–—]|-\s)/;
const LABEL = /^[\p{Lu}][\p{L}\p{N} &/-]{1,28}:\s/u;
const YEAR = /^(19|20)\d{2}\b/;
const TERMINAL = /[.!?]$/;
// CR-115: a line that starts a new role: it begins with a capital and ends with a span of years ("Deputy Manager, Greenfield Grocers, 2014 - 2017", "Teamleiter, Muster GmbH, 03/2014 - heute", "Analyst, Example Ltd, 2021 - Present").
const SPAN_END = /(?:19|20)\d{2}\s*[-–—]\s*(?:(?:\d{1,2}[/.]|\p{L}{3,9}\.?\s+)?(?:19|20)\d{2}|present|current|now|today|heute|aktuell|gegenwart|jetzt)\)?\s*$/iu;
const startsRole = (line: string) => /^\p{Lu}/u.test(line) && SPAN_END.test(line);

export function isHeading(line: string): boolean {
  const bare = line.toLowerCase().replace(/[:\s]+$/, "");
  if (HEADINGS.has(bare)) return true;
  return line === line.toUpperCase() && /\p{L}/u.test(line) && line.split(/\s+/).length <= 4;
}

// CR-146: a line that begins with a verb of doing starts a duty of its own, however full the line above it is. Past tense, and a few "-ing" forms that are not also names of things ("Marketing" is not one).
// A list, not grammar: a verb that is not on it behaves as before. Capital first letter only, and a word must follow.
const DUTY_VERBS = (
  "achieved administered advised analysed analyzed answered arranged assembled assisted audited booked built calculated cared carried checked cleaned coached collected completed conducted configured coordinated counted " +
  "created delivered designed developed documented drafted drove entered established evaluated filed fixed gave greeted grew guided handled held helped hired implemented improved increased installed interviewed " +
  "introduced invoiced kept launched led liaised made maintained managed measured mentored monitored moved negotiated onboarded operated ordered organised organized oversaw packed performed planned prepared presented " +
  "processed produced provided published ran recorded recruited reduced replaced reported researched resolved responded reviewed rewrote scheduled served shipped sold solved sorted started stocked supervised supported " +
  "talked taught tested took tracked trained translated typed updated used welcomed worked wrote " +
  "answering arranging assisting coordinating creating delivering handling helping maintaining organising organizing preparing serving supporting " +
  "arbeitete baute bearbeitete beantwortete begleitete bereitete beriet bestellte betreute buchte disponierte dokumentierte empfing entwickelte erfasste erledigte erstellte führte half koordinierte kontrollierte leitete " +
  "lieferte organisierte pflegte plante prüfte reinigte schrieb schulte sortierte stellte übernahm unterstützte verantwortete verarbeitete vereinbarte verkaufte versendete verwaltete"
).split(" ");
const DUTY = new RegExp(`^(?:${DUTY_VERBS.map((v) => v[0].toUpperCase() + v.slice(1)).join("|")})\\s+\\S`, "u");

// Does `next` continue `line` (the PDF wrapped between them)?
function continues(line: string, next: string, lastLength: number, widest: number, byWidth: boolean): boolean {
  if (isHeading(line) || isHeading(next) || BULLET.test(next) || LABEL.test(next) || YEAR.test(next)) return false;
  if (TERMINAL.test(line)) return false;
  const last = line.split(/\s+/).pop()!.toLowerCase().replace(/[,;:]+$/, "");
  const small = /^\p{Ll}/u.test(next);
  if (small) return true;
  // a list that the PDF broke in the middle: the line already holds a list (two commas or more) and the next one goes on with "item,"
  if ((line.match(/,/g) ?? []).length >= 2 && /^[\p{L}\p{N}.+#/-]+,/u.test(next)) return true;
  if (/[,;]$/.test(line) || /[\p{L}]-$/u.test(line)) return true;
  if (DANGLING.has(last)) return true;
  // CR-45: a line that runs to the full width of this CV and stops without a full stop was wrapped, even between two capitalised words ("... with Claude" + "Code ...")
  // CR-115: ...but not into a line that starts a new role: the line above it was full, not wrapped (the new role would be joined to it, as H3's line 7 was)
  // CR-142: nor after a line that is finished by its span of years (a role's own line)
  // CR-146: nor into a line that begins with a verb of doing: two long duties without bullets were glued into one
  return byWidth && !startsRole(next) && !SPAN_END.test(line) && !DUTY.test(next) && lastLength >= 60 && lastLength >= 0.9 * widest;
}

// `byWidth` (CR-45, default on) is the rule above for full-width lines. The Day 0 test set turns it OFF: its answer keys cite the line numbers of CR-44.
export function logicalLines(text: string, options: { byWidth?: boolean } = {}): LogicalLines {
  const byWidth = options.byWidth ?? true;
  const physical = numberLines(text);
  const widest = Math.max(0, ...physical.map((l) => l.length));
  const lines: LogicalLine[] = [];
  physical.forEach((line, i) => {
    const previous = lines[lines.length - 1];
    if (previous && continues(previous.text, line, physical[previous.from[previous.from.length - 1] - 1].length, widest, byWidth)) {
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
