import type { V2Model } from "./models";
import type { Bar } from "./score";

// CR-50 part D: Day 0C, the last model test. Pure: the models, their prices, the dollar cap and the decision rule. No AI call, no network here (docs/v2/DAY0C-PLAN.md).

// Prices in dollars per million tokens (input, output), as read by the reviewer on 2026-12-07. PRICES MAY CHANGE: the run prints them and its estimate before any call.
// Qwen: the reviewer's instruction was to check openrouter.ai and, if the model is not listed, to use Groq (free tier, $0) and say so. See docs/v2/DAY0C-PLAN.md for what the check showed.
export type Day0cModel = { name: string; model: V2Model; inPerM: number; outPerM: number; via: "openrouter" | "groq" };
export const DAY0C_MODELS: readonly Day0cModel[] = [
  { name: "Qwen", model: { id: "qwen/qwen3.8-27b" }, inPerM: 0, outPerM: 0, via: "groq" },
  { name: "gpt-oss-120b", model: { id: "openai/gpt-oss-120b", provider: "openrouter", openrouterBody: { reasoning: { effort: "low" } } }, inPerM: 0.33, outPerM: 0.71, via: "openrouter" },
  { name: "Claude Haiku 5.5", model: { id: "anthropic/claude-haiku-5.5", provider: "openrouter" }, inPerM: 0.1, outPerM: 0.5, via: "openrouter" },
  { name: "Claude Sonnet 5.5", model: { id: "anthropic/claude-sonnet-5.5", provider: "openrouter" }, inPerM: 2, outPerM: 10, via: "openrouter" },
];
export const LABELS = ["A", "B", "C", "D"] as const;
export type Label = (typeof LABELS)[number];
export const COST_CAP_USD = 3;
export const OPENROUTER_FALLBACK_TOKENS_A_MINUTE = 60_000; // when OpenRouter's answer headers give no limit
export const DAY0C_HASH = "005a88c15d"; // Day 0B's prompts, unchanged

// microdollars, so that no sum of prices is rounded in a comparison
export const microDollars = (m: Day0cModel, inputTokens: number, outputTokens: number): number => Math.ceil(inputTokens * m.inPerM + outputTokens * m.outPerM);
export const dollars = (micro: number): string => `$${(micro / 1_000_000).toFixed(2)}`;

// The hard cap, checked at the worst case before each call, as the token cap is. The worst case counts the repair call too (the answer is asked once more if it is not valid).
export class CostCap {
  private spent = 0;
  constructor(private readonly capMicro = COST_CAP_USD * 1_000_000) {}
  spentMicro(): number {
    return this.spent;
  }
  worstMicro(m: Day0cModel, inputEstimate: number, maxOutput: number): number {
    return 2 * microDollars(m, inputEstimate, maxOutput);
  }
  allows(m: Day0cModel, inputEstimate: number, maxOutput: number): boolean {
    return this.spent + this.worstMicro(m, inputEstimate, maxOutput) <= this.capMicro;
  }
  add(m: Day0cModel, inputTokens: number, outputTokens: number): void {
    this.spent += microDollars(m, inputTokens, outputTokens);
  }
}

// ---- the decision, fixed before any call (docs/v2/DAY0C-PLAN.md) ------------------------------------------------------------------------------------

export type Candidate = { name: string; label: Label; bars: Bar[]; costMicro: number; incomplete: boolean };
export type Decision = { kind: "meets-every-bar" | "highest-agreement" | "none"; name: string | null; why: string };

const bar = (c: Candidate, name: string): Bar | undefined => c.bars.find((b) => b.name === name);
export const STATUS_BAR = "Matching: status agrees with the key";
export const WITHIN_ONE_BAR = "Verdict: within one level in every pair";
export const MIN_STATUS = 70;

// 1. the cheapest model that meets every bar; 2. else, among the models with at least 70% status agreement and every verdict within one level, the one with the highest status agreement; 3. else no model.
// "Cheapest" is the money the run spent on that model (a tie: the one named first). A run that is incomplete is not scored and cannot be named.
export function decide(candidates: Candidate[]): Decision {
  const scored = candidates.filter((c) => !c.incomplete);
  const all = scored.filter((c) => c.bars.every((b) => b.met));
  if (all.length > 0) {
    const cheapest = all.reduce((a, b) => (b.costMicro < a.costMicro ? b : a));
    return { kind: "meets-every-bar", name: cheapest.name, why: `${cheapest.name} meets every bar and is the cheapest that does (${dollars(cheapest.costMicro)} in this run; ${all.length} model${all.length === 1 ? "" : "s"} met every bar).` };
  }
  // the reviewer's reading (2026-12-07): among the models that reach at least 70% AND have every verdict within one level, the one with the highest status agreement
  const qualified = scored.filter((c) => (bar(c, STATUS_BAR)?.value ?? -1) >= MIN_STATUS && bar(c, WITHIN_ONE_BAR)?.met === true);
  if (qualified.length > 0) {
    const best = qualified.reduce((a, b) => (bar(b, STATUS_BAR)!.value! > bar(a, STATUS_BAR)!.value! || (bar(b, STATUS_BAR)!.value! === bar(a, STATUS_BAR)!.value! && b.costMicro < a.costMicro) ? b : a)); // a tie: the cheaper
    return { kind: "highest-agreement", name: best.name, why: `No model meets every bar. ${best.name} has the highest status agreement (${bar(best, STATUS_BAR)!.shown}) among the models with at least ${MIN_STATUS}% and every verdict within one level. Its gaps are shown in the app and the case study.` };
  }
  if (scored.length > 0) return { kind: "none", name: null, why: `No model meets every bar, and none has both at least ${MIN_STATUS}% status agreement and every verdict within one level. No model is named. The next round redesigns matching, and no more runs of this kind are made.` };
  return { kind: "none", name: null, why: "No model finished the run, so none is scored and none is named." };
}
