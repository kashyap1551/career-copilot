import { z } from "zod";

// CR-44 part E (docs/V2-PRD.md sections 4.1 to 4.3): what the AI answers in the three calls of Day 0. Groq's strict mode: every field required,
// `.nullable()` and never `.optional()`, no length keywords. The plain code checks every item (lib/v2/check.ts).

export const GROUPS = ["must", "nice", "task"] as const;
export const REQ_TYPES = ["tool", "experience", "education", "quality", "language", "logistics"] as const;
export const SKILL_GROUPS = ["tool", "method", "domain"] as const;
export const MATCH_STATUSES = ["met", "partly", "missing", "cant_tell"] as const;

const ids = z.array(z.string());

export const cvReadSchema = z.strictObject({
  location: z.strictObject({ text: z.string(), lines: ids }).nullable(),
  languages: z.array(z.strictObject({ language: z.string(), level: z.string().nullable(), lines: ids })),
  education: z.array(z.strictObject({ what: z.string(), lines: ids })),
  experience: z.array(z.strictObject({ role: z.string(), organisation: z.string().nullable(), dates: z.string().nullable(), lines: ids })),
  projects: z.array(z.strictObject({ name: z.string(), lines: ids })),
  skills: z.array(z.strictObject({ name: z.string(), group: z.enum(SKILL_GROUPS), lines: ids })),
});
export type CvRead = z.infer<typeof cvReadSchema>;

// CR-45c part C: the CV reading of CV-2: the same answer, and each skill has its level in its own field (null if the CV gives none). cvReadSchema stays as it was: Day 0
// and Day 0B were run with it.
export const cvReadSchemaC = z.strictObject({
  ...cvReadSchema.shape,
  skills: z.array(z.strictObject({ name: z.string(), group: z.enum(SKILL_GROUPS), level: z.string().nullable(), lines: ids })),
});
export type CvReadC = z.infer<typeof cvReadSchemaC>;

export const adReadSchema = z.strictObject({
  title: z.string().nullable(),
  company: z.string().nullable(),
  requirements: z.array(z.strictObject({ group: z.enum(GROUPS), type: z.enum(REQ_TYPES), quote: z.string(), summary: z.string() })),
});
export type AdRead = z.infer<typeof adReadSchema>;

export const matchSchema = z.strictObject({
  results: z.array(z.strictObject({ requirement: z.string(), status: z.enum(MATCH_STATUSES), lines: ids, quote: z.string().nullable(), reason: z.string() })),
});
export type MatchAnswer = z.infer<typeof matchSchema>;
