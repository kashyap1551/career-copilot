// CR-87: the one log line of an AI call: step, prompt version, model, tokens in and out, cost in US dollars, time. An ALLOWLIST, like lib/v2/live/callLog.ts: built field by field, and a value that is not of
// its field's own kind is written as null, so no word of a CV or an ad can come out. Pure: it writes nothing.

import { AI_STEPS, costMicro, PRICES_PER_M, type AiStep } from "./steps";

export type AiCall = {
  step: AiStep;
  promptVersion: string; // the first 10 hex digits of the hash of the step's instructions
  model: string;
  ok: boolean;
  status: number | null;
  inputTokens: number;
  outputTokens: number;
  ms: number;
};

const HASH = /^[0-9a-f]{10}$/;
const count = (v: unknown) => (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : null);

export function aiCallLine(e: AiCall): string {
  const model = Object.hasOwn(PRICES_PER_M, e.model) ? e.model : null;
  const inputTokens = count(e.inputTokens);
  const outputTokens = count(e.outputTokens);
  const micro = model !== null && inputTokens !== null && outputTokens !== null ? costMicro(model, inputTokens, outputTokens) : null;
  return JSON.stringify({
    event: "ai-call",
    step: AI_STEPS.find((s) => s === e.step) ?? null,
    promptVersion: typeof e.promptVersion === "string" && HASH.test(e.promptVersion) ? e.promptVersion : null,
    model,
    ok: typeof e.ok === "boolean" ? e.ok : null,
    status: count(e.status),
    inputTokens,
    outputTokens,
    costUsd: micro === null ? null : micro / 1_000_000,
    ms: count(e.ms),
  });
}
