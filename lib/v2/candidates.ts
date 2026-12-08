import { foldText } from "../engine/text";
import { VOCAB } from "../vocab";
import { sectionsOf } from "./cvProfile";
import { isHeading, type LogicalLine } from "./logicalLines";
import type { ReqType } from "./verdict";

// CR-47 part C: the evidence step. Before the model, plain code picks the CV lines that might show a requirement, so that the model reads a handful of lines for each requirement and
// not the whole CV for all of them at once. Pure: no AI, no network. The model can still say "missing" when none of the lines fits.
//
// The score of a line for a requirement:
//   3 for each skill of the vocabulary (lib/vocab, by name, German name or alias) that the requirement and the line both name
//   1 for each stem they share (see stemsOf; a spoken language is one stem whatever its name in English or German)
//   0.5 when the line is in a section that fits the requirement's type (a tool: the skills part; education: the education part and the profile; ...); 1 when that section is small
//       (SMALL_SECTION lines or fewer, headings not counted), so that a small section is shown whole. In a CV with no heading at all every line fits every type: nothing says where anything is.
// A heading is never a candidate; a line with a score above 0 is. At most MAX_CANDIDATES are kept, the highest scores first (a tie goes to the earlier line), and they are shown in the CV's order.
// This is a first measure (docs/v2/MATCH-ERRORS.md and the recall in the CR-47 report); its numbers are the only claim.

export const MAX_CANDIDATES = 6;
export const CANDIDATES_VERSION = "1";

// ---- words ------------------------------------------------------------------------------------------------------------------------------------------

const STOP = new Set(
  [
    // English
    "the", "and", "for", "with", "you", "your", "our", "are", "will", "who", "that", "this", "from", "into", "have", "has", "can", "able", "ability", "must", "plus", "nice", "also", "any", "all",
    "work", "working", "works", "worked", "experience", "experiences", "experienced", "skill", "skills", "knowledge", "strong", "good", "great", "excellent", "very", "years", "year", "least", "more", "well",
    "such", "other", "least", "within", "across", "using", "use", "used", "role", "position", "candidate", "ideally", "preferably", "related", "relevant", "similar", "etc", "including", "both", "each", "new",
    "how", "what", "when", "where", "which", "while", "their", "they", "them", "than", "then", "its", "not", "but", "own", "may", "should", "would", "about", "over", "ability", "comfortable", "proven",
    // German (folded)
    "und", "oder", "der", "die", "das", "den", "dem", "des", "ein", "eine", "einer", "einen", "einem", "mit", "von", "fur", "bei", "als", "auch", "sie", "wir", "dich", "dein", "deine", "deiner", "ihre", "ihr",
    "sehr", "gute", "guter", "gutes", "guten", "gut", "erfahrung", "erfahrungen", "kenntnisse", "kenntnis", "grundkenntnisse", "fahigkeiten", "arbeit", "arbeiten", "mindestens", "idealerweise", "bereich", "uber",
    "unser", "unsere", "unserem", "sich", "nach", "oder", "wie", "aus", "zur", "zum", "ist", "sind", "haben", "hast", "bist", "werden", "wird", "kann", "kannst", "mind", "gerne", "bringst", "bringt", "ihnen",
  ],
);

const SUFFIXES = ["ations", "ation", "ments", "ment", "ungen", "ung", "keiten", "keit", "heiten", "heit", "ings", "ing", "ers", "ies", "ied", "ed", "er", "es", "en", "ly", "s", "e", "n"];
function cut(w: string): string {
  for (const suf of SUFFIXES) if (w.endsWith(suf) && w.length - suf.length >= 4) {
    const rest = w.slice(0, -suf.length);
    return rest.length >= 5 && rest.endsWith("e") ? rest.slice(0, -1) : rest;
  }
  return w.length >= 5 && w.endsWith("e") ? w.slice(0, -1) : w;
}

// A word from one language that names the same thing as a word of the other, by its beginning. The value is stemmed like any word. A spoken language is "lang:<name>".
const SAME: [string, string][] = [
  ["kund", "customer"], ["vertrieb", "sales"], ["verkauf", "sales"], ["projekt", "project"], ["daten", "data"], ["analys", "analysis"], ["strateg", "strategy"], ["produkt", "product"],
  ["entwickl", "develop"], ["programmier", "program"], ["studium", "study"], ["studier", "study"], ["studi", "study"], ["betriebswirtschaft", "business"], ["wirtschaft", "business"],
  ["finanz", "finance"], ["ingenieur", "engineer"], ["kommunikation", "communicat"], ["prasentation", "presentat"], ["recherche", "research"], ["planung", "planning"], ["prozess", "process"],
  ["qualit", "quality"], ["leitung", "lead"], ["fuhrung", "lead"], ["betreu", "support"], ["beratung", "consult"], ["berat", "consult"], ["einkauf", "purchas"], ["buchhaltung", "accounting"],
  ["bewerb", "applica"], ["abschluss", "degree"], ["praktikum", "internship"], ["werkstudent", "working student"], ["auswert", "analysis"], ["berichte", "report"],
  ["bericht", "report"], ["zusammenarbeit", "collaborat"], ["mitarbeit", "contribut"], ["erstell", "creat"], ["organisation", "organi"], ["koordinat", "coordinat"],
  ["aufgaben", "task"], ["verantwortung", "responsib"], ["selbstandig", "independen"], ["eigenstandig", "independen"], ["muttersprach", "native"],
];
const LANGUAGES: [string, string][] = [
  ["english", "lang:english"], ["englisch", "lang:english"], ["german", "lang:german"], ["deutsch", "lang:german"], ["french", "lang:french"], ["franzosisch", "lang:french"], ["spanish", "lang:spanish"],
  ["spanisch", "lang:spanish"], ["italian", "lang:italian"], ["italienisch", "lang:italian"], ["dutch", "lang:dutch"], ["niederlandisch", "lang:dutch"], ["portuguese", "lang:portuguese"],
  ["portugiesisch", "lang:portuguese"], ["turkish", "lang:turkish"], ["turkisch", "lang:turkish"], ["arabic", "lang:arabic"], ["arabisch", "lang:arabic"], ["russian", "lang:russian"],
  ["russisch", "lang:russian"], ["chinese", "lang:chinese"], ["chinesisch", "lang:chinese"], ["polish", "lang:polish"], ["polnisch", "lang:polish"], ["hindi", "lang:hindi"], ["japanese", "lang:japanese"],
  ["japanisch", "lang:japanese"], ["korean", "lang:korean"], ["koreanisch", "lang:korean"],
];
const SAME_STEMMED = SAME.map(([from, to]) => [from, cut(to)] as const);

const spaced = (s: string) => foldText(s).replace(/[^a-z0-9+#]+/g, " ").trim();

// The stems of a text: its words of 3 letters or more that are not filler words, with their endings cut, plus a language's name, plus the other language's word for it. Without duplicates.
export function stemsOf(text: string): string[] {
  const out = new Set<string>();
  for (const w of spaced(text).split(" ")) {
    if (/^[abc][12]$/.test(w)) {
      out.add(w); // a language level: B2, C1
      continue;
    }
    if (w.length < 3 || STOP.has(w)) continue;
    const lang = LANGUAGES.find(([from]) => w.startsWith(from));
    if (lang) {
      out.add(lang[1]);
      continue;
    }
    out.add(cut(w));
    for (const [from, to] of SAME_STEMMED) if (w.startsWith(from)) out.add(to);
  }
  return [...out];
}

// Do two stems name the same thing? Equal, or one holds the other and that other has 5 letters or more ("projektmanag" holds "manag").
const alike = (a: string, b: string) => a === b || (a.length >= 5 && b.includes(a)) || (b.length >= 5 && a.includes(b));

// How many stems of `a` are also in `b`.
export function sharedStems(a: string, b: string): number {
  const sb = stemsOf(b);
  return stemsOf(a).filter((x) => sb.some((y) => alike(x, y))).length;
}

// ---- skills of the vocabulary --------------------------------------------------------------------------------------------------------------------------

type Key = { id: string; key: string };
let KEYS: Key[] | null = null;
function keys(): Key[] {
  if (KEYS) return KEYS;
  const out: Key[] = [];
  for (const e of VOCAB) {
    if (e.exactOnly) continue; // "R", "C", "Go": too common to find in running text
    for (const term of [e.id, e.name, e.de, ...e.aliases]) {
      const key = spaced(term);
      if (key.length >= 2) out.push({ id: e.id, key });
    }
  }
  KEYS = out;
  return out;
}
const found = new Map<string, Set<string>>();
function skillsIn(text: string): Set<string> {
  let hit = found.get(text);
  if (hit) return hit;
  const hay = ` ${spaced(text)} `;
  hit = new Set(keys().filter((k) => hay.includes(` ${k.key} `)).map((k) => k.id));
  found.set(text, hit);
  return hit;
}

// ---- sections ---------------------------------------------------------------------------------------------------------------------------------------

const names = (...xs: string[]) => new Set(xs.map((x) => foldText(x)));
const FITS: Record<ReqType, Set<string | null>> = {
  tool: names("skills", "tools", "tech stack", "core skills", "competencies", "skills and tools", "technical skills", "key skills", "kenntnisse", "fähigkeiten", "it-kenntnisse", "edv-kenntnisse", "projects", "product work", "projekte"),
  experience: names("experience", "work experience", "professional experience", "berufserfahrung", "projects", "product work", "projekte", "volunteering", "profile", "summary", "about", "about me", "profil", "writing", "publications"),
  education: names("education", "ausbildung", "courses", "certifications", "profile", "summary", "about", "about me", "profil"),
  language: names("languages", "sprachen"),
  logistics: new Set<string | null>([null, ...names("profile", "summary", "about", "about me", "profil")]),
  quality: names("profile", "summary", "about", "about me", "profil", "interests"),
};
const SECTION_BONUS = 0.5;
const SMALL_SECTION_BONUS = 1;
export const SMALL_SECTION = 6;

// ---- the candidates --------------------------------------------------------------------------------------------------------------------------------------

export type CandidateLine = { id: string; section: string | null; text: string };
export type CandidateRequirement = { id: string; type: ReqType; quote: string };

export type ScoredLine = { id: string; index: number; section: string | null; lexical: number; fits: boolean; score: number };

// every line that is not a heading, with its score (lexical = skills and stems, fits = the section fits the type); the candidates are the best MAX_CANDIDATES of the ones with a score above 0
export function scoreLines(req: CandidateRequirement, lines: LogicalLine[]): ScoredLine[] {
  const sections = sectionsOf(lines);
  const headless = !lines.some((l) => isHeading(l.text));
  const size = new Map<string | null, number>();
  for (const l of lines) if (!isHeading(l.text)) size.set(sections.get(l.id) ?? null, (size.get(sections.get(l.id) ?? null) ?? 0) + 1);
  const reqSkills = skillsIn(req.quote);
  const reqStems = stemsOf(req.quote);
  const fit = FITS[req.type];
  const scored = lines
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => !isHeading(l.text))
    .map(({ l, i }) => {
      const section = sections.get(l.id) ?? null;
      const lineSkills = skillsIn(l.text);
      const lineStems = stemsOf(l.text);
      const skill = [...reqSkills].filter((s) => lineSkills.has(s)).length;
      const stems = reqStems.filter((x) => lineStems.some((y) => alike(x, y))).length;
      const fits = headless || fit.has(section === null ? null : foldText(section));
      const lexical = 3 * skill + stems;
      const bonus = !fits ? 0 : (size.get(section) ?? 0) <= SMALL_SECTION && !headless ? SMALL_SECTION_BONUS : SECTION_BONUS;
      return { id: l.id, index: i, section, lexical, fits, score: lexical + bonus };
    });
  return scored;
}

export function candidateLines(req: CandidateRequirement, lines: LogicalLine[]): CandidateLine[] {
  const byId = new Map(lines.map((l) => [l.id, l]));
  return scoreLines(req, lines)
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, MAX_CANDIDATES)
    .sort((a, b) => a.index - b.index)
    .map((x) => ({ id: x.id, section: x.section, text: byId.get(x.id)!.text }));
}

// ---- the measure ------------------------------------------------------------------------------------------------------------------------------------------

export type RecallItem = { id: string; type: string; evidence: string[]; candidates: string[] };
export type Recall = { lines: number; found: number; share: number | null; requirements: number; complete: number; missed: { id: string; type: string; lines: string[] }[] };

// What share of the key's evidence lines (the lines a key cites for a met or partly) are among the candidates of that requirement. A requirement with no evidence line has nothing to find.
export function evidenceRecall(items: RecallItem[]): Recall {
  let lines = 0;
  let foundLines = 0;
  let requirements = 0;
  let complete = 0;
  const missed: Recall["missed"] = [];
  for (const it of items) {
    if (it.evidence.length === 0) continue;
    requirements++;
    const lost = it.evidence.filter((l) => !it.candidates.includes(l));
    lines += it.evidence.length;
    foundLines += it.evidence.length - lost.length;
    if (lost.length === 0) complete++;
    else missed.push({ id: it.id, type: it.type, lines: lost });
  }
  return { lines, found: foundLines, share: lines === 0 ? null : foundLines / lines, requirements, complete, missed };
}
