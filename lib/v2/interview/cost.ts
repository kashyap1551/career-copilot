// CR-92: the most one call of interview prep can cost, counted from the price table (lib/v2/ai/steps.ts) before anything is sent. Pure code.
// The input is estimated as the check's cap estimates it (lib/v2/budget.ts, about 3 characters a token), with the same allowance for the answer's shape; the output is the whole output limit.

import { costMicro } from "../ai/steps";
import { estimateInput } from "../budget";
import { LIVE_INPUT_ALLOWANCE } from "../live/config";

// millionths of a dollar; null when the model's price is not known
export const mostCallMicro = (model: string, system: string, prompt: string, maxOutputTokens: number): number | null =>
  costMicro(model, estimateInput(system.length + prompt.length) + LIVE_INPUT_ALLOWANCE, maxOutputTokens);
