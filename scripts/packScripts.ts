import { serviceWords, type ServiceError } from "../lib/ai/serviceError";
import type { PackDrop, PackDropDetail } from "../lib/engine/packCheck";
import type { PackAnswer, PackRequest } from "../lib/schemas/pack";

// CR-32: what the two scripts of the interview pack share (scripts/demoPackMain.ts, scripts/evalPackMain.ts). Pure: no AI, no files, no clock of its own.

export type PackWriterOutcome = { pack: PackAnswer; answer: PackAnswer; dropped: PackDrop[]; droppedDetail?: PackDropDetail[]; usage: { inputTokens: number; outputTokens: number }; finish: string };
// One line for a dropped item, with what caused it when it is known.
export const dropLines = (o: PackWriterOutcome) => (o.droppedDetail ?? o.dropped).map((d) => `- ${d.part}: ${d.reason}${"cause" in d ? ` (${d.cause})` : ""}`);
export type PackWriter = (request: PackRequest) => Promise<PackWriterOutcome>;

export const GAP_MS = 65_000; // at least this long between the starts of two calls: Groq's tokens a minute
export const OUTPUT_TYPICAL = 2900; // docs/PLAN-INTERVIEW-PACK.md section 6
export const OUTPUT_LIMIT = 3500;

export type CallResult = { ok: true; outcome: PackWriterOutcome; seconds: number } | { ok: false; busy: boolean; cut: boolean; why: string; seconds: number };

// One call each, in order, paced. A call that fails is NEVER tried again (a stopped real AI call is not retried); the next one still runs. Only the
// status of a failure is kept, and of the AI service's error its type, code and the length of a rejected output (lib/ai/serviceError.ts): an error's own
// message could carry text of the request.
export async function pacedCalls<T extends { request: PackRequest }>(
  items: T[],
  deps: { write: PackWriter; sleep: (ms: number) => Promise<void>; now: () => number },
  onResult: (item: T, result: CallResult) => void,
): Promise<void> {
  let last: number | null = null;
  for (const item of items) {
    if (last !== null) {
      const wait = last + GAP_MS - deps.now();
      if (wait > 0) await deps.sleep(wait);
    }
    last = deps.now();
    let result: CallResult;
    try {
      const outcome = await deps.write(item.request);
      result = { ok: true, outcome, seconds: (deps.now() - last) / 1000 };
    } catch (error) {
      const status = (error as { status?: number } | null)?.status;
      const cut = (error as { cut?: boolean } | null)?.cut === true;
      const busy = status === 429;
      const service = (error as { service?: ServiceError } | null)?.service;
      const why = `${cut ? "the answer was cut short" : busy ? "busy (429)" : status ? `status ${status}` : "stopped"}${service ? ` | AI service: ${serviceWords(service)}` : ""}`;
      result = { ok: false, busy, cut, why, seconds: (deps.now() - last) / 1000 };
    }
    onResult(item, result);
  }
}

export const thousands = (n: number) => n.toLocaleString("en-US");
