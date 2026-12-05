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

export const serviceWords = (e: ServiceError) =>
  `status ${e.status ?? "unknown"}${e.type ? `, type ${e.type}` : ""}${e.code ? `, code ${e.code}` : ""}${e.rejected !== undefined ? `, rejected output ${e.rejected} characters` : ""}`;
