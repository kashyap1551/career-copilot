// CR-60 part D: the one log line of each AI call of the app's v2 check. An ALLOWLIST: the line is built field by field from these names only, and a value that is not of its field's own kind is written as
// null. So no CV or ad text, no name, no quote, no access code and no address can come out, whatever is handed in. Pure: it writes nothing; the route's console.log does (app/api/v2/check/route.ts).

export const CALL_STEPS = ["cv", "cvfacts", "ad", "match"] as const;
export type CallStep = (typeof CALL_STEPS)[number];
export type CallLog = {
  step: CallStep;
  model: string; // the OpenRouter id of the model, from the server's settings
  promptHash: string; // the hash of the instruction texts (lib/v2/promptsF.ts)
  ok: boolean;
  status: number | null; // the AI service's status of a failed call
  ms: number;
  tokensIn: number; // both answers of a repaired call
  tokensOut: number;
  repaired: boolean; // a second request was made because the first answer was not of the shape
  checkTokens: number; // the total of this check so far, as the token cap counts it
};

const MODEL_ID = /^[a-z0-9-]{1,40}\/[a-z0-9._:-]{1,60}$/;
const HASH = /^[0-9a-f]{10}$/;

const flag = (v: unknown) => (typeof v === "boolean" ? v : null);
const count = (v: unknown) => (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : null);
const text = (v: unknown, shape: RegExp) => (typeof v === "string" && shape.test(v) ? v : null);

export function callLine(e: CallLog): string {
  return JSON.stringify({
    event: "v2-call",
    step: CALL_STEPS.find((s) => s === e.step) ?? null,
    model: text(e.model, MODEL_ID),
    promptHash: text(e.promptHash, HASH),
    ok: flag(e.ok),
    status: count(e.status),
    ms: count(e.ms),
    tokensIn: count(e.tokensIn),
    tokensOut: count(e.tokensOut),
    repaired: flag(e.repaired),
    checkTokens: count(e.checkTokens),
  });
}
