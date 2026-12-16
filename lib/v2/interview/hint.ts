// CR-91: may a hint be shown beside its CV line? THE RULE: a hint may only ask to describe what its line says. Pure code, no AI.
//  - A plain hint: every word of it is on the line, or is one of the few ASKING words below, which ask and tell nothing. So "how", "why", "who", "turned into" or "solo" pass only if the line says them.
//    A word about people, teams, users, feedback, requirements, choices or working alone may also come from the requirement the question is about (the round's rule); no other word may.
//    No first person, no "you" or "your". A name or a number is a word like any other, so it must be on the line.
//  - Beyond the line, one shape only, a reflection: "If asked <how, why, who, what, about …> …, say <how, what …> you would …". It claims nothing about the past: no "you" before "you would", and after
//    it no word that looks back. A name or number in it must be on the line or in the requirement.
//  - CR-107: one more shape, a coaching phrase: "Talk about how you prioritised features (RICE, MoSCoW)". Opener: Talk about, Explain, Describe or Walk through, then "how you", then only words of the line (by stem) and a few joining
//    words. It says no more than its line; a name or a number must be on the line; a second "you" is refused.
// CR-115: a hint that quotes part of its line and holds a pronoun that points at nothing ("for it first") is written again from the line's own clause, or the whole line (hintOf, at the end of this file).
// Words are compared by their stem (plural, -ed and -ing taken off, a few irregular past forms), so "written" matches "Wrote".
// Still a set of rules, not a proof: words that are all on the line can be put in an order that says more than the line does.
// A hint that passes as "Say <a phrase of the line, capital and all>" is then written "Mention the line: …" (the reviewer's finding on CR-94-B). The three words are asking words, so nothing is claimed by it.

import { firstPerson, plain, wordsOf } from "../market/gapCheck";
import { readsWell } from "./readsWell";

const MAX_SAY = 200;

const SECOND_PERSON = /\b(you|your|yours|yourself|you've|you're|you'd|you'll)\b/i;

const ASKING = `a about an and are as at be briefly clearly consisted cover covered describe did do does done each exactly example explain first for give in include involve involved is it its line list mean mention
name of on one or outline out part plainly point s say state talk task tell that the them then these they this those through to walk was were what which work`;

// the words of CR-91's rule: these, and these alone, may also come from the requirement
const FROM_REQUIREMENT_TOO = `people person colleague manager stakeholder client customer partner developer designer supervisor staff member department group someone everyone others team user feedback requirement need
choice choose chose chosen decide decided decision solo alone`;

const IRREGULAR: Record<string, string> = {
  wrote: "write", written: "write", built: "build", ran: "run", led: "lead", kept: "keep", made: "make", held: "hold", took: "take", taken: "take", gave: "give", given: "give", found: "find", sent: "send",
  drew: "draw", drawn: "draw", taught: "teach", sold: "sell", bought: "buy", chose: "choose", chosen: "choose", brought: "bring", spoke: "speak", spoken: "speak", grew: "grow", grown: "grow", won: "win",
};

export function stem(word: string): string {
  let w = word.toLowerCase();
  w = IRREGULAR[w] ?? w;
  if (w.length > 4 && /ie[sd]$/.test(w)) w = `${w.slice(0, -3)}y`; // CR-93: "tidied" is "tidy", as "tidies" is
  else if (/(sses|xes|ches|shes)$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  const cut = w.length >= 5 && w.endsWith("ing") ? w.slice(0, -3) : w.length >= 4 && w.endsWith("ed") && !w.endsWith("eed") ? w.slice(0, -2) : null;
  if (cut && /[aeiouy]/.test(cut)) w = cut.length > 3 && /([^aeioulsz])\1$/.test(cut) ? cut.slice(0, -1) : cut; // "planned" is "plan"; "called" stays "call"
  return w.length >= 3 && w.endsWith("e") ? w.slice(0, -1) : w;
}

const stems = (text: string) => wordsOf(text).map(stem);
const ASKS = new Set(stems(ASKING));
const ALSO = new Set(stems(FROM_REQUIREMENT_TOO));

// CR-107: the coaching phrase and the joining words that may stand in it beside the line's own words
const COACHING = /^(?:Talk about|Explain|Describe|Walk through) how you ([^.;:?!]+)$/;
const JOINING = new Set(stems("a an and as at by for in of on or the to with"));

const REFLECTION = /^If asked (?:about|how|why|who|whom|what|which|whether|where|when) ([^,.;:?!]+), say (?:how|what|which|who|where|whether|when) you would ([^,.;:?!]+)$/i;
// after "you would": words that look back, or that bring a second statement in
const LOOKS_BACK = /\b(again|already|previously|before|did|was|were|had|have|has|because|since|that|as|you|your)\b/i;

// a capitalised word or a number that is not among the known words. A capitalised ordinary word that opens a sentence is not a name.
export function bringsIn(text: string, known: Set<string>): boolean {
  for (const sentence of text.split(/(?<=[.?!:])\s+/)) {
    for (const [i, word] of wordsOf(sentence).entries()) {
      if (word === "I" || (i === 0 && /^\p{Lu}\p{Ll}*$/u.test(word))) continue;
      if ((/^\p{Lu}/u.test(word) || /\d/.test(word)) && !known.has(word.toLowerCase())) return true;
    }
  }
  return false;
}

const lowerWords = (text: string) => wordsOf(text).map((w) => w.toLowerCase());

// does the text stand in the line as it is written, capitals included, as whole words?
const standsIn = (phrase: string, line: string) => new RegExp(`(?<![\\p{L}\\p{N}])${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u").test(line);

// "Say Data entry clerk …" is not a sentence. When what follows "Say" opens with a capitalised phrase of the line (its first two words, or its only one), the line is named as what to mention.
// Done after the checks, so the longer opening never drops a hint they let through.
function mentionsTheLine(hint: string, line: string): string {
  const rest = /^Say (\p{Lu}.*)$/u.exec(hint)?.[1];
  const opening = rest?.split(" ").slice(0, 2).join(" ").replace(/[,;:]+$/, "");
  return rest && opening && standsIn(opening, line) ? `Mention the line: ${rest}` : hint;
}

// the hint tidied, its "Describe wrote" (CR-93, readsWell.ts) and its "Say <CV phrase>" repaired, or null when it may not be shown (an empty one included)
function checkedHint(raw: string, line: string, requirement: string): string | null {
  if (/[\r\n]/.test(raw.trim())) return null;
  const text = readsWell(plain(raw).replace(/\.+$/, "").trim(), line);
  if (text === null || text === "" || text.length > MAX_SAY || firstPerson(text)) return null;

  const reflection = REFLECTION.exec(text);
  if (reflection && !SECOND_PERSON.test(reflection[1]) && !LOOKS_BACK.test(reflection[2])) {
    return bringsIn(text, new Set(lowerWords(`${line} ${requirement}`))) ? null : text;
  }

  // CR-107: a coaching phrase, "Talk about how you <words of the line>". It says only what its line says: after "how you" every word is a word of the line (by stem) or one of a few joining words, no second
  // "you", and a name or a number must be on the line. Nothing else is let through with a "you".
  const coaching = COACHING.exec(text);
  if (coaching) {
    if (SECOND_PERSON.test(coaching[1])) return null;
    const onLine = new Set(stems(line));
    if (!stems(coaching[1]).every((w) => onLine.has(w) || JOINING.has(w))) return null;
    return bringsIn(text, new Set(lowerWords(line))) ? null : text;
  }

  if (SECOND_PERSON.test(text)) return null; // a name or a number that is not on the line is caught below, as any other word is
  const said = new Set(stems(line));
  const wanted = new Set(stems(requirement));
  return stems(text).every((w) => said.has(w) || ASKS.has(w) || (ALSO.has(w) && wanted.has(w))) ? mentionsTheLine(text, line) : null;
}

// CR-115: a hint that quotes only part of its CV line can lead with, or end on, a word that points at something the hint does not name ("Talk about how you wrote a one-page brief for it first": "it" is
// the tool the line named before). Where the hint quotes the line and holds "it", "this" or "them" (or "that" standing for a thing: at the start, or before "is/was/are/were"), it is written again from the
// CV line itself: the clause of the line that holds the quote (from the verb that starts it to where the next one starts), or the whole line when the clause begins with the pronoun, begins after a full stop,
// or cannot be found. The words are the CV's own, so nothing is added; one that does not fit in the limit, or says "I" or "you", is dropped. Pure code, no AI.
const OPENER = /^(?:Say|Mention(?: the line:)?|Describe|Explain|Talk about(?: how you)?|Walk through(?: how you)?|Outline|Tell|Give|State|List|Cover|Name|Include)\s+/i;
const DANGLES = /(?<![\p{L}\p{N}])(?:it|this|them)(?![\p{L}\p{N}])|^that(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])that (?:is|was|are|were)(?![\p{L}\p{N}])/iu;
const VERB_START = (word: string) => Object.hasOwn(IRREGULAR, word.toLowerCase()) || (word.length >= 4 && /ed$/i.test(word) && !/eed$/i.test(word)) || word.toLowerCase() === "led";
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// where the clause of `line` that holds [from, to) starts and stops: a capitalised verb in the middle of the line that does not follow a full stop starts a clause
function clauseOf(line: string, from: number, to: number): [number, number] {
  const starts: number[] = [];
  for (const m of line.matchAll(/(?<=[\p{Ll}\p{N})\],;] )(\p{Lu}[\p{L}]*)/gu)) if (VERB_START(m[1])) starts.push(m.index!);
  const before = starts.filter((i) => i <= from);
  const start = before.length ? before[before.length - 1] : 0;
  const end = starts.find((i) => i >= to) ?? line.length;
  return [start, end];
}

export function hintOf(raw: string, line: string, requirement: string): string | null {
  const text = checkedHint(raw, line, requirement);
  if (text === null) return null;
  const coaching = COACHING.exec(text);
  const opener = OPENER.exec(text);
  const quoted = (coaching ? coaching[1] : opener ? text.slice(opener[0].length) : text).trim();
  if (!DANGLES.test(quoted) || REFLECTION.test(text)) return text;
  // only a pronoun the line itself holds is the line's: "Describe what it involved" asks, and says nothing from the line
  const pronoun = quoted.match(DANGLES)![0].trim();
  if (!new RegExp(`(?<![\\p{L}\\p{N}])${escape(pronoun)}(?![\\p{L}\\p{N}])`, "iu").test(line)) return text;

  const at = new RegExp(escape(quoted), "i").exec(line);
  let [start, end] = at ? clauseOf(line, at.index, at.index + quoted.length) : [0, line.length];
  const unmarked = (text: string) => text.trim().replace(/^(?:[•·▪◦‣*–—]|-)\s+/, ""); // a CV line's own bullet mark is not part of a sentence
  const begins = /^(?:it|this|them|that)\b/i.test(unmarked(line.slice(start, end)));
  if (begins || /[.!?]\s*$/.test(line.slice(0, start).trimEnd())) [start, end] = [0, line.length];
  const clause = unmarked(line.slice(start, end)).replace(/[.!?;:,]+$/, "");
  if (stems(clause).join(" ") === stems(quoted).join(" ")) return text; // the hint already holds the whole clause, so what "it" stands for is in it
  const first = clause.split(/\s+/)[0] ?? "";
  const out = coaching && VERB_START(first) ? `Talk about how you ${first.charAt(0).toLowerCase()}${clause.slice(1)}` : `Mention the line: ${clause}`;
  if (out.toLowerCase() === text.toLowerCase()) return text;
  return out.length > MAX_SAY || firstPerson(clause) || SECOND_PERSON.test(clause) ? null : out;
}
