import type { ModelCallError } from "./callModel";

// CR-45c part D.2: the pacing and the waiting of the two live scripts (Day 0B and CV-2). Pure but for the clock and the sleep it is given; no AI call here.
//
//  Pacing: before each call, wait until this model's tokens in the last 60 seconds, plus this call's worst case, are at most 90% of its per-minute limit. The limit is
//  read from Groq's header x-ratelimit-limit-tokens; until the first header is seen it is the last one saved with that model's answers (CR-49), or 6,000 when none is saved. An empty window never waits (the worst case alone could pass the share,
//  and waiting would not help).
//  After a 429 that names a wait (the retry-after header): wait that time and ask again, up to 3 waits for one call. This is an exception to "a stopped real AI call is
//  never retried" (CLAUDE.md, CR-45c), for scripts/v2/day0Main.ts (Day 0B) and scripts/v2/cv2Main.ts only.
//  A 429 that names a daily limit, or a wait of more than 5 minutes (a minute's allowance never takes that long: the day's is used up), stops the run cleanly.
//
// CR-46: what the window counts. Groq's own pages do not say whether a request's max_completion_tokens counts against the minute when it is sent (docs/rounds/CR-46-report.md
// quotes what they do say), but Qwen's refusals named it and the saved runs fit "a call counts as its input plus the most it may write, for a minute after it ended". So the
// two live scripts ask for count "requested": each answered call stays in the window as its real input tokens plus its maxOutputTokens (twice if it was repaired), from the
// moment it ended plus a safety margin, not as the tokens it used. count "used" (the CR-45c rule) stays the default so the CR-45c tests stand.
//  A 429 that names the token limit but gives no wait: wait until the window is empty (a full minute if it already is) and ask again; one of the 3 waits.
//  fitOutput: a call whose worst case alone is over the share gets a lower maxOutputTokens, never below 150% of the most that model's answered calls of that kind wrote.

export const DEFAULT_LIMIT = 6000;
export const SHARE = 0.9;
export const WINDOW_MS = 60_000;
export const MAX_WAITS = 3;
export const MAX_WAIT_MS = 300_000;
export const SAFETY_MS = 2000; // a call counts from the moment it ended plus this: the service's clock and ours are not the same
export const FLOOR_FACTOR = 1.5; // never write less than 150% of what answered calls of the kind wrote

export type Clock = { now: () => number; sleep: (ms: number) => Promise<void> };

export class DailyLimitStop extends Error {
  constructor(readonly model: string) {
    super(`The daily allowance of ${model} is used up.`);
  }
}

// CR-49 part D: the limit a saved answer's headers name (null when it names none: a failed answer, a header that is 0 or not a number)
export function limitOf(limits: Record<string, string> | undefined): number | null {
  const n = Number((limits?.["x-ratelimit-limit-tokens"] ?? "").replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

// CR-49 part D: the LAST limit seen in a model's saved answers, given in the order they were made (null when none names one). A pacer started with it paces the first call of a run
// against the model's real limit; with none saved it keeps DEFAULT_LIMIT until the first answer's header arrives.
export function lastLimitSeen(saved: { limits?: Record<string, string> }[]): number | null {
  let last: number | null = null;
  for (const s of saved) last = limitOf(s.limits) ?? last;
  return last;
}

export class Pacer {
  private events: { at: number; tokens: number }[] = [];
  private perMinute: number;
  constructor(
    private readonly clock: Clock,
    start?: number | null,
  ) {
    this.perMinute = start !== undefined && start !== null && start > 0 ? start : DEFAULT_LIMIT;
  }

  limit(): number {
    return this.perMinute;
  }

  observe(limits: Record<string, string> | undefined): void {
    const n = limitOf(limits);
    if (n !== null) this.perMinute = n;
  }

  // a call that started at `at` and used `tokens` (0 when not known)
  record(at: number, tokens: number): void {
    if (tokens > 0) this.events.push({ at, tokens }); // an ask that used nothing (a refusal) takes nothing from the minute
  }

  // how long until nothing is left in the window (0 when it is empty)
  drainMs(): number {
    const now = this.clock.now();
    const left = this.events.filter((e) => now - e.at < WINDOW_MS).map((e) => e.at + WINDOW_MS - now);
    return left.length === 0 ? 0 : Math.max(1, Math.max(...left));
  }

  async before(worst: number): Promise<void> {
    for (;;) {
      const now = this.clock.now();
      this.events = this.events.filter((e) => now - e.at < WINDOW_MS);
      if (this.events.length === 0) return;
      const used = this.events.reduce((n, e) => n + e.tokens, 0);
      if (used + worst <= SHARE * this.perMinute) return;
      const oldest = Math.min(...this.events.map((e) => e.at));
      await this.clock.sleep(Math.max(1, oldest + WINDOW_MS - now));
    }
  }
}

type Tokens = { usage: { inputTokens: number; outputTokens: number }; limits: Record<string, string>; repaired?: boolean };
type Failed = ModelCallError & { usage?: { inputTokens: number; outputTokens: number }; dailyLimit?: boolean };

export async function pacedCall<T extends Tokens>(o: {
  pacer: Pacer;
  model: string;
  worst: number;
  call: () => Promise<T>;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  log: (line: string) => void;
  maxWaits?: number;
  count?: "used" | "requested"; // CR-46: "requested" counts input tokens plus maxOut (see above); the default is the CR-45c rule
  maxOut?: number; // the maxOutputTokens the call is sent with; needed for count "requested"
}): Promise<{ ok: true; result: T } | { ok: false; error: Failed }> {
  const maxWaits = o.maxWaits ?? MAX_WAITS;
  const requested = o.count === "requested";
  let waits = 0;
  for (;;) {
    await o.pacer.before(o.worst);
    const startedAt = o.now();
    try {
      const result = await o.call();
      if (requested) o.pacer.record(o.now() + SAFETY_MS, result.usage.inputTokens + (o.maxOut ?? 0) * (result.repaired ? 2 : 1));
      else o.pacer.record(startedAt, result.usage.inputTokens + result.usage.outputTokens);
      o.pacer.observe(result.limits);
      return { ok: true, result };
    } catch (raised) {
      const error = raised as Failed;
      if (requested) o.pacer.record(o.now() + SAFETY_MS, error.usage ? error.usage.inputTokens + (o.maxOut ?? 0) : 0);
      else o.pacer.record(startedAt, error.usage ? error.usage.inputTokens + error.usage.outputTokens : 0);
      if (error.status === 429) {
        if (error.dailyLimit || (error.retryAfterMs !== undefined && error.retryAfterMs > MAX_WAIT_MS)) throw new DailyLimitStop(o.model);
        if (error.retryAfterMs !== undefined && waits < maxWaits) {
          waits++;
          o.log(`The service asked for a wait after a 429: ${Math.round(error.retryAfterMs / 1000)} s (wait ${waits} of ${maxWaits} for this call).`);
          await o.sleep(error.retryAfterMs);
          continue;
        }
        // CR-46: the token limit was named but no wait was: wait until our window is empty (a whole minute if it already is) and ask again
        if (error.retryAfterMs === undefined && (error.type === "tokens" || error.limitNamed) && waits < maxWaits) {
          waits++;
          const wait = o.pacer.drainMs() || WINDOW_MS;
          o.log(`The service named the token limit without a wait after a 429: waiting ${Math.round(wait / 1000)} s for the minute to empty (wait ${waits} of ${maxWaits} for this call).`);
          await o.sleep(wait);
          continue;
        }
      }
      return { ok: false, error };
    }
  }
}

// CR-46 part C.3: a call whose worst case (input estimate plus the most it may write) alone is over the share of the per-minute limit gets a lower maxOutputTokens so that it fits.
// `floor` is the most that model's answered calls of this kind wrote, or null when none has answered yet. The cut never goes below FLOOR_FACTOR times the floor; when it would, the
// run stops (stop) with a plain message. With no answered call of the kind there is nothing to size a cut by: the call goes as configured (the empty window lets it through).
export type Fit = { max: number; cut: boolean; note: string | null } | { stop: string };
export function fitOutput(o: { what: string; inputEstimate: number; configured: number; limit: number; floor: number | null }): Fit {
  const share = Math.floor(SHARE * o.limit);
  if (o.inputEstimate + o.configured <= share) return { max: o.configured, cut: false, note: null };
  if (o.floor === null) return { max: o.configured, cut: false, note: `${o.what}: its worst case (${o.inputEstimate + o.configured}) is over ${share}, and no earlier answer of its kind shows how much it writes: sent as configured (${o.configured}).` };
  const target = share - o.inputEstimate;
  const least = Math.ceil(FLOOR_FACTOR * o.floor);
  if (target < least) return { stop: `${o.what} cannot fit: its input (about ${o.inputEstimate} tokens) leaves ${Math.max(0, target)} to write under ${share}, and answered calls of its kind wrote up to ${o.floor} (the least allowed is ${least}).` };
  return { max: Math.min(target, o.configured), cut: true, note: `${o.what}: output limit lowered from ${o.configured} to ${Math.min(target, o.configured)} so that input (about ${o.inputEstimate}) plus output fits under ${share}.` };
}
