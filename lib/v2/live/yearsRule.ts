// CR-140 (docs/rounds/CR-140.md): the owner's decision of 27 Dec 2026: with less than half of the years a job asks for, a requirement is "Missing". Counting, so plain code, AFTER the AI's reading: the AI's
// instructions and every pinned hash are untouched. It only ever LOWERS a status (with all of the years a row is left as it was): a Partly may have another reason (another field, a smaller job) that counting years cannot see. It acts only when both numbers
// stand in the quoted words: one number in the ad's words, one in the CV's. Anything missing, rounded, added up or about something else changes nothing. A word list, not a proof. Pure: no AI, no network.

import { monthsWorked } from "../cvProfile";
import type { ReqType, Status } from "../verdict";
import { sharesWord, subjectWords } from "./words";
import { YEARS_GAP } from "./yearsWording";

export type Duration = { months: number; value: number; unit: "year" | "month" };
export type YearsLine = { id: string; text: string };
export type YearsFinding = { status: Status; sentence: string; line: YearsLine };

const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  ein: 1, eins: 1, eine: 1, einem: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12,
};
const NUM = String.raw`(?:\d{1,2}(?:[.,]\d)?|${Object.keys(WORDS).sort((a, b) => b.length - a.length).join("|")})`;
const UNIT = String.raw`(?:years?|yrs?\.?|jahre[ns]?|jahr|months?|monate[ns]?|monat)`;
// "5 years", "3+ Jahre", "3 to 5 years" (group 1 is the least), "fünfjährige Berufserfahrung"
const FOUND = new RegExp(String.raw`(?<![\p{L}\d.,])(${NUM})(\s*(?:-|–|—|to|bis|or|oder)\s*${NUM})?(\s*\+)?(?:(\s*-?\s*)(${UNIT})(?![\p{L}])|\s*-?\s*(jährige[nrs]?)(?=\s+(?:\p{L}+\s+)?\p{L}*(?:erfahrung|praxis)))`, "giu");

type Found = Duration & { start: number; end: number; range: boolean; plus: boolean; hyphen: boolean };

function durations(text: string): Found[] {
  return [...text.matchAll(FOUND)].map((m) => {
    const value = WORDS[m[1].toLowerCase()] ?? Number(m[1].replace(",", "."));
    const unit: Duration["unit"] = m[5] && /^mo/i.test(m[5]) ? "month" : "year";
    return { value, unit, months: unit === "year" ? Math.round(value * 12) : Math.round(value), start: m.index, end: m.index + m[0].length, range: m[2] !== undefined, plus: m[3] !== undefined, hyphen: (m[4] ?? "").includes("-") };
  });
}

const before = (text: string, d: Found) => text.slice(0, d.start).toLowerCase();
const after = (text: string, d: Found) => text.slice(d.end).toLowerCase();

// a span of time that is not experience: "2 year contract", "18 years old", "a 3-year degree"
const NOT_EXPERIENCE_AFTER = /^[\s-]*(?:old|of age|alt\b|degree|course|program(?:me)?|stud(?:y|ies|ium)|contract|plan\b|warranty|road ?map|budget|ago|bachelor|master|ausbildung|kurs|vertrag|befrist|apprenticeship|abschluss)/u;
const NOT_EXPERIENCE_BEFORE = /(?:\b(?:within|innerhalb(?: von)?|last|past|next|every|alle|per|pro|after|nach|letzten|nächsten)\s+(?:the\s+)?)$/u;
const AT_MOST = /(?:up to|bis zu|maximum(?: of)?|max\.?|maximal|less than|fewer than|weniger als|höchstens)\s*$/u;

export function askedDuration(quote: string): Duration | null {
  const all = durations(quote);
  if (all.length !== 1) return null;
  const d = all[0];
  if (d.months <= 0 || (d.hyphen && !/erfahrung|experience/i.test(quote))) return null;
  if (NOT_EXPERIENCE_AFTER.test(after(quote, d)) || NOT_EXPERIENCE_BEFORE.test(before(quote, d)) || AT_MOST.test(before(quote, d))) return null;
  return { months: d.months, value: d.value, unit: d.unit };
}

// ---- the CV's side: stricter, because a number there may belong to anything --------------------------------------------------------------------------

// a line that is about learning or a contract says nothing about years of work
const NOT_WORK_LINE = /\b(?:degree|course|bootcamp|stud(?:y|ies|ied|ium)|ausbildung|lehre|kurs|apprenticeship|bachelor|master'?s?|diploma|certificate|zertifikat|training|schulung|contract|vertrag|warranty|road ?map)\b/iu;
// a rounded or open number is not a number: "more than", "over", "nearly", "since"
const HEDGED = /(?:\bover|more than|mehr als|über|at least|mindestens|seit|since|almost|nearly|fast|knapp|about|around|circa|ca\.|ungefähr|approximately|approx\.|up to|bis zu|\bin|\bfor the|\bfirst|\bersten)\s*$/u;
const EXPERIENCE_AFTER = /^\s*(?:'|’)?\s*(?:of\b|as\b|in\b|with\b|working\b|experience|doing\b|using\b|on\b|im\b|als\b|mit\b|bei\b|an\b|(?:\p{L}+[ -]){0,3}(?:experience|erfahrung|berufserfahrung|praxis)|\p{L}*erfahrung|praxis)/u;
// or standing alone after a name: "Tableau (1 year)", "Retail: 2 years"
const ALONE_BEFORE = /[(,:;|–—-]\s*$/u;
const ALONE_AFTER = /^\s*(?:[),;.|]|$)/u;

// each number of this line that is a span of work, with the phrase it belongs to: what follows it ("1 year as a barista"), or, when it stands alone, what stands before it ("Tableau (1 year)")
function stated(text: string): (Duration & { thing: string; total: boolean })[] {
  if (NOT_WORK_LINE.test(text)) return [];
  return durations(text)
    .filter((d) => !d.range && !d.plus && !d.hyphen)
    .filter((d) => !NOT_EXPERIENCE_AFTER.test(after(text, d)) && !NOT_EXPERIENCE_BEFORE.test(before(text, d)) && !HEDGED.test(before(text, d)))
    .flatMap((d) => {
      const tail = after(text, d);
      const followed = EXPERIENCE_AFTER.test(tail);
      if (!followed && !(ALONE_BEFORE.test(before(text, d)) && ALONE_AFTER.test(tail))) return [];
      return [{ months: d.months, value: d.value, unit: d.unit, thing: followed ? tail.split(/[,;.|()]/)[0] : before(text, d), total: TOTAL.test(tail) }];
    });
}

// ---- is it the same thing? ---------------------------------------------------------------------------------------------------------------------------

const subject = (quote: string) => subjectWords(quote.replace(FOUND, " ")).filter((w) => !(w in WORDS));
// "2 years of work experience" with no field named: all the work there is, so also the most there can be of any one part
const TOTAL = /^\s*(?:of\s+)?(?:(?:professional|work(?:ing)?|overall|total)\s+)?(?:experience|berufserfahrung|arbeitserfahrung)\s*(?:[.,;)|]|$)/iu;

// the longest the dates of these lines could mean, in months; "since 2019" runs to today
function datedMonths(lines: string[], now: Date): number {
  const parts = lines.flatMap((l) => l.replace(/\b(?:since|seit)\s+((?:\p{L}+\.?\s+)?(?:19|20)\d{2}|\d{1,2}[./](?:19|20)\d{2})/iu, "$1 - today").split(/[,;|()]/));
  return monthsWorked(parts, now) ?? 0;
}

const amount = (d: Duration) => `${d.value}`;
const inWords = (d: Duration) => `${d.value} ${d.unit}${d.value === 1 ? "" : "s"}`;

export function yearsRule(row: { type: ReqType; status: Status; quote: string; lines: YearsLine[] }, cvLines: YearsLine[], now: Date = new Date()): YearsFinding | null {
  if ((row.type !== "experience" && row.type !== "tool") || (row.status !== "met" && row.status !== "partly")) return null;
  const asked = askedDuration(row.quote);
  if (!asked) return null;
  const words = subject(row.quote);
  const cited = new Set(row.lines.map((l) => l.id));
  // every number the whole CV states for this thing: exactly one, on a cited line, or nothing is clear
  const found = cvLines.flatMap((line) => stated(line.text).filter((d) => d.total || sharesWord(words, d.thing)).map((d) => ({ d, line })));
  if (found.length !== 1 || !cited.has(found[0].line.id)) return null;
  const { d: shown, line } = found[0];
  // dates for the same thing that run clearly longer than the number: the number is not all of it
  const dated = cvLines.filter((l) => cited.has(l.id) || sharesWord(words, l.text)).map((l) => l.text);
  if (datedMonths(dated, now) > shown.months + 6) return null;
  if (shown.months >= asked.months) return null;
  // never higher than the row was: it was Met or Partly, and here the CV shows less than all of it
  const status: Status = shown.months * 2 < asked.months ? "missing" : "partly";
  return { status, sentence: YEARS_GAP(inWords(asked), shown.unit === asked.unit ? amount(shown) : inWords(shown)), line };
}
