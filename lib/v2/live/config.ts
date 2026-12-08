// CR-54 part C: the settings of v2 in the app, behind a switch. Pure: no AI, no network, no file. Read when called, never at load (as lib/ai/enabled.ts).
//   V2_ENABLED         "true" turns the v2 check on (any case, spaces allowed); unset or anything else: off, and v1 is as it was.
//   V2_MODEL           the model, an OpenRouter id; default anthropic/claude-sonnet-5.5 (model B of SET-2, docs/v2/SET-2-PLAN.md).
//   V2_DAILY_CHECK_CAP the most checks a server instance answers a day; default 20.
//   OPENROUTER_API_KEY the key, read only by lib/v2/live/openrouterModel.ts, never logged, never sent to the browser.

export type Env = Record<string, string | undefined>;

export const LIVE_DEFAULT_MODEL = "anthropic/claude-sonnet-5.5";
export const DAILY_CAP_DEFAULT = 20;

export const liveEnabled = (env: Env = process.env): boolean => env.V2_ENABLED?.trim().toLowerCase() === "true";

export function liveModelId(env: Env = process.env): string {
  const raw = env.V2_MODEL?.trim();
  return raw ? raw : LIVE_DEFAULT_MODEL;
}

export function dailyCheckCap(env: Env = process.env): number {
  const raw = env.V2_DAILY_CHECK_CAP?.trim();
  return raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : DAILY_CAP_DEFAULT;
}

// Every request carries these three (OpenRouter's per-request provider preferences): no provider that collects data, only endpoints with Zero Data Retention, and only providers that support every parameter sent.
export const PROVIDER_OPTIONS = { data_collection: "deny", zdr: true, require_parameters: true } as const;

// CR-61b: the most characters version 2 takes (the owner's decision, 2026-12-08). A CV is counted as the sum of its lines, an ad without the spaces around it. The page and the server turn a longer one
// away before anything is sent. Version 1 has its own limits (lib/cv/limits.ts, lib/schemas/job.ts).
export const V2_MAX_CV_CHARS = 8_000;
export const V2_MAX_AD_CHARS = 8_000;

// The output limits of the four calls. CR-60: the CV is read in two calls, "cv" and "cvfacts". "cvfacts" has SET-2's (scripts/v2/set2Main.ts OUT).
// CR-61 and CR-61b: "cv" and "ad" have room for a CV and an ad at their limits with 25% to spare: the owner's CV in SET-2 (3,554 characters) wrote 2,258 tokens, and SET-2's longest ad (6,664
// characters) wrote 4,057 (tests/v2live/config.test.ts, LC9).
// CR-61b: "match" too (was 3,500): the matching on that longest ad wrote 2,988, which for 8,000 characters is 3,588, more than the old room.
export const LIVE_OUT = { cv: 6500, cvfacts: 2500, ad: 6500, match: 4500 } as const;

// CR-60 part C: the most tokens one check may use. Asked before every request (a repair too): the total so far plus the request's worst case, which is the input estimate (lib/v2/budget.ts) plus
// LIVE_INPUT_ALLOWANCE plus the output limit. The allowance is for what the estimate does not see, the answer shape and its framing: SET-2's real calls took up to 1,317 more input tokens than the
// estimate of their instructions and text.
export const LIVE_TOKEN_CAP = 40_000; // CR-61b: was 35,000; the owner's decision with the 8,000-character limits
export const LIVE_INPUT_ALLOWANCE = 1_500;

// Dollars per million tokens, in and out, of the default model, as read by the reviewer on 2026-12-07 (they may change). A model that is not here has no known price: the log says so.
export const LIVE_PRICES: Record<string, { inPerM: number; outPerM: number }> = { [LIVE_DEFAULT_MODEL]: { inPerM: 2, outPerM: 10 } };

// The owner's words for the stop on 402 and 403 (CR-54 part C).
export const CREDITS_USED_UP = "The AI credits for this site are used up for now. Try again later.";

// ---- what OpenRouter's public endpoints list said about the default model ------------------------------------------------------------------------------------------------------------------------
// Read by Claude Code on 2026-12-07 (OpenRouter's list of endpoints for the model, and its list of Zero Data Retention endpoints; no key, no text of anyone's). The parameters are the field
// "supported_parameters" of each endpoint, as listed that day, sorted. Pinned so that a request never carries a parameter the endpoints do not list (the same way as Pipefinch's PF-38).
export const ENDPOINTS_READ_ON = "2026-12-07";
const COMMON = ["include_reasoning", "max_tokens", "reasoning", "reasoning_effort", "response_format", "stop", "tool_choice", "tools", "verbosity"];
export const PINNED_ENDPOINTS: readonly { provider: string; zdr: boolean; parameters: readonly string[] }[] = [
  { provider: "Google", zdr: true, parameters: [...COMMON, "structured_outputs"] },
  { provider: "Amazon Bedrock", zdr: true, parameters: COMMON },
  { provider: "Azure", zdr: false, parameters: [...COMMON, "max_completion_tokens", "structured_outputs"] },
  { provider: "Claude Platform on AWS", zdr: false, parameters: COMMON },
  { provider: "Anthropic", zdr: false, parameters: [...COMMON, "structured_outputs"] },
];

// The parameters a request may carry: the ones every endpoint with Zero Data Retention lists, of the two this code needs (the output limit and the response format). Nothing else is sent.
export const SAFE_PARAMETERS = ["max_tokens", "response_format"] as const;
// The keys of the request body the official package builds for one call: the model, the messages, the two parameters above and the provider options.
export const ALLOWED_BODY_KEYS = ["model", "messages", "max_tokens", "response_format", "provider"] as const;
