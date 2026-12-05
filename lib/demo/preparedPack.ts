import { z } from "zod";
import { packAnswerSchema } from "@/lib/schemas/pack";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md section 8): the shape of lib/demo/preparedPacks.json, the interview packs of the demo. The file is written only by
// `npm run demo:pack` (scripts/demoPackMain.ts), which the owner types: the AI writes once, on the invented CV and ads, and only what passed the checks is
// kept; the demo checks it again before showing it. A question and an advice name their requirement by the ad's words, not by a number of one request.

const gapSchema = z.strictObject({ requirement: z.string().min(1), advice: z.string().min(1), line: z.number().int().positive().nullable(), quote: z.string().nullable() });

const questionSchema = z.strictObject({ question: z.string(), requirement: z.string().nullable(), points: packAnswerSchema.shape.questions.element.shape.points });

const preparedPackAdSchema = z.strictObject({
  title: z.string().min(1),
  company: z.string().min(1),
  requestHash: z.string().regex(/^[0-9a-f]{10}$/), // the request the pack was written with
  model: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pack: z.strictObject({ questions: z.array(questionSchema), gaps: z.array(gapSchema), ask: packAnswerSchema.shape.ask, whyMe: packAnswerSchema.shape.whyMe }),
});

export const preparedPackFileSchema = z.strictObject({ ads: z.array(preparedPackAdSchema) });
export type PreparedPackAd = z.infer<typeof preparedPackAdSchema>;
export type PreparedPackFile = z.infer<typeof preparedPackFileSchema>;

// Null for anything that is not the shape: the demo then shows no pack, never an error page.
export function parsePreparedPacks(raw: unknown): PreparedPackFile | null {
  const parsed = preparedPackFileSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
