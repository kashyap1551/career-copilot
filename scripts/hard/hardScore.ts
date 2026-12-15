// CR-105: the scoring of the fit check against the expected answers written first (fixtures/hard-cases/pairs.ts). Pure code: no AI, no network, no files. docs/rounds/CR-105.md holds the bars.
//   Right: the row's final status (after the code's rules) equals the key's `expect`, or is one of its `accept`. A keyed row the app did not return, or returned with another status, is wrong.
//   A row is matched to a key row when its quote, set in plain lowercase words, holds the key's anchor, or is a piece of the anchor of at least 3 words: a quote the model shortened still finds its key.
import type { HardPair, KeyStatus } from "../../fixtures/hard-cases/pairs";

export type ScoredRow = { pair: string; key: string; expect: KeyStatus; accept: KeyStatus[]; got: KeyStatus | "unconfirmed" | null; right: boolean };
export type PairScore = { pair: string; rows: ScoredRow[]; right: number; keyed: number };
export type FitTotals = { pairs: number; right: number; keyed: number; percent: number | null; wrong: { pair: string; key: string; expect: KeyStatus; got: string }[] };

export const FIT_BAR = 0.9;
export const FIT_MIN_PAIRS = 6;
export const PREP_MIN_PAIRS = 4;

export const plain = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();

type AnswerRow = { quote: string; status: string };

export function scorePair(pair: HardPair, rows: AnswerRow[]): PairScore {
  const taken = new Set<number>();
  const scored = pair.key.map((k): ScoredRow => {
    const a = plain(k.anchor);
    const at = rows.findIndex((r, i) => {
      if (taken.has(i)) return false;
      const q = plain(r.quote);
      return q !== "" && (q.includes(a) || (a.includes(q) && q.split(" ").length >= 3)); // a shortened quote needs 3 words to find its key
    });
    if (at >= 0) taken.add(at);
    const got = at >= 0 ? (rows[at].status as ScoredRow["got"]) : null;
    const allowed: string[] = [k.expect, ...(k.accept ?? [])];
    return { pair: pair.id, key: k.id, expect: k.expect, accept: k.accept ?? [], got, right: got !== null && allowed.includes(got) };
  });
  return { pair: pair.id, rows: scored, right: scored.filter((r) => r.right).length, keyed: scored.length };
}

export function fitTotals(scores: PairScore[]): FitTotals {
  const right = scores.reduce((n, s) => n + s.right, 0);
  const keyed = scores.reduce((n, s) => n + s.keyed, 0);
  return {
    pairs: scores.length,
    right,
    keyed,
    percent: keyed === 0 ? null : Math.round((right / keyed) * 1000) / 10,
    wrong: scores.flatMap((s) => s.rows.filter((r) => !r.right).map((r) => ({ pair: r.pair, key: r.key, expect: r.expect, got: r.got ?? "not returned" }))),
  };
}

// "passed", "failed" or "not scored" (too few pairs ran, because the cap was reached or a call failed): never a pass from a part of the work
export function fitVerdict(t: FitTotals): "passed" | "failed" | "not scored" {
  if (t.pairs < FIT_MIN_PAIRS || t.keyed === 0) return "not scored";
  return t.right / t.keyed >= FIT_BAR ? "passed" : "failed";
}

export const prepScored = (pairsRun: number): boolean => pairsRun >= PREP_MIN_PAIRS;
