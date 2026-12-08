import { APICallError, RetryError } from "ai";
import type { FailureWords, Generate } from "../../lib/v2/callModel";

// CR-59 part B: SCRIPTS ONLY. What is kept of a refused call, so that the next time the reason is known: the service's own message and, for OpenRouter, the provider's name and its own message.
// ONLY in the git-ignored record under local-data/ and in the terminal: never in docs/ or a results file (they keep "status 400" plus type and code). The app keeps CR-33's rule and never imports this.
// Never the request, never a "failed_generation", never any output.

const KEPT = (status: number) => [400, 404, 413, 422, 429].includes(status) || (status >= 500 && status <= 599);
const ORGANISATION = /org[_-][A-Za-z0-9]{6,}/g;
const OTHER_ID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

function cut(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  return v.replace(ORGANISATION, "[organisation id removed]").replace(OTHER_ID, "[id removed]").replace(/\s+/g, " ").trim().slice(0, 400) || undefined;
}

const record = (v: unknown): Record<string, unknown> => (v !== null && typeof v === "object" ? (v as Record<string, unknown>) : {});

// error.metadata.raw of OpenRouter: the provider's answer. If it is JSON, only its message is taken (the rest could hold anything); broken JSON gives nothing; plain text is the message.
function providerMessageOf(raw: unknown): string | undefined {
  let parsed = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return /^\s*[[{]/.test(raw) ? undefined : cut(raw);
    }
    if (typeof parsed === "string") return cut(parsed);
  }
  const body = record(parsed);
  return cut(record(body.error).message) ?? cut(body.message);
}

export function failureWords(thrown: unknown): FailureWords | null {
  const error = RetryError.isInstance(thrown) && thrown.lastError !== undefined ? thrown.lastError : thrown;
  if (!APICallError.isInstance(error) || error.statusCode === undefined || !KEPT(error.statusCode)) return null;
  let body: Record<string, unknown>;
  try {
    body = record(record(JSON.parse(error.responseBody ?? "")).error);
  } catch {
    return null;
  }
  const metadata = record(body.metadata);
  const message = cut(body.message);
  const provider = cut(metadata.provider_name);
  const providerMessage = providerMessageOf(metadata.raw);
  const words = { ...(message ? { message } : {}), ...(provider ? { provider } : {}), ...(providerMessage ? { providerMessage } : {}) };
  return Object.keys(words).length > 0 ? words : null;
}

// the scripts' generate: the same call, and a refusal carries its words on to callModel
export const keepingWords =
  (generate: Generate): Generate =>
  async (args) => {
    try {
      return await generate(args);
    } catch (error) {
      const words = failureWords(error);
      if (words) Object.assign(error as object, { failureWords: words });
      throw error;
    }
  };

// the one line of the terminal for a failed call
export function failedLine(call: string, status: number | undefined, words?: FailureWords): string {
  const said = words?.providerMessage ?? words?.message;
  return `${call}: status ${status ?? "none"}${words?.provider ? ` (provider ${words.provider})` : ""}${said ? `: ${said}` : ""}\n`;
}
