// CR-87: EVERY model choice of the app's AI steps, in this one file, one entry per step. Pure: no AI, no network.
//   cv, cvfacts, ad, match   the four calls of the check (lib/v2/live/pipeline.ts)
//   skillMap                 Market view: one standard skill name for each requirement (lib/market/mapping.ts)
//   skillGroup               Market view (CR-100): ALL saved ads' skill requirements grouped by skill in one pass (lib/v2/market/group.ts). Replaces skillMap in the app; skillMap stays only for the scripts that
//                            scored it (CR-87 to CR-96)
//   gapPlan                  Market view: advice for the must-haves not fully met (lib/market/gap.ts)
//   interviewPrep            Interview prep: 8 likely questions with outlines from the CV's lines (lib/v2/interview/plan.ts, CR-90)
// Which service answers is the setting AI_PROVIDER (lib/v2/ai/provider.ts). The default is OpenRouter, and through OpenRouter every step uses the one live model (V2_MODEL, default Claude Sonnet 5.5),
// because that is the only model whose OpenRouter endpoints are pinned (lib/v2/live/config.ts). The `anthropic` column is used only when AI_PROVIDER is "anthropic".
// maxTokens is sent on every call. The four check steps keep the output limits measured for them (LIVE_OUT).
// thinking "off": the model answers without thinking first, so the whole output limit is for the answer (on Haiku: thinking "disabled"; on Sonnet 5.5: "between_tools"). Both are allowed at effort high or
// below (platform.claude.com/docs/en/build-with-claude/effort, read 2026-12-11).

import { LIVE_OUT } from "../live/config";

export const HAIKU = "claude-haiku-5-5";
export const SONNET = "claude-sonnet-5-5";
export type AnthropicModelId = typeof HAIKU | typeof SONNET;

export const AI_STEPS = ["cv", "cvfacts", "ad", "match", "skillMap", "gapPlan", "interviewPrep", "skillGroup"] as const;
export type AiStep = (typeof AI_STEPS)[number];

export type StepConfig = { anthropic: { model: AnthropicModelId; effort: "low" | "medium" | "high" }; maxTokens: number };

export const STEP_CONFIG: Record<AiStep, StepConfig> = {
  cv: { anthropic: { model: HAIKU, effort: "medium" }, maxTokens: LIVE_OUT.cv }, // extraction
  cvfacts: { anthropic: { model: HAIKU, effort: "medium" }, maxTokens: LIVE_OUT.cvfacts }, // extraction
  ad: { anthropic: { model: HAIKU, effort: "medium" }, maxTokens: LIVE_OUT.ad }, // extraction
  match: { anthropic: { model: SONNET, effort: "medium" }, maxTokens: LIVE_OUT.match }, // the fit check
  skillMap: { anthropic: { model: HAIKU, effort: "low" }, maxTokens: 2000 }, // mapping
  gapPlan: { anthropic: { model: SONNET, effort: "medium" }, maxTokens: 4000 }, // the gap plan
  interviewPrep: { anthropic: { model: SONNET, effort: "medium" }, maxTokens: 6000 }, // interview prep; CR-92: was 3,500, and one answer of CR-91 used 3,371
  skillGroup: { anthropic: { model: SONNET, effort: "medium" }, maxTokens: 8000 }, // CR-100: the grouping of every saved ad's skills; 8,000 holds the answer for 600 requirements (docs/market/CR-100-COST.md)
};

// US dollars per million tokens, in and out. Anthropic's price page, read 2026-12-11 (the same as the round gave). Haiku's is the price for prompts up to 100,000 tokens; every prompt here is under that
// (lib/v2/ai/anthropicModel.ts refuses a longer one). The OpenRouter id is the reviewer's price of 2026-12-07.
export const PRICES_PER_M: Record<string, { inPerM: number; outPerM: number }> = {
  [HAIKU]: { inPerM: 0.1, outPerM: 0.5 },
  [SONNET]: { inPerM: 2, outPerM: 10 },
  "anthropic/claude-sonnet-5.5": { inPerM: 2, outPerM: 10 },
};

// millionths of a dollar; null when the model's price is not known
export function costMicro(model: string, inputTokens: number, outputTokens: number): number | null {
  const price = PRICES_PER_M[model];
  return price ? Math.round(inputTokens * price.inPerM + outputTokens * price.outPerM) : null;
}
