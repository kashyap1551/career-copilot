import { APICallError, RetryError } from "ai";

// CR-33 (after the first eval, where two calls failed with Groq's status 400 and nothing said why): what may be recorded about an error of the AI service.
// Only its status, its error TYPE and CODE when they are short plain identifiers, and the LENGTH of a rejected output. Never the message, never the
// rejected output, never anything of the request. SERVER AND SCRIPTS ONLY.

export type ServiceError = { status: number | undefined; type?: string; code?: string; rejected?: number };

const IDENTIFIER = /^[a-z][a-z0-9_]{0,59}$/;
const LIMIT_NAMED = /max(imum)?[ _-]completion[ _-]tokens|max_tokens/i;

export function serviceError(raw: unknown): { info: ServiceError; limitNamed: boolean } | null {
  const error = RetryError.isInstance(raw) && raw.lastError !== undefined ? raw.lastError : raw;
  if (!APICallError.isInstance(error)) return null;
  let body: { type?: unknown; code?: unknown; failed_generation?: unknown; message?: unknown } = {};
  try {
    body = (JSON.parse(error.responseBody ?? "") as { error?: typeof body }).error ?? {};
  } catch {
    // not JSON: only the status is known
  }
  const word = (v: unknown) => (typeof v === "string" && IDENTIFIER.test(v) ? v : undefined);
  const type = word(body.type);
  const code = word(body.code);
  const rejected = typeof body.failed_generation === "string" ? body.failed_generation.length : undefined;
  return {
    info: { status: error.statusCode, ...(type ? { type } : {}), ...(code ? { code } : {}), ...(rejected !== undefined ? { rejected } : {}) },
    // the message is only LOOKED AT for the name of the output limit; none of it is kept
    limitNamed: typeof body.message === "string" && LIMIT_NAMED.test(body.message),
  };
}

// CR-39: how long the service asks to be left alone, from its retry-after header, in milliseconds. Only a plain number of seconds counts; null otherwise.
export function retryAfterMs(raw: unknown): number | null {
  const error = RetryError.isInstance(raw) && raw.lastError !== undefined ? raw.lastError : raw;
  if (!APICallError.isInstance(error)) return null;
  const value = error.responseHeaders?.["retry-after"]?.trim() ?? "";
  return /^\d+(\.\d+)?$/.test(value) ? Math.ceil(Number(value) * 1000) : null;
}

// CR-45c: does a 429 name the DAY's allowance (tokens or requests per day)? The message is only looked at; none of it is kept.
const DAILY = /per day|\((?:TPD|RPD)\)/i;
export function dailyLimitNamed(raw: unknown): boolean {
  const error = RetryError.isInstance(raw) && raw.lastError !== undefined ? raw.lastError : raw;
  if (!APICallError.isInstance(error)) return false;
  try {
    const message = (JSON.parse(error.responseBody ?? "") as { error?: { message?: unknown } }).error?.message;
    return typeof message === "string" && DAILY.test(message);
  } catch {
    return false;
  }
}

// CR-46 part B.1: the words of a 429 (the limit, what was used, what was requested), kept for the failed record. Only for a 429; the organisation id is removed; at most 400 characters.
// A 429 body holds no CV or ad text; the message only is read, never the request or any "failed_generation".
const ORGANISATION = /org_[A-Za-z0-9]+/g;
export function serviceMessage(raw: unknown): string | null {
  const error = RetryError.isInstance(raw) && raw.lastError !== undefined ? raw.lastError : raw;
  if (!APICallError.isInstance(error) || error.statusCode !== 429) return null;
  try {
    const message = (JSON.parse(error.responseBody ?? "") as { error?: { message?: unknown } }).error?.message;
    if (typeof message !== "string") return null;
    return message.replace(ORGANISATION, "[organisation id removed]").replace(/\s+/g, " ").trim().slice(0, 400) || null;
  } catch {
    return null;
  }
}

export const serviceWords = (e: ServiceError) =>
  `status ${e.status ?? "unknown"}${e.type ? `, type ${e.type}` : ""}${e.code ? `, code ${e.code}` : ""}${e.rejected !== undefined ? `, rejected output ${e.rejected} characters` : ""}`;
