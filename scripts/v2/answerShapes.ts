import { asSchema } from "ai";
import type { z } from "zod";

// CR-59 part D: how large an answer shape is, as the JSON Schema the installed AI SDK sends (asSchema: zod's toJSONSchema, target draft-7, io input, reused inline). SCRIPTS AND TESTS ONLY.
// The gate is tests/v2/answerShapes.test.ts: no shape sent to a Claude model may pass these limits.

// Anthropic's published limits for one request: https://platform.claude.com/docs/en/build-with-claude/structured-outputs (read 2026-12-08, by the reviewer).
export const ANTHROPIC_LIMITS = { eitherOr: 16, optional: 24 } as const;
// The largest shape Claude has accepted in this project: adReadSchemaE (SET-2 run 1, 12 calls). It also has unpublished limits on a shape's size, so this ceiling rises ONLY after a live call has
// accepted a bigger shape, recorded in docs/DECISIONS.md. The numbers are written here on purpose, never computed from a shape.
export const CEILING = { eitherOr: 14, fields: 22 } as const;

export type ShapeCounts = { eitherOr: number; optional: number; fields: number };

export function countJsonSchema(schema: unknown): ShapeCounts {
  const counts = { eitherOr: 0, optional: 0, fields: 0 };
  const walk = (node: unknown): void => {
    if (node === null || typeof node !== "object") return;
    const n = node as Record<string, unknown>;
    if (n.$ref !== undefined) throw new Error("A shape with a reference cannot be counted.");
    if (n.anyOf !== undefined || n.oneOf !== undefined || Array.isArray(n.type)) counts.eitherOr++;
    if (n.properties !== undefined) {
      const required = new Set((n.required as string[] | undefined) ?? []);
      for (const [name, child] of Object.entries(n.properties as Record<string, unknown>)) {
        counts.fields++;
        if (!required.has(name)) counts.optional++;
        walk(child);
      }
    }
    for (const key of ["items", "additionalProperties", "anyOf", "oneOf", "allOf"]) {
      const child = n[key];
      if (Array.isArray(child)) child.forEach(walk);
      else walk(child);
    }
  };
  walk(schema);
  return counts;
}

export const countShape = (schema: z.ZodType): ShapeCounts => countJsonSchema(asSchema(schema).jsonSchema);

export function shapeProblems(c: ShapeCounts): string[] {
  const out: string[] = [];
  if (c.eitherOr > ANTHROPIC_LIMITS.eitherOr) out.push(`${c.eitherOr} either-or fields: more than Anthropic's published ${ANTHROPIC_LIMITS.eitherOr}`);
  if (c.eitherOr > CEILING.eitherOr) out.push(`${c.eitherOr} either-or fields: more than the ${CEILING.eitherOr} Claude has accepted here`);
  if (c.optional > ANTHROPIC_LIMITS.optional) out.push(`${c.optional} optional fields: more than Anthropic's published ${ANTHROPIC_LIMITS.optional}`);
  if (c.fields > CEILING.fields) out.push(`${c.fields} fields: more than the ${CEILING.fields} Claude has accepted here`);
  return out;
}

export function shapeTable(shapes: Record<string, { name: string; schema: z.ZodType }>): string {
  const rows = Object.entries(shapes).map(([call, s]) => {
    const c = countShape(s.schema);
    return `| ${call} | ${s.name} | ${c.eitherOr} | ${c.optional} | ${c.fields} |`;
  });
  return ["| Call | Answer shape | Either-or fields | Optional fields | All fields |", "|---|---|---|---|---|", ...rows, `Limits: at most ${CEILING.eitherOr} either-or fields and ${CEILING.fields} fields (the largest shape Claude has accepted here); Anthropic publishes ${ANTHROPIC_LIMITS.eitherOr} either-or and ${ANTHROPIC_LIMITS.optional} optional.`].join("\n");
}
