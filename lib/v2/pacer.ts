import type { ModelCallError } from "./callModel";

// CR-45c part D.2: the pacing and the waiting of the two live scripts (Day 0B and CV-2). Pure but for the clock and the sleep it is given; no AI call here.
//
//  Pacing: before each call, wait until this model's tokens in the last 60 seconds, plus this call's worst case, are at most 90% of its per-minute limit. The limit is
//  read from Groq's header x-ratelimit-limit-tokens; until the first header is seen it is 6,000. An empty window never waits (the worst case alone could pass the share,
//  and waiting would not help).
//  After a 429 that names a wait (the retry-after header): wait that time and ask again, up to 3 waits for one call. This is an exception to "a stopped real AI call is
//  never retried" (CLAUDE.md, CR-45c), for scripts/v2/day0Main.ts (Day 0B) and scripts/v2/cv2Main.ts only.
//  A 429 that names a daily limit, or a wait of more than 5 minutes (a minute's allowance never takes that long: the day's is used up), stops the run cleanly.

export const DEFAULT_LIMIT = 6000;
export const SHARE = 0.9;
export const WINDOW_MS = 60_000;
export const MAX_WAITS = 3;
export const MAX_WAIT_MS = 300_000;

export type Clock = { now: () => number; sleep: (ms: number) => Promise<void> };

export class DailyLimitStop extends Error {
  constructor(readonly model: string) {
    super(`The daily allowance of ${model} is used up.`);
  }
}

export class Pacer {
  private events: { at: number; tokens: number }[] = [];
  private perMinute = DEFAULT_LIMIT;
  constructor(private readonly clock: Clock) {}

  limit(): number {
    return this.perMinute;
  }

  observe(limits: Record<string, string> | undefined): void {
    const n = Number((limits?.["x-ratelimit-limit-tokens"] ?? "").replace(/,/g, ""));
    if (Number.isFinite(n) && n > 0) this.perMinute = n;
  }

  // a call that started at `at` and used `tokens` (0 when not known)
  record(at: number, tokens: number): void {
    if (tokens > 0) this.events.push({ at, tokens }); // an ask that used nothing (a refusal) takes nothing from the minute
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

type Tokens = { usage: { inputTokens: number; outputTokens: number }; limits: Record<string, string> };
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
}): Promise<{ ok: true; result: T } | { ok: false; error: Failed }> {
  const maxWaits = o.maxWaits ?? MAX_WAITS;
  let waits = 0;
  for (;;) {
    await o.pacer.before(o.worst);
    const startedAt = o.now();
    try {
      const result = await o.call();
      o.pacer.record(startedAt, result.usage.inputTokens + result.usage.outputTokens);
      o.pacer.observe(result.limits);
      return { ok: true, result };
    } catch (raised) {
      const error = raised as Failed;
      o.pacer.record(startedAt, error.usage ? error.usage.inputTokens + error.usage.outputTokens : 0);
      if (error.status === 429) {
        if (error.dailyLimit || (error.retryAfterMs !== undefined && error.retryAfterMs > MAX_WAIT_MS)) throw new DailyLimitStop(o.model);
        if (error.retryAfterMs !== undefined && waits < maxWaits) {
          waits++;
          o.log(`The service asked for a wait after a 429: ${Math.round(error.retryAfterMs / 1000)} s (wait ${waits} of ${maxWaits} for this call).`);
          await o.sleep(error.retryAfterMs);
          continue;
        }
      }
      return { ok: false, error };
    }
  }
}
