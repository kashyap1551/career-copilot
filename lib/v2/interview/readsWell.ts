// CR-93: "Describe wrote …" is not English. A past-tense verb straight after "Describe", and one joined to it ("built and shipped"), is written in its -ing form; "Describe was …" and "Describe had …" have no
// such form to stand in and are dropped. It changes the form of a word, never which word it is, and the claim rule (hint.ts) still reads the result. Pure code, no AI.
// A list of forms and places, not a parser: a participle it takes for a verb, or a verb in a place it does not know, can still read badly.

const ING: Record<string, string> = {
  wrote: "writing", built: "building", ran: "running", led: "leading", kept: "keeping", made: "making", held: "holding", took: "taking", gave: "giving", found: "finding", sent: "sending",
  drew: "drawing", taught: "teaching", sold: "selling", bought: "buying", chose: "choosing", brought: "bringing", spoke: "speaking", grew: "growing", won: "winning", did: "doing",
};
// the same in the past and the present, so only as a second verb: "automated … and cut the time"
const JOINED_ONLY: Record<string, string> = { cut: "cutting", put: "putting", set: "setting" };
const NEVER_DESCRIBES = new Set(["wrote", "ran", "took", "gave", "drew", "chose", "spoke", "grew", "did"]); // never a word that describes a thing, so always a verb
const NO_ING_FORM = /^Describe (was|were|had)\b/i;
const VERB_PLACE = /(^|[:;,.(•|]|(^|\s)[–—-]|\b(and|then|also|i|we))\s*$/i; // what stands before a verb in a CV line

function ingOf(word: string): string | null {
  if (word === word.toUpperCase()) return null; // an abbreviation such as "LED"
  const w = word.toLowerCase();
  if (Object.hasOwn(ING, w)) return ING[w];
  if (!w.endsWith("ed") || w.endsWith("eed") || w === "hundred") return null;
  const base = w.endsWith("ied") ? `${w.slice(0, -3)}y` : w.slice(0, -2);
  return base.length >= 2 && /[aeiouy]/.test(base) ? `${base}ing` : null;
}

// does the line use the word as a verb, or does it not use it at all? In "wrote automated tests" it describes the tests, and stays
function asVerb(word: string, line: string): boolean {
  const w = word.toLowerCase();
  if (NEVER_DESCRIBES.has(w)) return true;
  const uses = [...line.matchAll(new RegExp(`\\b${w}\\b`, "gi"))];
  return uses.length === 0 || uses.some((m) => VERB_PLACE.test(line.slice(0, m.index)));
}

export function readsWell(hint: string, line: string): string | null {
  if (NO_ING_FORM.test(hint)) return null;
  const first = /^(Describe )([A-Za-z]+)(?![-\w])/i.exec(hint);
  const ing = first && ingOf(first[2]);
  if (!first || !ing || !asVerb(first[2], line)) return hint;
  // the verbs joined to it. After a comma, a word followed by a preposition is a participle ("an app, used by 40 people") and stays
  const rest = hint.slice(first[0].length).replace(/(,? (?:and|then) |, (?![A-Za-z]+ (?:by|in|on|at|for|with|to|from|as)\b))([A-Za-z]+)(?![-\w])(?! by\b)/g, (whole, join: string, word: string) => {
    const next = JOINED_ONLY[word.toLowerCase()] ?? ingOf(word);
    return next && asVerb(word, line) ? `${join}${next}` : whole;
  });
  return `${first[1]}${ing}${rest}`;
}
