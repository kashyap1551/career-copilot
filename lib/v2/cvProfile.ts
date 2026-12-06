import { isHeading, type LogicalLine } from "./logicalLines";
import { quoteInText, stripForQuote } from "./quoteInText";
import { splitSkill } from "./skillSplit";
import type { CvRead } from "./schemas";

// CR-45 part 4 (docs/V2-PRD.md section 4.1): the v2 CV reading AFTER the AI. The AI returns sections that cite line ids; plain code
//  - checks every item's own words in the lines it cites (an item that fails is KEPT and marked "couldn't confirm", never dropped),
//  - sorts the skills: a skill counts only when a line of the CV's skills section names it (when the CV has such a section), so a thing that is only named
//    under experience, projects or writing ("Pick and pack", "Medium", "CSV export") is not a skill,
//  - fills the profile: languages with levels, the place, the total years of work, the education level,
//  - lets the person Keep a refused item: it is then marked "kept by you", and counts as evidence only if a line it cites exists; otherwise it is "your word".
// Pure: no AI, no network, no storage.

export type CvKind = "location" | "language" | "education" | "experience" | "project" | "skill";
export type SkillGroup = "tool" | "method" | "domain";
export type Refusal = "no-line" | "unknown-line" | "words-not-in-lines";

export type CvItem = {
  kind: CvKind;
  text: string; // the name, the role, the degree, the place
  detail: string | null; // language level, organisation
  dates: string | null;
  group: SkillGroup | null; // skills only
  lines: string[];
  evidence: boolean; // true when the item stands on a checked line (or a kept item that cites a line that exists)
  keptByYou: boolean;
  level?: string | null; // skills only (CR-45c): "basics", "fluent", as the CV words it; absent when there is none
  quote?: string; // skills only (CR-45c): the AI's own phrase, when the code split it into more than one item or took a level out of it
};
export type Unconfirmed = { item: CvItem; reason: Refusal };
export type Profile = {
  languages: { language: string; level: string | null }[];
  place: string | null;
  years: number | null;
  education: { completed: string | null; inProgress: string | null };
};
export type V2Cv = {
  skills: CvItem[];
  elsewhere: CvItem[]; // checked skills named only outside the skills section: not skills
  languages: CvItem[];
  education: CvItem[];
  experience: CvItem[];
  projects: CvItem[];
  location: CvItem | null;
  unconfirmed: Unconfirmed[];
  profile: Profile;
};

// ---- sections ---------------------------------------------------------------------------------------------------------------------------------------

const SKILLS_HEADINGS = new Set(["skills", "tools", "tech stack", "core skills", "competencies", "skills and tools", "technical skills", "key skills", "kenntnisse", "fähigkeiten", "it-kenntnisse", "edv-kenntnisse"]);
const sectionName = (heading: string) => heading.toLowerCase().replace(/[:\s]+$/, "");

// line id -> the section it is in (the heading's name in lower case), or null before the first heading. A heading line belongs to its own section.
export function sectionsOf(lines: LogicalLine[]): Map<string, string | null> {
  const out = new Map<string, string | null>();
  let current: string | null = null;
  for (const l of lines) {
    if (isHeading(l.text)) current = sectionName(l.text);
    out.set(l.id, current);
  }
  return out;
}

// ---- the check of one item's words -------------------------------------------------------------------------------------------------------------------

// A name of fewer than 3 characters ("R", "Go", "C") is looked for as a whole word, exactly as written.
export function wordsIn(words: string, text: string): boolean {
  if (stripForQuote(words).replace(/\s/g, "").length < 3) {
    const escaped = words.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return escaped !== "" && new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, "u").test(text);
  }
  return quoteInText(words, text);
}

function checkItem(words: string[], cited: string[], byId: Map<string, string>): Refusal | null {
  if (cited.length === 0) return "no-line";
  if (cited.some((id) => !byId.has(id))) return "unknown-line";
  const text = cited.map((id) => byId.get(id)!).join(" ");
  return words.every((w) => wordsIn(w, text)) ? null : "words-not-in-lines";
}

// ---- the build -------------------------------------------------------------------------------------------------------------------------------------

const item = (kind: CvKind, text: string, lines: string[], extra: Partial<CvItem> = {}): CvItem => ({ kind, text, detail: null, dates: null, group: null, lines, evidence: true, keptByYou: false, ...extra });

// what the reader of a CV answer needs: CvRead as Day 0 asked for it, or the answer of CV-2 whose skills also have a level
export type ReadSkill = { name: string; group: SkillGroup; lines: string[]; level?: string | null };
export type AnyCvRead = Omit<CvRead, "skills"> & { skills: ReadSkill[] };

export function buildV2Cv(read: AnyCvRead, lines: LogicalLine[], now: Date = new Date()): V2Cv {
  const byId = new Map(lines.map((l) => [l.id, l.text]));
  const sections = sectionsOf(lines);
  const hasSkillsSection = [...sections.values()].some((s) => s !== null && SKILLS_HEADINGS.has(s));
  const unconfirmed: Unconfirmed[] = [];
  const cv: V2Cv = { skills: [], elsewhere: [], languages: [], education: [], experience: [], projects: [], location: null, unconfirmed, profile: { languages: [], place: null, years: null, education: { completed: null, inProgress: null } } };

  const accept = (candidate: CvItem, words: string[]): boolean => {
    const reason = checkItem(words, candidate.lines, byId);
    if (reason) {
      unconfirmed.push({ item: { ...candidate, evidence: false }, reason });
      return false;
    }
    return true;
  };

  if (read.location) {
    const c = item("location", read.location.text, read.location.lines);
    if (accept(c, [c.text])) cv.location = c;
  }
  for (const l of read.languages) {
    const c = item("language", l.language, l.lines, { detail: l.level });
    if (accept(c, [l.language, ...(l.level ? [l.level] : [])])) cv.languages.push(c);
  }
  for (const e of read.education) {
    const c = item("education", e.what, e.lines);
    if (accept(c, [e.what])) cv.education.push(c);
  }
  for (const x of read.experience) {
    const c = item("experience", x.role, x.lines, { detail: x.organisation, dates: x.dates });
    if (accept(c, [x.role, ...(x.organisation ? [x.organisation] : [])])) cv.experience.push(c);
  }
  for (const p of read.projects) {
    const c = item("project", p.name, p.lines);
    if (accept(c, [p.name])) cv.projects.push(c);
  }
  for (const s of read.skills) {
    // CR-45c: one skill, one item. The AI's phrase may hold several ("Git and GitHub", "CRM (HubSpot)"); each piece is checked on its own words in the cited lines.
    for (const piece of splitSkill(s.name)) {
      const changed = piece.name !== s.name.trim() || piece.level !== null;
      const level = piece.level ?? s.level ?? null;
      const c = item("skill", piece.name, s.lines, { group: s.group, ...(level !== null ? { level } : {}), ...(changed ? { quote: piece.quote } : {}) });
      if (!accept(c, [piece.name])) continue;
      const inSkills = !hasSkillsSection || s.lines.some((id) => SKILLS_HEADINGS.has(sections.get(id) ?? ""));
      const list = inSkills ? cv.skills : cv.elsewhere;
      const twin = list.find((x) => x.text.toLowerCase() === c.text.toLowerCase());
      if (twin) {
        if (!twin.level && c.level) twin.level = c.level; // the same skill named twice: one item, with the level if either has one
        continue;
      }
      list.push(c);
    }
  }
  fillProfile(cv, byId, now);
  return cv;
}

// ---- the profile -------------------------------------------------------------------------------------------------------------------------------------

function fillProfile(cv: V2Cv, byId: Map<string, string>, now: Date) {
  cv.profile.languages = cv.languages.map((l) => ({ language: l.text, level: l.detail }));
  cv.profile.place = cv.location?.text ?? null;
  cv.profile.years = totalYears(cv.experience.map((e) => e.dates), now);
  cv.profile.education = educationLevel(cv.education.map((e) => `${e.text} ${e.lines.map((id) => byId.get(id) ?? "").join(" ")}`), now);
}

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, januar: 1, feb: 2, february: 2, februar: 2, mar: 3, march: 3, mär: 3, märz: 3, maerz: 3, apr: 4, april: 4, may: 5, mai: 5, jun: 6, june: 6, juni: 6,
  jul: 7, july: 7, juli: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, okt: 10, oktober: 10, nov: 11, november: 11, dec: 12, december: 12, dez: 12, dezember: 12,
};
const NOW_WORDS = /^(present|now|today|current|ongoing|heute|jetzt|aktuell|laufend)$/i;
const DATE = String.raw`(?:(?:(\p{L}{3,9})\.?\s+|(\d{1,2})[./]\s*)?((?:19|20)\d{2}))`;
const RANGE = new RegExp(String.raw`${DATE}\s*[–—-]\s*(?:${DATE}|(\p{L}+))`, "iu");

// A year without a month counts as July of that year. Month index = year x 12 + month.
function point(name: string | undefined, num: string | undefined, year: string): number | null {
  let month = 7;
  if (name !== undefined) {
    const m = MONTHS[name.toLowerCase()];
    if (m === undefined) return null;
    month = m;
  } else if (num !== undefined) {
    month = Number(num);
    if (month < 1 || month > 12) return null;
  }
  return Number(year) * 12 + month;
}

export function monthsWorked(dates: (string | null)[], now: Date): number | null {
  const spans: [number, number][] = [];
  for (const d of dates) {
    if (!d) continue;
    const m = RANGE.exec(d);
    if (!m) continue;
    const start = point(m[1], m[2], m[3]);
    const end = m[6] !== undefined ? point(m[4], m[5], m[6]) : NOW_WORDS.test(m[7] ?? "") ? now.getUTCFullYear() * 12 + now.getUTCMonth() + 1 : null;
    if (start === null || end === null || end < start) continue;
    spans.push([start, end]);
  }
  if (spans.length === 0) return null;
  spans.sort((a, b) => a[0] - b[0]);
  let total = 0;
  let [from, to] = spans[0];
  for (const [s, e] of spans.slice(1)) {
    if (s <= to) to = Math.max(to, e);
    else {
      total += to - from;
      [from, to] = [s, e];
    }
  }
  return total + (to - from);
}

export function totalYears(dates: (string | null)[], now: Date): number | null {
  const months = monthsWorked(dates, now);
  return months === null ? null : Math.round((months / 12) * 10) / 10;
}

// no \b here: a name that ends with a full stop ("M.A.", "B.Sc.") has no word boundary after it
const word = (alternatives: string) => new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${alternatives})(?![\p{L}\p{N}])`, "iu");
const LEVELS: [string, RegExp][] = [
  ["Doctorate", word(String.raw`ph\.?d\.?|doctorate|doctoral|dr\.|promotion`)],
  ["Master", word(String.raw`master|m\.a\.?|m\.sc\.?|msc|mba|diplom`)],
  ["Bachelor", word(String.raw`bachelor|b\.a\.?|b\.sc\.?|bsc|b\.com\.?|bcom`)],
];
const ORDER = ["Bachelor", "Master", "Doctorate"];
const IN_PROGRESS = /\b(expected|erwartet|voraussichtlich|in progress|ongoing|laufend|current|present|heute|seit)\b/i;

export function educationLevel(entries: string[], now: Date): Profile["education"] {
  let completed: string | null = null;
  let inProgress: string | null = null;
  const higher = (a: string | null, b: string) => (a === null || ORDER.indexOf(b) > ORDER.indexOf(a) ? b : a);
  for (const text of entries) {
    const level = LEVELS.find(([, re]) => re.test(text))?.[0];
    if (!level) continue;
    const years = (text.match(/\b(?:19|20)\d{2}\b/g) ?? []).map(Number);
    const ongoing = IN_PROGRESS.test(text) || years.some((y) => y > now.getUTCFullYear());
    if (ongoing) inProgress = higher(inProgress, level);
    else completed = higher(completed, level);
  }
  return { completed, inProgress };
}

// ---- Keep --------------------------------------------------------------------------------------------------------------------------------------------

// The person keeps the refused item at `index` of `cv.unconfirmed`. It joins its list, marked "kept by you", and it is "your word": the check refused it, so it is NOT
// evidence, whatever line it cites (CR-45b, the stricter rule). It becomes evidence only when the person points to a line that holds its words (pickLine).
// Returns a new object; the argument is not changed.
export function keepUnconfirmed(cv: V2Cv, index: number): V2Cv {
  const target = cv.unconfirmed[index];
  if (!target) return cv;
  const kept: CvItem = { ...target.item, keptByYou: true, evidence: false };
  const next: V2Cv = { ...cv, unconfirmed: cv.unconfirmed.filter((_, i) => i !== index) };
  const add = (key: "skills" | "languages" | "education" | "experience" | "projects") => {
    next[key] = [...cv[key], kept];
  };
  switch (kept.kind) {
    case "skill": add("skills"); break;
    case "language": add("languages"); break;
    case "education": add("education"); break;
    case "experience": add("experience"); break;
    case "project": add("projects"); break;
    case "location": next.location = kept; break;
  }
  return next;
}

const LIST_OF: Record<CvKind, "skills" | "languages" | "education" | "experience" | "projects" | "location"> = { skill: "skills", language: "languages", education: "education", experience: "experience", project: "projects", location: "location" };

// "Pick the line": the person says which line of the CV holds a kept item's words. If it does, the item has evidence on that line; if not (or the line or the item
// does not exist, or the item was confirmed by the check), nothing changes.
export function pickLine(cv: V2Cv, kind: CvKind, text: string, lineId: string, lines: LogicalLine[]): { cv: V2Cv; ok: boolean } {
  const line = lines.find((l) => l.id === lineId);
  if (!line) return { cv, ok: false };
  const key = LIST_OF[kind];
  const fix = (i: CvItem): CvItem => ({ ...i, lines: [lineId], evidence: true });
  const holds = (i: CvItem) => i.kind === kind && i.text === text && i.keptByYou && !i.evidence && wordsIn(i.text, line.text);
  if (key === "location") {
    if (!cv.location || !holds(cv.location)) return { cv, ok: false };
    return { cv: { ...cv, location: fix(cv.location) }, ok: true };
  }
  if (!cv[key].some(holds)) return { cv, ok: false };
  return { cv: { ...cv, [key]: cv[key].map((i) => (holds(i) ? fix(i) : i)) }, ok: true };
}

// The lines that stand behind a skill: only an item with evidence has any. A kept item without a valid line ("your word") never gives a line, so it can never make a
// requirement "met". Null when there is no such skill or no evidence.
export function evidenceFor(cv: V2Cv, name: string): string[] | null {
  const found = cv.skills.find((s) => s.evidence && s.text.toLowerCase() === name.toLowerCase());
  return found && found.lines.length > 0 ? found.lines : null;
}
