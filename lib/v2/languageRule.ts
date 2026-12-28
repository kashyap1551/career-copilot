// CR-50 part B: the language-level rule. A level comparison is plain code, not the model's job (three of Qwen's five wrong verdicts came from a language must-have at C1 or "near native"
// where the CV says "working towards B1" or "B2"). Pure: no AI, no network. It runs AFTER the model and after the can't-tell rule (lib/v2/cantTellRule.ts), only for a requirement of type
// language that names a level, in any language of any country.
//
//  Levels: A1 < A2 < B1 < B2 < C1 < C2. Words map to a level (English and German, case ignored) by the table WORDS below; a CEFR code ("C1") wins over a word. Any other scale (JLPT N2,
//  HSK 5) is not mapped: the requirement then names no level and the model's status stands.
//  Which language gets which level: a level belongs to the nearest group of languages. A group is languages joined only by "and", "und", "or", "oder", "&", "/", "," and hyphens, with no level
//  between them ("Deutsch- und Englischkenntnisse (C1)" is one group; "German C1 and English B2" is two; "Native German speaker with strong English" is two, and English asks for no level).
//  Two words of one group (for example "native or near native") are alternatives: the lower counts.
//  The CV's level for a language comes from the CV reading's languages list. "working towards X" and "learning" mean one level below X (no X: A2).
//  If ANY named language is missing from the CV or below the level asked, the status becomes "missing" (reason LANGUAGE_BELOW_REASON, DRAFT). If the CV gives no level for a language
//  (and no named language failed), the model's status stands.

export const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof LEVEL_ORDER)[number];
export const LANGUAGE_BELOW_REASON = "Your CV gives a lower level than the ad asks."; // DRAFT wording (docs/v2/DRAFT-SENTENCES.md): never shown to a person before the owner approves it

const rank = (l: CefrLevel): number => LEVEL_ORDER.indexOf(l);

// The table of the round (CR-50 part B.2). `german` words may take a German ending ("fließende", "gutes", "verhandlungssicheres", "muttersprachliche").
const WORDS: { level: CefrLevel; words: string[]; german?: boolean }[] = [
  { level: "C2", words: ["native or bilingual proficiency", "native", "mother tongue", "bilingual"] },
  { level: "C2", words: ["muttersprache", "muttersprachlich"], german: true },
  { level: "C1", words: ["near-native", "near native", "full professional proficiency", "fluent", "excellent"] },
  { level: "C1", words: ["fließend", "verhandlungssicher", "sehr gut"], german: true },
  { level: "B2", words: ["professional working proficiency", "good"] },
  { level: "B2", words: ["gut"], german: true },
  { level: "B1", words: ["limited working proficiency", "intermediate"] },
  { level: "A2", words: ["elementary proficiency", "elementary", "basic"] },
  { level: "A2", words: ["grundkenntnisse"], german: true },
];

// ß is written ss, so that "fließend" and "fliessend" are the same word; everything lower case
const fold = (s: string): string => s.toLowerCase().replace(/ß/g, "ss");

// language names, English and German (a German name may start a compound: "Deutschkenntnisse"), each to one canonical key
const LANGUAGES: { key: string; english: string[]; german: string[] }[] = [
  { key: "english", english: ["english"], german: ["englisch"] },
  { key: "german", english: ["german"], german: ["deutsch"] },
  { key: "french", english: ["french"], german: ["französisch"] },
  { key: "spanish", english: ["spanish"], german: ["spanisch"] },
  { key: "italian", english: ["italian"], german: ["italienisch"] },
  { key: "portuguese", english: ["portuguese"], german: ["portugiesisch"] },
  { key: "dutch", english: ["dutch"], german: ["niederländisch", "holländisch"] },
  { key: "polish", english: ["polish"], german: ["polnisch"] },
  { key: "russian", english: ["russian"], german: ["russisch"] },
  { key: "ukrainian", english: ["ukrainian"], german: ["ukrainisch"] },
  { key: "turkish", english: ["turkish"], german: ["türkisch"] },
  { key: "arabic", english: ["arabic"], german: ["arabisch"] },
  { key: "chinese", english: ["chinese", "mandarin", "cantonese"], german: ["chinesisch"] },
  { key: "japanese", english: ["japanese"], german: ["japanisch"] },
  { key: "korean", english: ["korean"], german: ["koreanisch"] },
  { key: "hindi", english: ["hindi"], german: [] },
  { key: "kannada", english: ["kannada"], german: [] },
  { key: "konkani", english: ["konkani"], german: [] },
  { key: "tamil", english: ["tamil"], german: [] },
  { key: "telugu", english: ["telugu"], german: [] },
  { key: "marathi", english: ["marathi"], german: [] },
  { key: "bengali", english: ["bengali"], german: [] },
  { key: "urdu", english: ["urdu"], german: [] },
  { key: "swedish", english: ["swedish"], german: ["schwedisch"] },
  { key: "danish", english: ["danish"], german: ["dänisch"] },
  { key: "norwegian", english: ["norwegian"], german: ["norwegisch"] },
  { key: "finnish", english: ["finnish"], german: ["finnisch"] },
  { key: "czech", english: ["czech"], german: ["tschechisch"] },
  { key: "greek", english: ["greek"], german: ["griechisch"] },
  { key: "hebrew", english: ["hebrew"], german: ["hebräisch"] },
  { key: "romanian", english: ["romanian"], german: ["rumänisch"] },
  { key: "hungarian", english: ["hungarian"], german: ["ungarisch"] },
];

const LET = "\\p{L}";
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// an English name is a whole word ("Germany" is not German); a German name may start a compound ("Deutschkenntnisse") but is not "Deutschland"
const LANGUAGE_RE = new RegExp(
  `(?<![${LET}])(${LANGUAGES.flatMap((x) => [...x.english.map((w) => `${escape(w)}(?![${LET}])`), ...x.german.map((w) => `${escape(w)}(?!land)`)]).join("|")})`,
  "gu",
);
const keyOfName = (name: string): string | null => {
  const f = fold(name);
  const hit = LANGUAGES.find((x) => x.english.some((w) => w === f) || x.german.some((w) => f.startsWith(w)));
  return hit ? hit.key : null;
};

// CR-96: the languages a text names, each once, by its English name in lower case (the market view names a language requirement after it)
export const languagesIn = (text: string): string[] => [...new Set([...fold(text).matchAll(LANGUAGE_RE)].map((m) => keyOfName(m[0])).filter((key): key is string => key !== null))];

const ENDING = "(?:e[nmrs]?)?"; // a German adjective ending
const CEFR_RE = /(?<![\p{L}\p{N}])([abc][12])(?![\p{L}\p{N}])/gu;
const WORD_RES = WORDS.flatMap((g) =>
  g.words.map((w) => {
    const body = escape(fold(w)).replace(/ /g, "\\s+").replace(/-/g, "[-\\s]");
    return { level: g.level, length: w.length, re: new RegExp(`(?<![${LET}])${body}${g.german ? ENDING : ""}(?![${LET}])`, "gu") };
  }),
).sort((a, b) => b.length - a.length);

type Span = { start: number; end: number };
type LevelHit = Span & { level: CefrLevel; cefr: boolean };

// every level named in a text: CEFR codes first, then words, longest first and never inside an earlier hit
function levelHits(text: string): LevelHit[] {
  const t = fold(text);
  const hits: LevelHit[] = [];
  const free = (s: Span) => hits.every((h) => s.end <= h.start || s.start >= h.end);
  for (const m of t.matchAll(CEFR_RE)) {
    const span = { start: m.index!, end: m.index! + m[0].length };
    if (free(span)) hits.push({ ...span, level: m[1].toUpperCase() as CefrLevel, cefr: true });
  }
  for (const w of WORD_RES) {
    for (const m of t.matchAll(w.re)) {
      const span = { start: m.index!, end: m.index! + m[0].length };
      if (free(span)) hits.push({ ...span, level: w.level, cefr: false });
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}

export type LanguageDemand = { languages: string[]; level: CefrLevel };

const CONNECTORS = /^[\s,/&\-–]*(?:(?:and|und|or|oder|sowie)[\s,/&\-–]*)*$/;

// What the requirement's own words ask: for each group of languages, the level asked. Empty when no language is named, or no level (or a level of another scale) is.
export function languageDemands(quote: string): LanguageDemand[] {
  const t = fold(quote);
  const hits = levelHits(quote);
  const mentions = [...t.matchAll(LANGUAGE_RE)].flatMap((m) => {
    const key = keyOfName(m[0]);
    return key === null ? [] : [{ start: m.index!, end: m.index! + m[0].length, key }];
  });
  if (mentions.length === 0 || hits.length === 0) return [];
  const groups: { start: number; end: number; keys: string[] }[] = [];
  for (const m of mentions) {
    const last = groups[groups.length - 1];
    const joined = last !== undefined && CONNECTORS.test(t.slice(last.end, m.start)) && !hits.some((h) => h.start >= last.end && h.end <= m.start);
    if (joined) {
      last.end = m.end;
      if (!last.keys.includes(m.key)) last.keys.push(m.key);
    } else {
      groups.push({ start: m.start, end: m.end, keys: [m.key] });
    }
  }
  const gap = (h: Span, g: Span) => (h.end <= g.start ? g.start - h.end : h.start >= g.end ? h.start - g.end : 0);
  const attached = groups.map(() => [] as LevelHit[]);
  for (const h of hits) {
    let best = 0;
    groups.forEach((g, i) => {
      const d = gap(h, g);
      const bd = gap(h, groups[best]);
      if (d < bd || (d === bd && i > best && h.end <= g.start)) best = i; // a tie goes to the language that follows the level
    });
    attached[best].push(h);
  }
  return groups.flatMap((g, i): LanguageDemand[] => {
    const mine = attached[i];
    if (mine.length === 0) return [];
    const pool = mine.some((h) => h.cefr) ? mine.filter((h) => h.cefr) : mine; // a CEFR code wins over a word
    return [{ languages: g.keys, level: pool.map((h) => h.level).reduce((a, b) => (rank(a) <= rank(b) ? a : b)) }]; // several in one group are alternatives: the lower counts
  });
}

const LEARNING = /(working\s+towards|learning|lerne|lernend|in\s+progress)/;

// The level a CV gives for a language: null when it gives none (or one of another scale).
export function cvLevelOf(level: string | null): CefrLevel | null {
  if (level === null) return null;
  const learning = LEARNING.test(fold(level));
  const hit = levelHits(level).sort((a, b) => Number(b.cefr) - Number(a.cefr) || a.start - b.start)[0];
  if (!hit) return learning ? "A2" : null;
  return learning ? LEVEL_ORDER[Math.max(0, rank(hit.level) - 1)] : hit.level;
}

export type CvLanguage = { language: string; level: string | null };

// CR-150: the CV's entry for one language (by its key, as in a demand); null where the CV does not name it
export const cvLanguageNamed = <T extends CvLanguage>(key: string, cvLanguages: T[]): T | null => cvLanguages.find((l) => languagesIn(l.language).includes(key)) ?? null;

// Is a language the requirement names missing from the CV, or below the level asked? false when the requirement names no level, when the CV is silent on the level, or when all is met.
export function languageBelow(quote: string, cvLanguages: CvLanguage[]): boolean {
  const demands = languageDemands(quote);
  if (demands.length === 0) return false;
  const have = new Map<string, (CefrLevel | null)[]>();
  for (const l of cvLanguages) {
    const key = [...fold(l.language).matchAll(LANGUAGE_RE)].map((m) => keyOfName(m[0])).find((k) => k !== null) ?? fold(l.language).trim();
    have.set(key, [...(have.get(key) ?? []), cvLevelOf(l.level)]);
  }
  return demands.some((d) =>
    d.languages.some((key) => {
      const levels = have.get(key);
      if (!levels) return true; // missing from the CV
      const known = levels.filter((x): x is CefrLevel => x !== null);
      if (known.length === 0) return false; // the CV gives no level: the model's status stands
      return rank(known.reduce((a, b) => (rank(a) >= rank(b) ? a : b))) < rank(d.level);
    }),
  );
}
