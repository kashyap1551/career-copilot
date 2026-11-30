import { hasRealWord } from "./quoteMatch";
import { foldText } from "./text";

// The proof of the evidence check (docs/PLAN-EVERY-CV.md 4.3). Pure code: no AI, no network, no files. The AI only POINTS ("this entry shows this
// requirement, here is the quote"); this file decides whether the pointing is real, with the same rules `fromCv` uses for a CV skill. An answer
// counts only if ALL of these hold:
//   1. the requirement number is one we sent, and it was answered exactly once (twice, or never, means unanswered);
//   2. for met and partly: the entry number is one we sent (an entry with a CV line);
//   3. the quote has a real word (quoteMatch.hasRealWord);
//   4. the quote is really inside THAT entry's line (case and accents ignored). A quote found only on another entry's line is not rescued.
// If 2, 3 or 4 fails the answer is thrown away and the requirement reads "no evidence found" (verdict none). A none answer needs no entry and
// no quote. A requirement the AI skipped is never turned into none: it stays unanswered ("could not judge", as today).
//
// EC-10a (docs/PLAN-EVERY-CV.md AM23): up to 3 CV lines for one requirement. The answer may carry `more`, up to 2 extra proofs (an entry number and a quote).
//   a. the main answer (entry, quote) is judged exactly as above; if it fails the whole answer is thrown away and the extras are ignored;
//   b. verdict none: `more` is ignored;
//   c. for met and partly each extra must name an entry we sent, with a real word, and its quote must be on THAT entry's line (the same matching as the main quote);
//   d. an extra that repeats the main entry or an earlier extra is dropped silently (no downgrade);
//   e. an extra that fails is dropped AND a "met" becomes "partly" (never trust what we cannot show); a "partly" stays "partly"; the reason is recorded;
//   f. only the first 2 extras count; a third (or more) makes a "met" partly (reason "too-many-extras");
//   g. with `more` empty or absent nothing is added: the accepted answer is exactly what it was;
//   h. an answer that came with extras keeps entry and quote as the main line and gains `lines` (the main line first, then the proven extras, each with the
//      entry, its CV line number and the quote), `extrasProven`, `extrasDropped` (every extra not kept: failed, repeated or past the 2) and `extraReasons`
//      (one reason for each failed extra and one "too-many-extras" when there were more than 2; absent when there is none).

export type Verdict = "met" | "partly" | "none";

// What we sent, numbered from 1. `index` is the requirement's place in the ad's own list (job.requirements), so an answer can be tied back to it.
export type SentRequirement = { n: number; index: number; quote: string; importance: "must" | "nice" };
// `text` is the CV line word for word (the full stored line, not the clipped copy that was sent).
export type SentEntry = { n: number; name: string; skillId: string; line: number; text: string; inferred: boolean };
export type AiExtra = { entry: number; quote: string };
export type AiAnswer = { requirement: number; verdict: Verdict; entry: number | null; quote: string | null; more?: AiExtra[] };

export type ThrownReason = "no-entry" | "entry-not-sent" | "no-quote" | "no-real-word" | "quote-not-on-line";
export type ExtraReason = "entry-not-sent" | "no-real-word" | "quote-not-on-line" | "too-many-extras";
// One cited CV line: the entry it was found on, that entry's line number and the quote (a real piece of that line).
export type ProvenLine = { entry: SentEntry; line: number; quote: string };
export type Accepted = {
  requirement: number;
  verdict: Verdict;
  entry: SentEntry | null;
  quote: string | null;
  // EC-10a: only when the answer came with extras (rule g: with none, the answer is exactly what it was)
  lines?: ProvenLine[];
  extrasProven?: number;
  extrasDropped?: number;
  extraReasons?: ExtraReason[];
};

// All the lines an accepted answer rests on: the main line first, then the proven extras. Empty for a none.
export function linesOf(a: Pick<Accepted, "entry" | "quote" | "lines">): ProvenLine[] {
  if (a.lines) return a.lines;
  return a.entry !== null && a.quote !== null ? [{ entry: a.entry, line: a.entry.line, quote: a.quote }] : [];
}

export const MAX_EXTRAS = 2;
export type Decided = Accepted & { thrown: ThrownReason | null }; // thrown: the AI said met or partly, the proof says none

export type ProofResult = {
  accepted: Accepted[];
  thrownAway: { requirement: number; reason: ThrownReason }[];
  decided: Decided[]; // accepted and thrown-away answers together, in the order requirements were sent: one verdict each
  unanswered: number[]; // requirement numbers: skipped, or answered more than once
  ignored: number; // answers for a requirement number that was not sent
};

// The quote is inside the line, case and accents ignored (foldText), whitespace made equal.
const inLine = (quote: string, line: string) => {
  const q = foldText(quote);
  return q !== "" && foldText(line).includes(q);
};

// The extras of a met or partly answer whose main line is proven (rules c to f of EC-10a).
function withExtras(base: Accepted, mainEntry: SentEntry, mainQuote: string, more: AiExtra[], entries: SentEntry[]): Accepted {
  const lines: ProvenLine[] = [{ entry: mainEntry, line: mainEntry.line, quote: mainQuote }];
  const reasons: ExtraReason[] = [];
  const used = new Set<number>([mainEntry.n]);
  let kept = 0;
  more.slice(0, MAX_EXTRAS).forEach((x) => {
    if (used.has(x.entry)) return; // a repeat of the main entry or of an earlier extra: dropped silently
    const entry = entries.find((e) => e.n === x.entry);
    const reason: ExtraReason | null = entry === undefined ? "entry-not-sent" : !hasRealWord(x.quote) ? "no-real-word" : !inLine(x.quote, entry.text) ? "quote-not-on-line" : null;
    if (reason !== null || entry === undefined) {
      reasons.push(reason ?? "entry-not-sent");
      return;
    }
    used.add(x.entry);
    lines.push({ entry, line: entry.line, quote: x.quote });
    kept++;
  });
  if (more.length > MAX_EXTRAS) reasons.push("too-many-extras");
  return {
    ...base,
    verdict: base.verdict === "met" && reasons.length > 0 ? "partly" : base.verdict,
    lines,
    extrasProven: kept,
    extrasDropped: more.length - kept,
    ...(reasons.length > 0 ? { extraReasons: reasons } : {}),
  };
}

export function proveAnswers(sent: SentRequirement[], entries: SentEntry[], answers: AiAnswer[]): ProofResult {
  const result: ProofResult = { accepted: [], thrownAway: [], decided: [], unanswered: [], ignored: 0 };
  const sentNumbers = new Set(sent.map((r) => r.n));
  result.ignored = answers.filter((a) => !sentNumbers.has(a.requirement)).length;

  for (const r of sent) {
    const mine = answers.filter((a) => a.requirement === r.n);
    if (mine.length !== 1) {
      result.unanswered.push(r.n); // never answered, or answered twice
      continue;
    }
    const a = mine[0];
    if (a.verdict === "none") {
      const none: Accepted = { requirement: r.n, verdict: "none", entry: null, quote: null };
      result.accepted.push(none);
      result.decided.push({ ...none, thrown: null });
      continue;
    }
    const entry = a.entry === null ? undefined : entries.find((e) => e.n === a.entry);
    const reason: ThrownReason | null =
      a.entry === null
        ? "no-entry"
        : entry === undefined
          ? "entry-not-sent"
          : a.quote === null || a.quote.trim() === ""
            ? "no-quote"
            : !hasRealWord(a.quote)
              ? "no-real-word"
              : !inLine(a.quote, entry.text)
                ? "quote-not-on-line"
                : null;
    if (reason !== null || entry === undefined || a.quote === null) {
      result.thrownAway.push({ requirement: r.n, reason: reason ?? "no-entry" });
      result.decided.push({ requirement: r.n, verdict: "none", entry: null, quote: null, thrown: reason ?? "no-entry" });
      continue;
    }
    let ok: Accepted = { requirement: r.n, verdict: a.verdict, entry, quote: a.quote };
    if (a.more !== undefined && a.more.length > 0) ok = withExtras(ok, entry, a.quote, a.more, entries);
    result.accepted.push(ok);
    result.decided.push({ ...ok, thrown: null });
  }
  return result;
}
