import { ReadAdError } from "../ai/errors";
import { callModel as realCall, type Answered, type ModelCallError } from "./callModel";
import { buildV2Cv, type V2Cv } from "./cvProfile";
import type { LogicalLine } from "./logicalLines";
import { V2_OUT, V2_TASK_MODELS } from "./models";
import { CV_INSTRUCTIONS, cvPrompt } from "./prompts";
import { cvReadSchema, type CvRead } from "./schemas";

// CR-45 part 4: the v2 CV reading as the route and the CV-1 check run it. The texts are the logical lines the browser made (contact details already removed there).
// ONE call, never repeated here: a real call is not retried behind the person's back. The answer is checked and sorted by lib/v2/cvProfile.ts.

export type CvCall = (a: { model: typeof V2_TASK_MODELS.cv; system: string; prompt: string; schema: typeof cvReadSchema; maxOutputTokens: number }) => Promise<Answered<CvRead>>;
export type ReadCvV2Result = { cv: V2Cv; lines: LogicalLine[]; tokens: number; seconds: number; repaired: boolean; limits: Record<string, string> };

export const toLogical = (texts: string[]): LogicalLine[] => texts.map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));

function toError(raw: unknown): ReadAdError {
  const status = (raw as Partial<ModelCallError> | null)?.status;
  if (status === 429) return new ReadAdError("The AI service is busy right now. Please try again in a minute.", 429);
  if (typeof status === "number") return new ReadAdError(`The AI service had a problem (status ${status}). Please try again.`, 502);
  return new ReadAdError("The AI answered, but not in the expected shape. Please try again.", 502);
}

export async function readCvV2(texts: string[], opts: { call?: CvCall; now?: Date } = {}): Promise<ReadCvV2Result> {
  const lines = toLogical(texts);
  const call = opts.call ?? (realCall as unknown as CvCall);
  let answered: Answered<CvRead>;
  try {
    answered = await call({ model: V2_TASK_MODELS.cv, system: CV_INSTRUCTIONS, prompt: cvPrompt(lines), schema: cvReadSchema, maxOutputTokens: V2_OUT.cv });
  } catch (error) {
    throw toError(error);
  }
  return { cv: buildV2Cv(answered.data, lines, opts.now ?? new Date()), lines, tokens: answered.usage.inputTokens + answered.usage.outputTokens, seconds: answered.seconds, repaired: answered.repaired, limits: answered.limits };
}
