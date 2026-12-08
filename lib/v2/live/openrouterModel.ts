import { createOpenRouter, type OpenRouterProviderSettings } from "@openrouter/ai-sdk-provider";
import { APICallError, generateText, Output } from "ai";
import type { Generate } from "../callModel";
import { PROVIDER_OPTIONS, type Env } from "./config";

// CR-54 part C: the ONE file of app/ and lib/ that imports OpenRouter's official package (@openrouter/ai-sdk-provider 3.1.0; tests/privacyInventory.test.ts allows exactly this). The request is made by
// the package, never by a hand-written network call. SERVER ONLY: it reads OPENROUTER_API_KEY.
//
//  - Every request carries `provider: { data_collection: "deny", zdr: true, require_parameters: true }` (PROVIDER_OPTIONS); there is no way to leave it out.
//  - Only the output limit and the response format are sent as parameters (SAFE_PARAMETERS): no temperature, no seed, no top_p, because the endpoints list none of them
//    (docs: lib/v2/live/config.ts, PINNED_ENDPOINTS).
//  - No retry by the package (maxRetries 0). The answer is checked by lib/v2/callModel.ts, which asks once more if it is not valid JSON for the schema (both calls count).
//  - An answer with status 200 that carries an error is a FAILED call: it is thrown with the error's own code as its status (502 if it has none).
//  - `settings` is for the tests only: they hand the package a stand-in for the network.

function codeInside(error: APICallError): number {
  const code = (error.data as { code?: unknown } | null | undefined)?.code;
  const n = typeof code === "number" ? code : typeof code === "string" && /^\d+$/.test(code) ? Number(code) : NaN;
  return n >= 400 && n <= 599 ? n : 502;
}

// Never copies the service's message: a new error with only the status.
function insideA200(error: unknown): unknown {
  if (!APICallError.isInstance(error) || error.statusCode !== 200) return error;
  return new APICallError({ message: "The AI service answered with an error.", url: "openrouter", requestBodyValues: {}, statusCode: codeInside(error) });
}

export function makeLiveGenerate(opts: { env?: Env; settings?: Partial<OpenRouterProviderSettings> } = {}): Generate {
  return async ({ model, system, prompt, schema, maxOutputTokens }) => {
    const env = opts.env ?? process.env;
    const provider = createOpenRouter({ apiKey: env.OPENROUTER_API_KEY, ...opts.settings });
    try {
      return await generateText({
        model: provider.chat(model.id, { provider: { ...PROVIDER_OPTIONS } }),
        instructions: system,
        output: Output.object({ schema }),
        maxRetries: 0,
        maxOutputTokens,
        prompt,
      });
    } catch (error) {
      throw insideA200(error);
    }
  };
}
