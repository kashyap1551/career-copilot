import { lineEstimate, splitIntoParts } from "../cv/parts";
import { waitForTokens } from "./evalCvRun";
import type { AdReading } from "./evalEveryCvCompare";
import type { CvBuildResult } from "./fromCv";

// The paced reading of the baseline (docs/PLAN-EVERY-CV.md sections 5 and 10): one CV read and one ad read for each pair, in order. The two
// readers and the sleeper are PASSED IN, so the tests use fakes and no AI is called. Not shared with the other evals: they keep their pacing.
//
// Pacing (8,000 tokens and 30 requests a minute): before every call but the first, wait for the larger of the gap between two calls (at
// least 2 seconds would do for 30 a minute; 3 seconds is what the other evals use) and the time the allowance needs to refill to what THIS
// call is expected to use (waitForTokens, from the limits the last answer reported). The other evals expect the largest call seen so far;
// the near-cap CV is larger than the calls before it, so here the expectation is made from the size of the call itself (callEstimate).
//
// A 429 stops the run at once: no retry, nothing after it is read. Any other failure is written down for that pair and the run goes on
// with the next pair, also without a retry (and a pair whose CV failed does not get its ad read).

export type Usage = { inputTokens: number; outputTokens: number };
export type CvOutcome = CvBuildResult & { usage?: Usage; limits?: Record<string, string> };
export type AdOutcome = AdReading & { usage?: Usage; limits?: Record<string, string>; extraction?: unknown };
export type PairInput = { id: string; cvLines: string[]; adText: string };
export type CallRecord = { pair: string; kind: "cv" | "ad"; input: number; output: number };
export type Failure = { pair: string; kind: "cv" | "ad"; reason: string };

const MAX_ESTIMATE = 7800; // never expect more than the minute can hold
export const OVER_TOKENS = 7000; // a call estimated above this is flagged before it is made
const CV_ANSWER_MIN = 3000;
const CV_ANSWER_PER_LINE = 100; // the baseline measured up to about 98 output tokens for each CV line (the model's own reasoning is in the answer)
const CHARS_PER_TOKEN = 4;
export const CV_FRAMING_CHARS = 1000; // the schema and framing sent with a CV read, beside the instructions and the text
export const PART_OUTPUT_TOKENS_PER_SKILL = 170; // the output expected for each skill a next part is estimated to hold (EC-7d, the owner; it was 40)

// Tokens a call is expected to use: the prompt (instructions + schema and framing + the text) at about four characters a token, plus room
// for the answer (which, for this model, includes its own reasoning). EC-8c: a CV read's answer is 100 tokens a CV line, never less than 3,000; without a
// line count it is 3,000, as before. An ad read's answer is 2,500.
export function callEstimate(kind: "cv" | "ad", x: { instructionsLength: number; textChars: number; lines?: number }): number {
  const framing = kind === "cv" ? CV_FRAMING_CHARS : 1500;
  const answer = kind === "cv" ? Math.max(CV_ANSWER_MIN, CV_ANSWER_PER_LINE * (x.lines ?? 0)) : 2500;
  return Math.min(MAX_ESTIMATE, Math.ceil((x.instructionsLength + framing + x.textChars) / CHARS_PER_TOKEN) + answer);
}

const charsOf = (lines: string[]) => lines.reduce((n, l) => n + l.length, 0);

// EC-7c: a CV is read in parts (lib/cv/parts.ts), so its calls are the parts. The estimate of each part, in order.
const partEstimates = (cvLines: string[], instructionsLength: number): number[] =>
  splitIntoParts(cvLines).map((p) => callEstimate("cv", { instructionsLength, textChars: charsOf(p.lines), lines: p.lines.length }));

// The reads of these pairs that are estimated over 7,000 tokens, found BEFORE any call is made (pure: sizes only). For a CV the estimate is that of
// its LARGEST SINGLE PART (EC-7c): no one call holds the whole of a long CV.
export function flaggedCalls(
  pairs: PairInput[],
  cvInstructionsLength: number,
  adInstructionsLength: number,
): { pair: string; kind: "cv" | "ad"; estimate: number }[] {
  const out: { pair: string; kind: "cv" | "ad"; estimate: number }[] = [];
  for (const p of pairs) {
    const cv = Math.max(0, ...partEstimates(p.cvLines, cvInstructionsLength));
    if (cv > OVER_TOKENS) out.push({ pair: p.id, kind: "cv", estimate: cv });
    const ad = callEstimate("ad", { instructionsLength: adInstructionsLength, textChars: p.adText.length });
    if (ad > OVER_TOKENS) out.push({ pair: p.id, kind: "ad", estimate: ad });
  }
  return out;
}

// For every CV read in more than one part: the number of parts, the estimate of the largest one and of all of them together.
export function splitCvEstimates(pairs: PairInput[], cvInstructionsLength: number): { pair: string; parts: number; largest: number; total: number }[] {
  return pairs.flatMap((p) => {
    const e = partEstimates(p.cvLines, cvInstructionsLength);
    return e.length > 1 ? [{ pair: p.id, parts: e.length, largest: Math.max(...e), total: e.reduce((n, x) => n + x, 0) }] : [];
  });
}

// EC-7c: a conservative estimate of what the NEXT part of a CV will use: what is sent (instructions, framing, the part's characters) and about
// PART_OUTPUT_TOKENS_PER_SKILL of answer for each skill the part is expected to hold.
export function nextPartEstimate(instructionsLength: number, lines: string[]): number {
  const sent = Math.ceil((instructionsLength + CV_FRAMING_CHARS + charsOf(lines)) / CHARS_PER_TOKEN);
  const answer = Math.ceil(lines.reduce((n, l) => n + lineEstimate(l), 0) * PART_OUTPUT_TOKENS_PER_SKILL);
  return Math.min(MAX_ESTIMATE, sent + answer);
}

// The wait before the next part (the owner's rule, EC-7c): expect the LARGER of the most tokens a part of this CV has used so far and the next
// part's own estimate, so a much bigger next part never gets a short wait; then wait as between pairs, from the last answer's limits, at least the gap.
export function partWaitMs(x: {
  answers: { usage?: Usage; limits?: Record<string, string> }[];
  next: string[];
  instructionsLength: number;
  minGapMs: number;
  noHeaderWaitMs?: number;
}): number {
  const used = Math.max(0, ...x.answers.map((a) => (a.usage?.inputTokens ?? 0) + (a.usage?.outputTokens ?? 0)));
  const estimate = Math.min(MAX_ESTIMATE, Math.max(used, nextPartEstimate(x.instructionsLength, x.next)));
  return Math.max(x.minGapMs, waitForTokens(x.answers[x.answers.length - 1]?.limits, estimate, x.noHeaderWaitMs ?? 30000));
}

const statusOf = (e: unknown): number | undefined =>
  typeof e === "object" && e !== null && "status" in e ? (e as { status?: number }).status : undefined;

// A read that was refused before any call, with a reason that holds numbers only (EC-7c: a CV that would need too many parts).
export class NotRead extends Error {
  reason: string;
  constructor(reason: string) {
    super("not read");
    this.reason = reason;
  }
}

// Never the error's own message: it could carry text from a CV.
const reasonOf = (e: unknown): string => {
  if (e instanceof NotRead) return e.reason;
  const s = statusOf(e);
  return s === undefined ? "unexpected error" : `AI service error (status ${s})`;
};

export type ReadDeps = {
  readCv: (lines: string[]) => Promise<CvOutcome>;
  readAd: (text: string) => Promise<AdOutcome>;
  sleep: (ms: number) => Promise<void>;
  minGapMs: number;
  cvInstructionsLength: number;
  adInstructionsLength: number;
  noHeaderWaitMs?: number;
  onRead: (pair: string, kind: "cv" | "ad", outcome: CvOutcome | AdOutcome) => void; // called for every successful read, at once
};

export type ReadRun = {
  cv: Record<string, CvOutcome>;
  ad: Record<string, AdOutcome>;
  failed: Failure[];
  stopped: { pair: string; kind: "cv" | "ad" } | null; // a 429
  calls: CallRecord[];
};

export async function readAllPairs(pairs: PairInput[], deps: ReadDeps): Promise<ReadRun> {
  const run: ReadRun = { cv: {}, ad: {}, failed: [], stopped: null, calls: [] };
  let lastLimits: Record<string, string> | undefined;
  let first = true;

  const pace = async (estimate: number) => {
    if (!first) await deps.sleep(Math.max(deps.minGapMs, waitForTokens(lastLimits, estimate, deps.noHeaderWaitMs ?? 30000)));
    first = false;
  };

  for (const p of pairs) {
    const cvChars = p.cvLines.reduce((n, l) => n + l.length, 0);
    for (const kind of ["cv", "ad"] as const) {
      if (kind === "ad" && run.failed.some((f) => f.pair === p.id)) continue; // no ad read for a pair whose CV could not be read
      await pace(callEstimate(kind, { instructionsLength: kind === "cv" ? deps.cvInstructionsLength : deps.adInstructionsLength, textChars: kind === "cv" ? cvChars : p.adText.length, lines: kind === "cv" ? p.cvLines.length : undefined }));
      try {
        const out = kind === "cv" ? await deps.readCv(p.cvLines) : await deps.readAd(p.adText);
        if (kind === "cv") run.cv[p.id] = out as CvOutcome;
        else run.ad[p.id] = out as AdOutcome;
        run.calls.push({ pair: p.id, kind, input: out.usage?.inputTokens ?? 0, output: out.usage?.outputTokens ?? 0 });
        if (out.limits) lastLimits = out.limits;
        deps.onRead(p.id, kind, out);
      } catch (error) {
        if (statusOf(error) === 429) {
          run.stopped = { pair: p.id, kind };
          return run;
        }
        run.failed.push({ pair: p.id, kind, reason: reasonOf(error) });
      }
    }
  }
  return run;
}
