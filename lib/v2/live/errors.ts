import { SERVICE_MESSAGE, SHAPE_MESSAGE } from "../callModel";
import { CREDITS_USED_UP } from "./config";
import { LIVE_INTERNAL, LIVE_UNREACHED, TOKEN_CAP_REACHED } from "./wording";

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

// CR-74 (SILENT-1): what a failed check IS, for the page and for the server's log. liveFailure above told every failure without a status "not in the expected shape": a service that was not reached, a timeout
// and a mistake in our own code all read as a wrong answer, in the page and in the log. Now: the cap, credits, busy and another status are as before; a wrong shape (callModel's own, or two answers that do
// not make one CV reading) is as before; a call that failed with no status is "not reached"; anything else is a mistake inside the app, 500, logged by the kind of error and the file it came from. Never the
// error's message (it could carry a word of the CV or the ad) and never its stack beyond one file name and a line.
export type FailureKind = "cap" | "credits" | "busy" | "service" | "shape" | "unreached" | "internal";
export type DescribedFailure = LiveFailure & { kind: FailureKind; log: string };

const KIND_OF_ERROR = /^[A-Za-z][A-Za-z0-9]{0,39}$/;
const FRAME = /([\w.-]+\.(?:ts|tsx|js|mjs|cjs)):(\d+):\d+\)?\s*$/m;

function insideTheApp(raw: unknown): string {
  const name = (raw as { name?: unknown } | null)?.name;
  const stack = (raw as { stack?: unknown } | null)?.stack;
  const where = typeof stack === "string" ? FRAME.exec(stack.split("\n").slice(1).join("\n")) : null;
  return `v2 check: failed inside the app, ${typeof name === "string" && KIND_OF_ERROR.test(name) ? name : "Error"}${where ? ` at ${where[1]}:${where[2]}` : ""}`;
}

export function describeFailure(raw: unknown): DescribedFailure {
  const named = liveFailure(raw);
  const status = (raw as { status?: unknown } | null)?.status;
  const message = (raw as { message?: unknown } | null)?.message;
  if (raw instanceof TokenCapStop) return { ...named, kind: "cap", log: "v2 check: stopped at the token cap" };
  if (typeof status === "number") return { ...named, kind: named.credits ? "credits" : status === 429 ? "busy" : "service", log: `v2 check: AI service error, status ${status}` };
  if (message === SHAPE_MESSAGE) return { ...named, kind: "shape", log: "v2 check: the answer was not in the expected shape" };
  if (message === SERVICE_MESSAGE) return { status: 502, message: LIVE_UNREACHED, credits: false, kind: "unreached", log: "v2 check: the AI service could not be reached" };
  return { status: 500, message: LIVE_INTERNAL, credits: false, kind: "internal", log: insideTheApp(raw) };
}
