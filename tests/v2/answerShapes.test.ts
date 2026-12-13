import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { DAY0C_MODELS } from "@/lib/v2/day0c";
import { matchSchema, cvReadSchema, adReadSchema } from "@/lib/v2/schemas";
import { adReadSchemaE, cvFactsSchemaE, cvReadSchemaE } from "@/lib/v2/schemasE";
import { SET2_MODEL_NAME } from "@/lib/v2/set2";
import { ANTHROPIC_LIMITS, CEILING, countJsonSchema, countShape, shapeProblems } from "@/scripts/v2/answerShapes";
import { DAY0C_SHAPES } from "@/scripts/v2/day0cMain";
import { makeGenerate } from "@/scripts/v2/openrouter";
import { SET2_SHAPES } from "@/scripts/v2/set2Main";
import { makeLiveGenerate } from "@/lib/v2/live/openrouterModel";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { AD_READ, AD_TEXT, CV_FACTS, CV_FIRST, CV_LINES, CV_READ, MATCH_ANSWER } from "../v2live/standIns";

// CR-59 part D: a free gate, with no network: every answer shape a script sends to a Claude model through OpenRouter stays within Claude's limits. The shape is read from the request body the
// installed AI SDK would send (a stand-in fetch takes it), so the gate counts what really goes out.
//
// HAND-WORKED, the small made-up shape below:
//  fields: a, b, c, d, e (inside c's items), f, g (inside f), h = 8. either-or: b (nullable), d (nullable), f (nullable object) = 3. optional (not in "required"): h = 1.
//
// CR-60 B: the same gate for the app's own v2 check, read from the requests the official OpenRouter package builds while the real pipeline runs against a stand-in network. HAND-WORKED, written before the
// pipeline changed: four requests, cv, cvfacts, ad, match, with CR-59's counts [either-or, fields] [4, 22], [11, 18], [14, 22], [1, 6], none optional, none over a limit.

const made = z.strictObject({
  a: z.string(),
  b: z.string().nullable(),
  c: z.array(z.strictObject({ d: z.number().nullable(), e: z.boolean() })),
  f: z.strictObject({ g: z.enum(["x", "y"]) }).nullable(),
  h: z.string().optional(),
});

const claude = { id: "anthropic/claude-sonnet-5.5", provider: "openrouter" as const };
beforeEach(() => vi.stubEnv("OPENROUTER_API_KEY", "invented-openrouter-key"));
afterEach(() => vi.unstubAllEnvs());

// the JSON schema in the request body, as the installed SDK builds it
async function sent(schema: z.ZodType): Promise<unknown> {
  let body: { response_format?: { json_schema?: { schema?: unknown } } } = {};
  const fetch = (async (_: unknown, init?: RequestInit) => {
    body = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ error: { message: "stand-in" } }), { status: 400, headers: { "content-type": "application/json" } });
  }) as unknown as typeof globalThis.fetch;
  await makeGenerate({ fetch })({ model: claude, system: "s", prompt: "p", schema, maxOutputTokens: 10 }).catch(() => undefined);
  const found = body.response_format?.json_schema?.schema;
  expect(found, "the request carries a schema").toBeDefined();
  return found;
}

// the JSON schema of every request the app makes in one check: the real pipeline and the real package, a stand-in for the network that answers by the shape it is asked for
async function sentByTheApp(): Promise<unknown[]> {
  const shapes: unknown[] = [];
  const fetch = (async (_: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as { response_format: { json_schema: { schema: { properties: Record<string, unknown> } } } };
    const schema = body.response_format.json_schema.schema;
    shapes.push(schema);
    const has = (name: string) => name in schema.properties;
    const answer = has("results") ? MATCH_ANSWER : has("requirements") ? AD_READ : has("skills") ? (has("place") ? CV_READ : CV_FIRST) : CV_FACTS;
    return new Response(
      JSON.stringify({ id: "gen-1", model: claude.id, choices: [{ index: 0, finish_reason: "stop", message: { role: "assistant", content: JSON.stringify(answer) } }], usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 } }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as unknown as typeof globalThis.fetch;
  await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate: makeLiveGenerate({ env: { OPENROUTER_API_KEY: "invented-openrouter-key" }, settings: { fetch } }), modelId: claude.id });
  return shapes;
}

describe("CR-60 B the gate for the app", () => {
  it("D5 every answer shape the app's v2 check sends is within the limits", async () => {
    const shapes = await sentByTheApp();
    expect(shapes.map((s) => shapeProblems(countJsonSchema(s)))).toEqual([[], [], [], []]);
    expect(shapes.map((s) => countJsonSchema(s)).map((c) => [c.eitherOr, c.optional, c.fields])).toEqual([[4, 0, 22], [11, 0, 18], [14, 0, 22], [1, 0, 6]]);
  });
  // CR-87 (the owner's yes, 2026-12-11): the market view's two routes can send too; their two answer shapes are held to the same limits in tests/market (mapping M8, gap G3)
  it("D5b the v2 check and the market view's two routes are the only code of the app that sends to OpenRouter, so no other shape reaches Claude", () => {
    const users = fs.readdirSync("lib/v2/live").filter((f) => /makeLiveGenerate|openrouterModel"/.test(fs.readFileSync(`lib/v2/live/${f}`, "utf8")) && f !== "openrouterModel.ts");
    expect(users).toEqual([]);
    const routes = fs.readdirSync("app/api", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith("route.ts") && /openrouterModel/.test(fs.readFileSync(`app/api/${f}`, "utf8")));
    // CR-90 (the owner's yes, 2026-12-13): interview prep's route too; its answer shape is held to the same limits in tests/interview (plan G1)
    expect(routes.sort()).toEqual(["v2/check/route.ts", "v2/interview/route.ts", "v2/market/gap/route.ts", "v2/market/skills/route.ts"]);
  });
});

describe("CR-59 D the counter", () => {
  it("D1 the hand-worked shape: 3 either-or fields, 1 optional, 8 fields, from the request body and from the shape itself", async () => {
    const expected = { eitherOr: 3, optional: 1, fields: 8 };
    expect(countJsonSchema(await sent(made))).toEqual(expected);
    expect(countShape(made)).toEqual(expected);
  });
  it("D1b a list of types counts as either-or; a reference is refused, never counted wrongly", () => {
    expect(countJsonSchema({ type: "object", properties: { a: { type: ["string", "null"] } }, required: [] })).toEqual({ eitherOr: 1, optional: 1, fields: 1 });
    expect(() => countJsonSchema({ type: "object", properties: { a: { $ref: "#/x" } } })).toThrow();
  });
  it("D2 the reviewer's counts (zod 4.6.7)", () => {
    const of = (s: z.ZodType) => [countShape(s).eitherOr, countShape(s).fields];
    expect(of(cvReadSchema)).toEqual([4, 22]);
    expect(of(cvReadSchemaE)).toEqual([15, 40]);
    expect(of(adReadSchemaE)).toEqual([14, 22]);
    expect(of(matchSchema)).toEqual([1, 6]);
    expect(of(cvFactsSchemaE)).toEqual([11, 18]);
  });
  it("D2b the limits: Anthropic's published ones, and the largest shape Claude has accepted in this project (adReadSchemaE; Day 0C's three shapes are smaller)", () => {
    expect(ANTHROPIC_LIMITS).toEqual({ eitherOr: 16, optional: 24 });
    expect(CEILING).toEqual({ eitherOr: 14, fields: 22 });
    for (const s of [cvReadSchema, adReadSchema, matchSchema]) expect(shapeProblems(countShape(s))).toEqual([]);
  });
});

describe("CR-59 D the gate", () => {
  const SENT: [string, Record<string, { schema: z.ZodType }>][] = [["set2", SET2_SHAPES], ["day0c", DAY0C_SHAPES]];
  it("D3 every answer shape a script sends to a Claude model through OpenRouter is within the limits", async () => {
    let checked = 0;
    for (const [script, shapes] of SENT) {
      for (const [call, { schema }] of Object.entries(shapes)) {
        expect(shapeProblems(countJsonSchema(await sent(schema))), `${script} ${call}`).toEqual([]);
        checked++;
      }
    }
    expect(checked).toBe(7);
  });
  it("D3b no other script can send to Claude: only these two logics take a model of DAY0C_MODELS and make a call, and they send only the listed shapes", () => {
    expect(DAY0C_MODELS.filter((m) => m.model.id.startsWith("anthropic/")).every((m) => m.model.provider === "openrouter")).toBe(true);
    expect(DAY0C_MODELS.map((m) => m.name)).toContain(SET2_MODEL_NAME);
    const senders = fs.readdirSync("scripts/v2").filter((f) => {
      const text = fs.readFileSync(`scripts/v2/${f}`, "utf8");
      return /\bd\.call\(/.test(text) && /DAY0C_MODELS|SET2_MODEL_NAME/.test(text);
    });
    expect(senders.sort()).toEqual(["day0cMain.ts", "set2Main.ts"]);
    for (const [file, name] of [["day0cMain.ts", "DAY0C_SHAPES"], ["set2Main.ts", "SET2_SHAPES"]]) {
      const text = fs.readFileSync(`scripts/v2/${file}`, "utf8");
      const asks = [...text.matchAll(/await step\(([^\n]*)\);/g)].map((m) => m[1]);
      expect(asks.length, file).toBeGreaterThan(0);
      for (const a of asks) expect(a.endsWith(".schema"), `${file}: ${a}`).toBe(true);
      expect(text).toContain(`export const ${name}`);
    }
  });
  it("D4 one more nullable field on a copy of the largest shape is over both ceilings; the unsplit CV shape is over them too", () => {
    const bigger = z.strictObject({ ...adReadSchemaE.shape, extra: z.string().nullable() });
    expect(shapeProblems(countShape(bigger))).toEqual(["15 either-or fields: more than the 14 Claude has accepted here", "23 fields: more than the 22 Claude has accepted here"]);
    expect(shapeProblems(countShape(cvReadSchemaE))).toHaveLength(2);
    expect(shapeProblems({ eitherOr: 17, optional: 25, fields: 1 })).toEqual(["17 either-or fields: more than Anthropic's published 16", "17 either-or fields: more than the 14 Claude has accepted here", "25 optional fields: more than Anthropic's published 24"]);
  });
});
