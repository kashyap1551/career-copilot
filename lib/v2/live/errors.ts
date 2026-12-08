import { CREDITS_USED_UP } from "./config";
import { TOKEN_CAP_REACHED } from "./wording";

// CR-54 part C: what a failed call of the AI service says to the person. Only the call's status is used, never the service's own words (they could echo the text). 402 and 403 are a clean stop
// with the owner's words. The sentences for 429, a wrong shape and another status are the ones v1 already shows (lib/ai/errors.ts).
export type LiveFailure = { status: number; message: string; credits: boolean };

// CR-60 part C: the check stopped itself, before a request that could have taken it past the token cap. Not a failure of the AI service.
export class TokenCapStop extends Error {
  constructor() {
    super("The check stopped at its token cap.");
  }
}

export function liveFailure(raw: unknown): LiveFailure {
  if (raw instanceof TokenCapStop) return { status: 413, message: TOKEN_CAP_REACHED, credits: false };
  const status = (raw as { status?: unknown } | null)?.status;
  if (status === 402 || status === 403) return { status: 503, message: CREDITS_USED_UP, credits: true };
  if (status === 429) return { status: 429, message: "The AI service is busy right now. Please try again in a minute.", credits: false };
  if (typeof status === "number") return { status: 502, message: `The AI service had a problem (status ${status}). Please try again.`, credits: false };
  return { status: 502, message: "The AI answered, but not in the expected shape. Please try again.", credits: false };
}
