import { z } from "zod";
import { MAX_CV_LINES } from "../cv/limits";
import { voiceOf } from "../engine/packLanguage";
import { PACK_MAX_COMPANY_CHARS, PACK_MAX_LINE_CHARS, PACK_MAX_LINES, PACK_MAX_REQUIREMENT_CHARS, PACK_MAX_REQUIREMENTS, PACK_MAX_TITLE_CHARS } from "../engine/packLimits";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md sections 2 and 4): what the page sends to /api/pack, what the AI answers and what the route answers. Groq's strict
// mode for the AI's answer: every field required, `.nullable()` and never `.optional()`, no length or whole-number keywords (the plain code checks
// every item, lib/engine/packCheck.ts).

const oneLine = (max: number, what: string) =>
  z
    .string(`Send each ${what} as text.`)
    .min(1, `Send each ${what} as non-empty text.`)
    .max(max, `A ${what} is too long. The limit is ${max} characters.`)
    .refine((t) => !/[\r\n]/.test(t), `A ${what} must not contain a line break.`)
    .refine((t) => t.trim() !== "", `Send each ${what} as non-empty text.`);

const lineNumber = z.number().int().min(1).max(MAX_CV_LINES);

export const packRequirementSchema = z.strictObject({
  id: z.number().int(),
  text: oneLine(PACK_MAX_REQUIREMENT_CHARS, "requirement"),
  importance: z.enum(["must", "nice"]),
  result: z.enum(["met", "partly", "missing", "unjudged"]),
  lines: z.array(lineNumber).max(PACK_MAX_LINES),
});

// Contact details in a CV line are not refused here: the page does not build such a request (lib/engine/packInput.ts) and the route refuses it with its
// own sentence.
export const packRequestSchema = z
  .strictObject({
    title: z.string().max(PACK_MAX_TITLE_CHARS),
    company: z.string().max(PACK_MAX_COMPANY_CHARS),
    // CR-33: decided by code from the requirement lines (lib/engine/packLanguage.ts), never by the model
    language: z.enum(["en", "de"]),
    address: z.enum(["du", "Sie"]).nullable(),
    requirements: z.array(packRequirementSchema).min(1).max(PACK_MAX_REQUIREMENTS),
    lines: z.array(z.strictObject({ n: lineNumber, text: oneLine(PACK_MAX_LINE_CHARS, "CV line") })).min(1).max(PACK_MAX_LINES),
  })
  .refine((r) => r.requirements.every((x, i) => x.id === i + 1), "Number the requirements 1, 2, 3 ... in order.")
  .refine((r) => {
    const voice = voiceOf(r.requirements.map((x) => x.text));
    return voice.language === r.language && voice.address === r.address;
  }, "The language and the form of address must be the ones read from the requirements.")
  .refine((r) => new Set(r.lines.map((l) => l.n)).size === r.lines.length, "Send each CV line once.")
  .refine((r) => r.requirements.every((x) => x.lines.every((n) => r.lines.some((l) => l.n === n))), "A requirement names a CV line that was not sent.");

export type PackRequest = z.infer<typeof packRequestSchema>;
export type PackRequirement = z.infer<typeof packRequirementSchema>;

const pointSchema = z.object({ text: z.string(), line: z.number(), quote: z.string() });
// CR-33: `requirement` is the number of the requirement the question is drawn from, or null for a general one.
const questionSchema = z.object({ question: z.string(), requirement: z.number().nullable(), points: z.array(pointSchema) });
const gapSchema = z.object({ requirement: z.number(), advice: z.string(), line: z.number().nullable(), quote: z.string().nullable() });

// What the AI returns.
export const packAnswerSchema = z.object({
  questions: z.array(questionSchema),
  gaps: z.array(gapSchema),
  ask: z.array(z.string()),
  whyMe: z.array(pointSchema),
});

export type PackAnswer = z.infer<typeof packAnswerSchema>;
export type PackPoint = z.infer<typeof pointSchema>;
export type PackQuestion = z.infer<typeof questionSchema>;
export type PackGap = z.infer<typeof gapSchema>;

export const PACK_PARTS = ["question", "point", "gap", "ask", "whyMe"] as const;
export const PACK_REASONS = ["empty", "bad-citation", "wrong-language", "wrong-address", "new-number", "new-skill", "new-name", "new-claim", "praise", "points-for-missing", "unknown-requirement", "not-a-gap", "repeated-gap", "no-point", "over-count"] as const;
export const packDropSchema = z.object({ part: z.enum(PACK_PARTS), reason: z.enum(PACK_REASONS) });

// What /api/pack answers (the page checks the shape, then every item again).
export const packResponseSchema = z.object({ pack: packAnswerSchema, dropped: z.array(packDropSchema) });
export type PackResponse = z.infer<typeof packResponseSchema>;
