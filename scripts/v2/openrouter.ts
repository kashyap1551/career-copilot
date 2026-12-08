import { createGroq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import type { Generate } from "../../lib/v2/callModel";
import { V2_SETTINGS } from "../../lib/v2/models";
import { keepingWords } from "./failureWords";

// CR-50 part C: OpenRouter as a second provider, FOR THE SCRIPTS ONLY (the app keeps Groq; the privacy inventory forbids an external address and any network entry in lib/ and app/,
// tests/privacyInventory.test.ts I3, so this lives in scripts/). The same SDK provider speaks to OpenRouter's OpenAI-compatible endpoint (no new dependency); a fetch wrapper adds, to EVERY
// request body, the per-request provider preferences of OpenRouter's docs (https://openrouter.ai/docs/guides/routing/provider-selection, read 2026-12-07): `zdr: true` ("Restrict routing to
// only ZDR (Zero Data Retention) endpoints") and `data_collection: "deny"` ("use only providers which do not collect user data"). A request that no ZDR endpoint can serve fails; it is never
// asked again without the option: the option is added by the wrapper below, which has no way to leave it out. The key is OPENROUTER_API_KEY, read only by the process, as Groq's key is.
export const OPENROUTER_URL = "https://openrouter.ai/api/v1";
export const OPENROUTER_PROVIDER_PREFERENCES = { zdr: true, data_collection: "deny" } as const;

// the request body with the privacy preferences set (and the model's own extra fields); throws on a body that is not a JSON object: nothing is sent without the option
export function withOpenRouterPrivacy(body: unknown, extra: Record<string, unknown> = {}): string {
  if (typeof body !== "string") throw new Error("An OpenRouter request must have a JSON text body.");
  const parsed: unknown = JSON.parse(body);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("An OpenRouter request must have a JSON object body.");
  const given = (parsed as { provider?: unknown }).provider;
  const provider = given !== null && typeof given === "object" && !Array.isArray(given) ? (given as Record<string, unknown>) : {};
  return JSON.stringify({ ...extra, ...(parsed as object), provider: { ...provider, ...OPENROUTER_PROVIDER_PREFERENCES } });
}

export function openRouterFetch(inner: typeof fetch, extra: Record<string, unknown> = {}): typeof fetch {
  return (input, init) => inner(input, { ...init, body: withOpenRouterPrivacy(init?.body, extra) });
}

// The Generate of the scripts: a model with `provider: "openrouter"` goes to OpenRouter with the option in every request; any other goes to Groq, as lib/v2/callModel.ts does by itself.
// `fetch` is for tests only (a stand-in that records the requests).
export function makeGenerate(options: { fetch?: typeof fetch } = {}): Generate {
  return keepingWords(async ({ model, system, prompt, schema, maxOutputTokens }) => { // CR-59: a refusal's words are kept for the failed record
    const viaOpenRouter = model.provider === "openrouter";
    const provider = viaOpenRouter
      ? createGroq({ apiKey: process.env.OPENROUTER_API_KEY, baseURL: OPENROUTER_URL, fetch: openRouterFetch(options.fetch ?? fetch, model.openrouterBody) })
      : createGroq({ apiKey: process.env.GROQ_API_KEY, ...(options.fetch ? { fetch: options.fetch } : {}) });
    return generateText({
      model: provider(model.id),
      instructions: system,
      output: Output.object({ schema }),
      temperature: V2_SETTINGS.temperature,
      seed: V2_SETTINGS.seed,
      maxRetries: V2_SETTINGS.maxRetries,
      maxOutputTokens,
      ...(model.providerOptions && !viaOpenRouter ? { providerOptions: model.providerOptions } : {}),
      prompt,
    });
  });
}
