// CR-44 part E (docs/V2-PRD.md section 4.8): the model names, in ONE config file. The Day 0 test compares these two, blind. Whether each is listed for the
// account is checked first with the models endpoint (no tokens): scripts/v2/day0Main.ts.

export type V2Model = { id: string; providerOptions?: Record<string, Record<string, string>> };

// gpt-oss accepts a reasoning effort; "low" is what the interview pack uses. For the other model no provider option is sent, since none is known to be accepted.
export const V2_MODELS: readonly [V2Model, V2Model] = [
  { id: "qwen/qwen3.8-27b" },
  { id: "openai/gpt-oss-120b", providerOptions: { groq: { reasoningEffort: "low" } } },
];

export const V2_SETTINGS = { temperature: 0, seed: 20261206, maxRetries: 0 } as const;

// CR-45: which model does which task in the app. PROVISIONAL until docs/v2/DAY0-RESULTS.md names a winner for a task: then the winner is set here, for that
// task, and nowhere else. Until then every task uses the model that v1 already uses (gpt-oss-120b).
export const V2_TASK_MODELS: { cv: V2Model; ad: V2Model; match: V2Model } = {
  cv: V2_MODELS[1],
  ad: V2_MODELS[1],
  match: V2_MODELS[1],
};
export const V2_OUT = { cv: 2500, ad: 3500, match: 3000 } as const;
