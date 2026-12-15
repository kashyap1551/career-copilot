// CR-87: which service answers. Pure: reads settings, no AI, no network. Read when called, never at load.
//   AI_PROVIDER        "anthropic": the Anthropic API directly. Unset or anything else: OpenRouter, as before.
//   ANTHROPIC_API_KEY  server only, read only by lib/v2/ai/anthropicModel.ts. With AI_PROVIDER=anthropic and no key, nothing is sent: the request is refused with a clear message.
// BEFORE the owner switches to "anthropic": the privacy page says every request asks OpenRouter for Zero Data Retention (lib/privacy/messagesV2.ts, V2_P1, V2_P4, V2_P9). Those words stop being true and
// need new, approved ones first (docs/market/WORDS-TO-APPROVE.md).

import { liveModelId, type Env } from "../live/config";
import { STEP_CONFIG, type AiStep } from "./steps";

export type AiProvider = "openrouter" | "anthropic";

export const aiProvider = (env: Env = process.env): AiProvider => (env.AI_PROVIDER?.trim().toLowerCase() === "anthropic" ? "anthropic" : "openrouter");

export const keyName = (env: Env = process.env) => (aiProvider(env) === "anthropic" ? "ANTHROPIC_API_KEY" : "OPENROUTER_API_KEY");

export const hasKey = (env: Env = process.env): boolean => Boolean(env[keyName(env)]?.trim());

export const modelFor = (step: AiStep, env: Env = process.env): string => (aiProvider(env) === "anthropic" ? STEP_CONFIG[step].anthropic.model : liveModelId(env));
