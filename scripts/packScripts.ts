import { serviceWords, type ServiceError } from "../lib/ai/serviceError";
import { waitForTokens } from "../lib/engine/evalCvRun";
import type { PackDrop, PackDropDetail } from "../lib/engine/packCheck";
import type { PackAnswer, PackRequest } from "../lib/schemas/pack";

// CR-32: what the two scripts of the interview pack share (scripts/demoPackMain.ts, scripts/evalPackMain.ts). Pure: no AI, no files, no clock of its own.

export type PackWriterOutcome = { pack: PackAnswer; answer: PackAnswer; dropped: PackDrop[]; droppedDetail?: PackDropDetail[]; usage: { inputTokens: number; outputTokens: number }; finish: string; limits?: Record<string, string> };
// One line for a dropped item, with what caused it when it is known.
export const dropLines = (o: PackWriterOutcome) => (o.droppedDetail ?? o.dropped).map((d) => `- ${d.part}: ${d.reason}${"cause" in d ? ` (${d.cause})` : ""}`);
export type PackWriter = (request: PackRequest) => Promise<PackWriterOutcome>;

export const GAP_MS = 65_000; // at least this long between the starts of two calls: Groq's tokens a minute
export const OUTPUT_TYPICAL = 2900; // docs/PLAN-INTERVIEW-PACK.md section 6
export const OUTPUT_LIMIT = 3500;

export type CallResult = ({ ok: true; outcome: PackWriterOutcome } | { ok: false; busy: boolean; cut: boolean; why: string }) & { seconds: number; triedAgain?: boolean };

// CR-39, for the eval only: `estimate` (a request's input tokens) lets the service's rate-limit headers lengthen a wait, and `onBusy` turns on the one more
// try after a 429 that says when. demo:pack passes neither and is as before.
export type EvalPacing = { estimate: (request: PackRequest) => number; onBusy: (index: number, waitMs: number) => void };

// One call each, in order. At least 65 seconds from one start to the next, so no 60 seconds hold more than one call (the biggest is about 5,300 tokens at
// most, under 7,000 and under the free tier's 8,000 a minute). A call that fails is not tried again, with the one exception above; the next one still runs.
// Only the status of a failure is kept, and of the AI service's error its type, code and the length of a rejected output (lib/ai/serviceError.ts): an error's
// own message could carry text of the request. Returns the time spent waiting.
export async function pacedCalls<T extends { request: PackRequest }>(
  items: T[],
  deps: { write: PackWriter; sleep: (ms: number) => Promise<void>; now: () => number },
  onResult: (item: T, result: CallResult) => void,
  pacing?: EvalPacing,
): Promise<{ waitedMs: number }> {
  let last: number | null = null;
  let limits: Record<string, string> | undefined; // the rate-limit headers of the last answer, if it had any
  let answeredAt = 0;
  let waitedMs = 0;
  const wait = async (ms: number) => {
    if (ms <= 0) return;
    await deps.sleep(ms);
    waitedMs += ms;
  };
  const call = async (request: PackRequest): Promise<{ result: CallResult; retryAfterMs?: number }> => {
    last = deps.now();
    limits = undefined;
    try {
      const outcome = await deps.write(request);
      answeredAt = deps.now();
      limits = outcome.limits;
      return { result: { ok: true, outcome, seconds: (answeredAt - last) / 1000 } };
    } catch (error) {
      const status = (error as { status?: number } | null)?.status;
      const cut = (error as { cut?: boolean } | null)?.cut === true;
      const busy = status === 429;
      const service = (error as { service?: ServiceError } | null)?.service;
      const why = `${cut ? "the answer was cut short" : busy ? "busy (429)" : status ? `status ${status}` : "stopped"}${service ? ` | AI service: ${serviceWords(service)}` : ""}`;
      return { result: { ok: false, busy, cut, why, seconds: (deps.now() - last) / 1000 }, retryAfterMs: (error as { retryAfterMs?: number } | null)?.retryAfterMs };
    }
  };
  for (const [index, item] of items.entries()) {
    if (last !== null) {
      // Groq's own figures may ask for longer than the gap, never for less
      const asked = pacing && limits ? answeredAt + waitForTokens(limits, pacing.estimate(item.request) + OUTPUT_LIMIT, 0) : 0;
      await wait(Math.max(last + GAP_MS, asked) - deps.now());
    }
    const first = await call(item.request);
    let result = first.result;
    if (pacing && !result.ok && result.busy && first.retryAfterMs !== undefined) {
      pacing.onBusy(index, first.retryAfterMs);
      await wait(first.retryAfterMs);
      result = { ...(await call(item.request)).result, triedAgain: true };
    }
    onResult(item, result);
  }
  return { waitedMs };
}

export const thousands = (n: number) => n.toLocaleString("en-US");
