// CR-87: the one place that picks the service behind a `Generate`, from AI_PROVIDER. SERVER ONLY. The route hands in how to reach OpenRouter, so each route that can send there names it itself.

import type { Generate } from "../callModel";
import type { Env } from "../live/config";
import { makeAnthropicGenerate } from "./anthropicModel";
import { aiProvider } from "./provider";

export const generateFor = (openrouter: () => Generate, env: Env = process.env): Generate => (aiProvider(env) === "anthropic" ? makeAnthropicGenerate({ env }) : openrouter());
