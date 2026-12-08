import { z } from "zod";
import { CONTRACTS, LOGISTICS_KINDS, MODES, OTHER_KINDS, type CvLogistics } from "./logisticsRule";
import { cvReadSchema, GROUPS, REQ_TYPES } from "./schemas";

// CR-52 part B: the two readings with the facts the logistics rule needs (lib/v2/logisticsRule.ts). The earlier schemas (lib/v2/schemas.ts) are NOT edited: Day 0, Day 0B and Day 0C were run
// with them and their saved answers are scored with them. Groq's strict mode: every field required, `.nullable()` and never `.optional()`.
// There is no field for a nationality, a name or a birthplace: the readings never collect them (a work permit is only what the CV states as one).

const ids = z.array(z.string());
const num = z.number().nullable();

export const logisticsSchema = z.strictObject({
  kinds: z.array(z.enum(LOGISTICS_KINDS)),
  mode: z.enum(MODES).nullable(),
  places: z.array(z.strictObject({ city: z.string().nullable(), region: z.string().nullable(), country: z.string().nullable(), nearby: z.boolean() })),
  hoursMin: num,
  hoursMax: num,
  durationWeeks: num,
  start: z.string().nullable(),
  contract: z.enum(CONTRACTS).nullable(),
  permitCountry: z.string().nullable(),
  otherKind: z.enum(OTHER_KINDS).nullable(),
});

export const adReadSchemaE = z.strictObject({
  title: z.string().nullable(),
  company: z.string().nullable(),
  requirements: z.array(z.strictObject({ group: z.enum(GROUPS), type: z.enum(REQ_TYPES), quote: z.string(), summary: z.string(), logistics: logisticsSchema.nullable() })),
});
export type AdReadE = z.infer<typeof adReadSchemaE>;

export const cvReadSchemaE = z.strictObject({
  ...cvReadSchema.shape,
  place: z.strictObject({ city: z.string().nullable(), region: z.string().nullable(), country: z.string().nullable(), lines: ids }).nullable(),
  availability: z.array(
    z.strictObject({ hoursMin: num, hoursMax: num, start: z.string().nullable(), durationWeeks: num, contract: z.enum(CONTRACTS).nullable(), otherKind: z.enum(OTHER_KINDS).nullable(), holds: z.boolean(), lines: ids }),
  ),
  permits: z.array(z.strictObject({ country: z.string().nullable(), holds: z.boolean(), lines: ids })),
});
export type CvReadE = z.infer<typeof cvReadSchemaE>;

// CR-59 part C: the second of the two calls with which a script reads a CV from Claude (cvReadSchemaE as one shape was refused with status 400): only these three facts. The first call is cvReadSchema;
// code merges the two answers and parses them with cvReadSchemaE.
export const cvFactsSchemaE = z.strictObject({ place: cvReadSchemaE.shape.place, availability: cvReadSchemaE.shape.availability, permits: cvReadSchemaE.shape.permits });

// the three facts of a CV reading the rule uses, and nothing else of it
export const cvLogisticsOf = (read: CvReadE): CvLogistics => ({ place: read.place, availability: read.availability, permits: read.permits });
