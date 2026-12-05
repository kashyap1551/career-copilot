import { nameWrittenIn } from "./fromCv";
import { foldText } from "./text";
import type { Skill } from "./types";

// Step 8.3 (docs/PLAN-8.3.md v2, section 3): the verifier of a CV bullet. Pure code: no AI, no network, no clock, nothing from app/ or lib/ai.
// `checkBullet(bullet, cited, ctx)` says whether a bullet may be shown: every word of it must stand in the cited CV line(s), numbers by value,
// and the limiting words and the order of the line must be kept. The FIRST failing rule (R1 to R12, in this order) gives the reason. It never
// throws and never changes its input. A failing bullet is dropped by the caller, never repaired here.

export type BulletReason =
  | "bad-citation" // R1
  | "bad-length" // R2
  | "new-date" // R3
  | "new-number" // R4
  | "new-skill" // R5
  | "new-name" // R6
  | "new-claim" // R7
  | "lost-qualifier" // R8
  | "new-word" // R9
  | "reordered" // R10
  | "fragment" // R11
  | "cut-start" // R12
  | "check-failed"; // not a rule: the check itself crashed (the bullet is not shown)

export type BulletVerdict = { ok: true } | { ok: false; reason: BulletReason };

// `lines[n - 1]` is CV line n (the lines the call was built from); `vocabulary` is the skill list (names, German names, aliases).
export type BulletContext = { lines: string[]; vocabulary: Skill[] };

// ---- the word lists of the plan, all in FOLDED form (foldText: lower case, no accents, ü is u, ß is ss) -------------------------------------------
const set = (s: string) => new Set(s.split(/\s+/).filter(Boolean));

// R9 (c): the function words that may always stand in a bullet.
const ALLOWED = set(
  "a an the and or of in on at to for with by from as using while " + // English
    "der die das und oder von in im mit fur fuer zu zur zum auf an bei durch", // German (fur is the folded form of für)
);

// R7: words that claim a role or a result; each must stand in a cited line in exactly this form.
const CLAIMS = set(
  "manager director head lead leader senior principal chief officer supervisor coordinator specialist engineer analyst consultant intern trainee founder owner " +
    "led managed directed headed supervised owned founded launched spearheaded drove pioneered mentored " +
    "improved increased reduced saved grew doubled tripled halved boosted accelerated optimised optimized won awarded award best top first record expert " +
    "leitete verantwortete fuhrte verbesserte steigerte senkte grundete leiter leiterin teamleiter",
);

// R8: words that LIMIT a claim or a role; each that stands in a cited line must stand in the bullet in exactly this form.
export const QUALIFIERS = set(
  "helped help helping assisted assist assisting supported supporting contributed contributing participated participating basic basics beginner learning studying " +
    "familiar exposure shadowed attended about around approximately roughly nearly almost over under some several only mostly mainly partly partially " +
    "occasionally sometimes rarely junior assistant deputy associate acting interim vice " +
    "not no never without " + // negations
    "nicht kein keine ohne half mithilfe mitarbeit unterstutzte assistierte grundkenntnisse grundlagen etwa circa rund ungefahr fast uber ueber einige mehrere nur " +
    "meist hauptsachlich teilweise gelegentlich manchmal selten stellvertretend stellvertretender stellvertretende assistent assistentin junior praktikum",
);

// R11 (amendment 0.33): a bullet must not be a broken piece of its line. FOLDED forms ("fur" is "für"). The first and the last whitespace chunk of the bullet must not be a
// function word; a pronoun needs its antecedent, so a bullet with a pronoun must start where the line starts.
export const FRAGMENT_FUNCTION_WORDS: ReadonlySet<string> = set(
  "a an the and or but of in on at by for from to with into onto within against via per as " + // English
    "und oder aber der die das den dem des ein eine einen einem einer fur mit von in im am an auf zu zur zum bei gegen nach aus um", // German (fur is the folded form of für)
);
export const FRAGMENT_PRONOUNS: ReadonlySet<string> = set(
  "it its them their theirs themselves he she him his her " + // English
    "es ihn ihm ihnen ihr ihre ihren ihrer sie er", // German
);

// R4: number words, by value. "one", "a" and "ein" are NOT numbers.
const NUMBER_WORDS = new Map<string, number>(
  Object.entries({
    two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, hundred: 100, thousand: 1000, million: 1_000_000,
    zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwolf: 12, zwoelf: 12, dutzend: 12, hundert: 100, tausend: 1000,
    millionen: 1_000_000,
  }),
);

// R3: month names ("may" and "march" are ordinary words and are left to R8/R9; the German "marz" is not an English word and is kept).
const MONTHS = set(
  "january february april june july august september october november december januar februar marz mai juni juli oktober dezember",
);
// Dotted abbreviations (Jan. Feb. ...), only when the dot is there.
const MONTH_ABBREVIATIONS = set("jan feb mar apr jun jul aug sep sept oct nov dec dez okt");

const ORDINAL_SUFFIXES = new Set(["st", "nd", "rd", "th"]);
const SYMBOL_WORDS = new Set(["eur", "gbp"]); // left out of the order check (R10) like the symbols

// ---- tokens ----------------------------------------------------------------------------------------------------------------------------------
type Token =
  | { k: "word"; raw: string; f: string; dotted: boolean }
  | { k: "num"; raw: string; key: string; yearShaped: boolean } // a number by value ("n:2000"), or a token with a letter suffix as a string ("s:10k")
  | { k: "date"; raw: string; key: string } // an ISO date, a dotted date or a quarter token, as a folded string
  | { k: "sym"; raw: string; ch: string };

// Alternatives, in order: ISO date, dotted date, quarter, a number (with an optional letter suffix), a word, a symbol.
const TOKEN = /(\d{4}-\d{2}-\d{2})|(\d{1,2}\.\d{1,2}\.\d{2,4})|([Qq][1-4])(?![\p{L}\d])|(\d+(?:[.,]\d+)*)(\p{L}*)|(\p{L}+(?:['’]\p{L}+)*)|([%€$£])/gu;

// The value of a digit group: separators are thousands only in the shape 1 to 3 digits then groups of exactly three digits; else one separator is
// a decimal point. Leading zeros and trailing decimal zeros do not matter.
function valueOf(digits: string): number {
  if (/^\d{1,3}(?:[.,]\d{3})+$/.test(digits)) return Number(digits.replace(/[.,]/g, ""));
  const seps = digits.match(/[.,]/g);
  if (!seps) return Number(digits);
  if (seps.length === 1) return Number(digits.replace(",", "."));
  const last = Math.max(digits.lastIndexOf("."), digits.lastIndexOf(","));
  return Number(digits.slice(0, last).replace(/[.,]/g, "") + "." + digits.slice(last + 1));
}

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const m of text.matchAll(TOKEN)) {
    if (m[1]) out.push({ k: "date", raw: m[1], key: m[1] });
    else if (m[2]) out.push({ k: "date", raw: m[2], key: m[2] });
    else if (m[3]) out.push({ k: "date", raw: m[3], key: m[3].toLowerCase() });
    else if (m[4] !== undefined) {
      const suffix = foldText(m[5] ?? "");
      if (suffix === "" || ORDINAL_SUFFIXES.has(suffix)) {
        const v = valueOf(m[4]);
        out.push({ k: "num", raw: m[0], key: `n:${Number.isFinite(v) ? v : m[4]}`, yearShaped: suffix === "" && /^\d{4}$/.test(m[4]) && v >= 1900 && v <= 2099 });
      } else {
        out.push({ k: "num", raw: m[0], key: `s:${foldText(m[4] + (m[5] ?? ""))}`, yearShaped: false });
      }
    } else if (m[6]) {
      const end = (m.index ?? 0) + m[0].length;
      out.push({ k: "word", raw: m[6], f: foldText(m[6]), dotted: text[end] === "." });
    } else if (m[7]) out.push({ k: "sym", raw: m[7], ch: m[7] });
  }
  return out;
}

// What the lines hold, from their tokens.
type LineFacts = { words: Set<string>; wordList: string[]; nums: Set<string>; dates: Set<string>; text: string; tokenLists: Token[][] };
function factsOf(lineTexts: string[]): LineFacts {
  const facts: LineFacts = { words: new Set(), wordList: [], nums: new Set(), dates: new Set(), text: lineTexts.join("\n"), tokenLists: [] };
  for (const t of lineTexts) {
    const tokens = tokenize(t);
    facts.tokenLists.push(tokens);
    for (const tok of tokens) {
      if (tok.k === "word") {
        facts.words.add(tok.f);
        facts.wordList.push(tok.f);
        const nw = NUMBER_WORDS.get(tok.f);
        if (nw !== undefined) facts.nums.add(`n:${nw}`);
      } else if (tok.k === "num") facts.nums.add(tok.key);
      else if (tok.k === "date") facts.dates.add(tok.key);
    }
  }
  return facts;
}

const SUFFIXES = ["s", "es", "ed", "d", "ing"];
// R9 (b): the same word plus or minus one suffix, when both words have at least 4 letters.
function sameWordForm(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  return SUFFIXES.some((s) => a === b + s || b === a + s);
}

// ---- the vocabulary (R5) ---------------------------------------------------------------------------------------------------------------------
type VocabKeys = { skill: Skill; keys: { raw: string; folded: string }[] };
const vocabCache = new WeakMap<Skill[], VocabKeys[]>();
function vocabKeys(vocabulary: Skill[]): VocabKeys[] {
  let cached = vocabCache.get(vocabulary);
  if (!cached) {
    cached = vocabulary.map((skill) => ({
      skill,
      keys: [skill.name, skill.de, ...(skill.aliases ?? [])]
        .filter((k): k is string => typeof k === "string" && k.trim() !== "")
        .map((raw) => ({ raw, folded: foldText(raw) })),
    }));
    vocabCache.set(vocabulary, cached);
  }
  return cached;
}

// Is one of the skill's written forms in this text? An exactOnly skill ("R", "Go") counts only when a word of the text is exactly that form.
function writtenForm(entry: VocabKeys, text: string, foldedText: string, words: string[]): string | null {
  for (const key of entry.keys) {
    if (entry.skill.exactOnly) {
      if (words.includes(key.raw)) return key.raw;
    } else if (foldedText.includes(key.folded) && nameWrittenIn(key.raw, text)) return key.raw;
  }
  return null;
}
const skillWrittenIn = (entry: VocabKeys, text: string, foldedText: string, words: string[]) => writtenForm(entry, text, foldedText, words) !== null;

// ---- the order check (R10) -------------------------------------------------------------------------------------------------------------------
type Item = { t: "w"; f: string } | { t: "n"; key: string };
function itemsOf(tokens: Token[]): Item[] {
  const items: Item[] = [];
  for (const tok of tokens) {
    if (tok.k === "word") {
      const nw = NUMBER_WORDS.get(tok.f);
      if (nw !== undefined) items.push({ t: "n", key: `n:${nw}` });
      else if (!ALLOWED.has(tok.f) && !SYMBOL_WORDS.has(tok.f)) items.push({ t: "w", f: tok.f });
    } else if (tok.k === "num" || tok.k === "date") items.push({ t: "n", key: tok.k === "num" ? tok.key : `d:${tok.key}` });
  }
  return items;
}
// Greedy earliest matching: each item of the bullet matches a LATER item of the line than the one before.
function inOrder(bullet: Item[], line: Item[]): boolean {
  let pos = 0;
  for (const b of bullet) {
    let found = -1;
    for (let j = pos; j < line.length; j++) {
      const l = line[j];
      if (b.t === "n" ? l.t === "n" && l.key === b.key : l.t === "w" && sameWordForm(b.f, l.f)) {
        found = j;
        break;
      }
    }
    if (found < 0) return false;
    pos = found + 1;
  }
  return true;
}

// ---- the start of the line (R12) ---------------------------------------------------------------------------------------------------------------
// Every word and number of a text, in order, as the checks normalise them (folded words, numbers by value; punctuation and symbols are not words).
function allWords(tokens: Token[]): string[] {
  return tokens.flatMap((tok) => {
    if (tok.k === "word") {
      const nw = NUMBER_WORDS.get(tok.f);
      return [nw === undefined ? `w:${tok.f}` : `n:${nw}`];
    }
    return tok.k === "num" ? [tok.key] : tok.k === "date" ? [`d:${tok.key}`] : [];
  });
}
// The places in `line` where `run` stands as an unbroken run.
const startsOfRun = (run: string[], line: string[]): number[] => line.flatMap((_, at) => (run.every((w, i) => line[at + i] === w) ? [at] : []));

// ---- the rules R3, R4, R5 and R7, each on its own ------------------------------------------------------------------------------------------------
// Each finds the FIRST thing that breaks it (so a caller can name it), or nothing.
const findDate = (tokens: Token[], facts: LineFacts) =>
  tokens.find(
    (t) =>
      (t.k === "date" && !facts.dates.has(t.key)) ||
      (t.k === "num" && t.yearShaped && !facts.nums.has(t.key)) ||
      (t.k === "word" && (MONTHS.has(t.f) || (t.dotted && MONTH_ABBREVIATIONS.has(t.f))) && !facts.words.has(t.f)),
  );
const hasNewDate = (tokens: Token[], facts: LineFacts) => findDate(tokens, facts) !== undefined;

const findNumber = (tokens: Token[], facts: LineFacts) =>
  tokens.find((t) => {
    if (t.k === "num") return !facts.nums.has(t.key);
    if (t.k === "sym") return !facts.text.includes(t.ch);
    if (t.k !== "word") return false;
    const nw = NUMBER_WORDS.get(t.f);
    return nw !== undefined && !facts.nums.has(`n:${nw}`);
  });
const hasNewNumber = (tokens: Token[], facts: LineFacts) => findNumber(tokens, facts) !== undefined;

const rawWords = (tokens: Token[]) => tokens.filter((t): t is Extract<Token, { k: "word" }> => t.k === "word").map((t) => t.raw);

function findSkill(text: string, tokens: Token[], facts: LineFacts, vocabulary: Skill[]): string | null {
  const folded = foldText(text);
  const words = rawWords(tokens);
  const lineWords = rawWords(facts.tokenLists.flat());
  const foldedLines = foldText(facts.text);
  for (const entry of vocabKeys(vocabulary)) {
    const form = writtenForm(entry, text, folded, words);
    if (form !== null && !skillWrittenIn(entry, facts.text, foldedLines, lineWords)) return form;
  }
  return null;
}
const hasNewSkill = (text: string, tokens: Token[], facts: LineFacts, vocabulary: Skill[]) => findSkill(text, tokens, facts, vocabulary) !== null;

const findClaim = (words: Extract<Token, { k: "word" }>[], facts: LineFacts) => words.find((w) => CLAIMS.has(w.f) && !facts.words.has(w.f));
const hasNewClaim = (words: Extract<Token, { k: "word" }>[], facts: LineFacts) => findClaim(words, facts) !== undefined;

// CR-32 and CR-33: the same rules for a text that is not a bullet (lib/engine/packCheck.ts): the first date or number, skill of our list, or word that claims
// a role or a result in `text` that none of `sources` has, as it is written; null when there is none.
export function findNewDateOrNumber(text: string, sources: string[]): string | null {
  const tokens = tokenize(text);
  const facts = factsOf(sources);
  return (findDate(tokens, facts) ?? findNumber(tokens, facts))?.raw ?? null;
}
export const findNewSkill = (text: string, sources: string[], vocabulary: Skill[]): string | null => findSkill(text, tokenize(text), factsOf(sources), vocabulary);
export const findNewClaim = (text: string, sources: string[]): string | null =>
  findClaim(tokenize(text).filter((t): t is Extract<Token, { k: "word" }> => t.k === "word"), factsOf(sources))?.raw ?? null;

// ---- the check -------------------------------------------------------------------------------------------------------------------------------
const reject = (reason: BulletReason): BulletVerdict => ({ ok: false, reason });
const OK: BulletVerdict = { ok: true };

export function checkBullet(bullet: string, cited: readonly number[], ctx: BulletContext): BulletVerdict {
  try {
    return check(bullet, cited, ctx);
  } catch {
    // Never throws. Nothing in the rules should reach here; if it does, the bullet is not shown, and a crash is never called a length problem.
    return reject("check-failed");
  }
}

function check(bullet: string, cited: readonly number[], ctx: BulletContext): BulletVerdict {
  // R1. Citation: 1 or 2 distinct integers, each a real, non-empty line.
  const lines = Array.isArray(ctx?.lines) ? ctx.lines : [];
  if (!Array.isArray(cited) || cited.length < 1 || cited.length > 2) return reject("bad-citation");
  if (cited.length === 2 && cited[0] === cited[1]) return reject("bad-citation");
  const lineTexts: string[] = [];
  for (const n of cited) {
    if (!Number.isInteger(n) || n < 1 || n > lines.length) return reject("bad-citation");
    const text = lines[n - 1];
    if (typeof text !== "string" || text.trim() === "") return reject("bad-citation");
    lineTexts.push(text);
  }

  // R2. Length: 3 to 25 words or numbers, one line, no list marker, no quotation marks around it.
  if (typeof bullet !== "string") return reject("bad-length");
  const text = bullet.trim();
  if (/[\r\n]/.test(text)) return reject("bad-length");
  if (/^(?:[-*•–—]|\d+[.)])\s/.test(text)) return reject("bad-length");
  if (/^["'“‘„]/.test(text) && /["'”’“]$/.test(text)) return reject("bad-length");
  const tokens = tokenize(text);
  const countable = tokens.filter((t) => t.k === "word" || t.k === "num" || t.k === "date").length;
  if (countable < 3 || countable > 25) return reject("bad-length");

  const facts = factsOf(lineTexts);

  // R3. Dates: an ISO or dotted date, a quarter, a year (by value), a month name must stand in a cited line.
  if (hasNewDate(tokens, facts)) return reject("new-date");

  // R4. Numbers, by value; number words are numbers; a symbol must stand in a cited line.
  if (hasNewNumber(tokens, facts)) return reject("new-number");

  // R5. A vocabulary skill written in the bullet must be written (in one of its forms) in a cited line.
  if (hasNewSkill(text, tokens, facts, Array.isArray(ctx?.vocabulary) ? ctx.vocabulary : [])) return reject("new-skill");

  // R6. A word that starts with a capital (not the first token) or has a capital after its first letter must stand in a cited line.
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.k !== "word") continue;
    const startsUpper = /^\p{Lu}/u.test(t.raw);
    const innerUpper = /\p{Lu}/u.test(t.raw.slice(1));
    if (((startsUpper && i > 0) || innerUpper) && !facts.words.has(t.f)) return reject("new-name");
  }

  const words = tokens.filter((t): t is Extract<Token, { k: "word" }> => t.k === "word");

  // R7. Claim words must stand in a cited line in exactly that folded form.
  if (hasNewClaim(words, facts)) return reject("new-claim");

  // R8. A limiting word of a cited line must stay in the bullet, in exactly that folded form.
  const inBullet = new Set(words.map((w) => w.f));
  for (const q of facts.words) if (QUALIFIERS.has(q) && !inBullet.has(q)) return reject("lost-qualifier");

  // R9. Closed world: every other word is a word of a cited line, a form of one, a function word, or a number word (checked in R4).
  for (const w of words) {
    if (ALLOWED.has(w.f) || NUMBER_WORDS.has(w.f) || facts.words.has(w.f)) continue;
    if (facts.wordList.some((u) => sameWordForm(w.f, u))) continue;
    return reject("new-word");
  }

  // R10. Order: the words and numbers of the bullet keep the order of the cited line (two lines: either order may work).
  const bulletItems = itemsOf(tokens);
  const lineItems = facts.tokenLists.map(itemsOf);
  const orders = lineItems.length === 2 ? [[...lineItems[0], ...lineItems[1]], [...lineItems[1], ...lineItems[0]]] : [lineItems[0]];
  if (!orders.some((line) => inOrder(bulletItems, line))) return reject("reordered");

  // R11. Fragment (amendments 0.33 and 0.34). a) and b) work on whole whitespace chunks, stripped of leading and trailing characters that are neither a letter nor a digit and folded,
  // so "A/B" stays "a/b" (never the article "a") and "sign-up" stays whole. c) uses the checker's tokens: a pronoun. A bullet that starts at its (first) cited line's first word is whole at
  // its start: a) does not fire for it, and c) does not either. An acronym (two letters or more, no lower-case letter: IT, ER) is not a pronoun.
  const lineFirstWord = facts.tokenLists[0].find((t): t is Extract<Token, { k: "word" }> => t.k === "word");
  const startsAtLineStart = words.length > 0 && words[0].f === lineFirstWord?.f;
  const isAcronym = (raw: string) => (raw.match(/\p{L}/gu)?.length ?? 0) >= 2 && !/\p{Ll}/u.test(raw);
  const chunks = text.split(/\s+/).filter((c) => c !== "");
  const chunkWord = (c: string) => foldText(c.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""));
  if (!startsAtLineStart && FRAGMENT_FUNCTION_WORDS.has(chunkWord(chunks[0]))) return reject("fragment");
  if (FRAGMENT_FUNCTION_WORDS.has(chunkWord(chunks[chunks.length - 1]))) return reject("fragment");
  if (!startsAtLineStart && words.some((w) => FRAGMENT_PRONOUNS.has(w.f) && !isAcronym(w.raw))) return reject("fragment");

  // R12 (CR-23, decided by the owner 2026-12-05). The start of the line is not left out: a bullet that is an unbroken run of a cited line's words, and
  // stands at the first word of none of them, has lost how the line begins (often its verb). A bullet that is not such a run is not judged here.
  const run = allWords(tokens);
  const places = facts.tokenLists.flatMap((line) => startsOfRun(run, allWords(line)));
  if (places.length > 0 && !places.includes(0)) return reject("cut-start");

  return OK;
}
