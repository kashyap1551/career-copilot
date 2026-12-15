import { readdirSync, readFileSync } from "node:fs";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { aiCallLine } from "@/lib/v2/ai/aiLog";
import { atMost, makeAnthropicGenerate, MAX_PROMPT_BYTES, type AnthropicLike } from "@/lib/v2/ai/anthropicModel";
import { aiProvider, hasKey, modelFor } from "@/lib/v2/ai/provider";
import { ANTHROPIC_KEY_MISSING } from "@/lib/v2/ai/providerWording";
import { AI_STEPS, costMicro, STEP_CONFIG } from "@/lib/v2/ai/steps";
import { callModel } from "@/lib/v2/callModel";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { handleCheck } from "@/lib/v2/live/handler";
import { cvReadSchema, matchSchema } from "@/lib/v2/schemas";
import { adReadSchemaE, cvFactsSchemaE } from "@/lib/v2/schemasE";

// CR-87: the Anthropic provider, with a stand-in where the service would be. No network: fetch is set to throw. Every expected value is worked out by hand from the round's rules.

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => vi.unstubAllGlobals());

const KEY = { ANTHROPIC_API_KEY: "test-key-not-real", AI_PROVIDER: "anthropic" };
const shape = z.strictObject({ word: z.string() });
const answer = (text: string, stop = "end_turn") => ({ content: [{ type: "text", text }], stop_reason: stop, usage: { input_tokens: 100, output_tokens: 20 } });
const ask = { model: { id: "claude-haiku-5-5" }, system: "Say a word.", prompt: "Now.", schema: shape, maxOutputTokens: 500, step: "skillMap" as const };

// a client that gives the next of `script` each time: an answer, or a status to throw
function scripted(script: (object | number | { status: number; after: string })[]) {
  const sent: Record<string, unknown>[] = [];
  const client: AnthropicLike = {
    messages: {
      create: async (body) => {
        sent.push(body as unknown as Record<string, unknown>);
        const next = script[Math.min(sent.length - 1, script.length - 1)];
        if (typeof next === "number") throw Object.assign(new Error("the service's own words"), { status: next });
        if ("after" in next) throw Object.assign(new Error("busy"), { status: next.status, headers: new Headers({ "retry-after": next.after }) });
        return next;
      },
    },
  };
  return { client, sent };
}
const make = (script: Parameters<typeof scripted>[0], env: Record<string, string> = KEY) => {
  const s = scripted(script);
  const slept: number[] = [];
  const generate = makeAnthropicGenerate({ env, client: s.client, sleep: async (ms) => void slept.push(ms), cap: new DailyCap(), run: atMost(2) });
  return { generate, slept, sent: s.sent };
};

describe("CR-87 P: which service, which model, what it costs", () => {
  it("P1: OpenRouter unless AI_PROVIDER says anthropic", () => {
    expect(aiProvider({})).toBe("openrouter");
    expect(aiProvider({ AI_PROVIDER: "openai" })).toBe("openrouter");
    expect(aiProvider({ AI_PROVIDER: " Anthropic " })).toBe("anthropic");
  });
  it("P2: through OpenRouter every step keeps the live model; through Anthropic extraction and mapping are Haiku, the fit check and the gap plan are Sonnet", () => {
    for (const step of AI_STEPS) expect(modelFor(step, {})).toBe("anthropic/claude-sonnet-5.5");
    expect(AI_STEPS.map((s) => modelFor(s, KEY))).toEqual(["claude-haiku-5-5", "claude-haiku-5-5", "claude-haiku-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-sonnet-5-5", "claude-sonnet-5-5", "claude-sonnet-5-5"]); // CR-90 (the owner's yes): interviewPrep; CR-100 (the round): skillGroup, last
    for (const step of AI_STEPS) expect(STEP_CONFIG[step].maxTokens).toBeGreaterThan(0);
  });
  it("P3: the price table: Haiku $0.10 and $0.50, Sonnet $2 and $10 a million tokens", () => {
    expect(costMicro("claude-haiku-5-5", 1_000_000, 1_000_000)).toBe(600_000);
    expect(costMicro("claude-sonnet-5-5", 10_000, 2_000)).toBe(40_000);
    expect(costMicro("some-other-model", 1, 1)).toBeNull();
  });
  it("P4: the log line carries step, prompt version, model, tokens, dollars and time, and nothing that is not of its kind", () => {
    const line = JSON.parse(aiCallLine({ step: "gapPlan", promptVersion: "0123456789", model: "claude-sonnet-5-5", ok: true, status: null, inputTokens: 10_000, outputTokens: 2_000, ms: 900 }));
    expect(line).toEqual({ event: "ai-call", step: "gapPlan", promptVersion: "0123456789", model: "claude-sonnet-5-5", ok: true, status: null, inputTokens: 10000, outputTokens: 2000, costUsd: 0.04, ms: 900 });
    const bad = aiCallLine({ step: "Jane Sample" as never, promptVersion: "jane.sample@example.com", model: "Jane Sample", ok: true, status: null, inputTokens: 1, outputTokens: 1, ms: 1 });
    expect(bad).not.toContain("Jane");
    expect(bad).not.toContain("example.com");
  });
  it("P5: a key is the provider's own", () => {
    expect(hasKey({ OPENROUTER_API_KEY: "x" })).toBe(true);
    expect(hasKey({ OPENROUTER_API_KEY: "x", AI_PROVIDER: "anthropic" })).toBe(false);
    expect(hasKey(KEY)).toBe(true);
  });
});

describe("CR-87 A: one call to Anthropic", () => {
  it("A1: with no key nothing is sent", async () => {
    const { generate, sent } = make([answer('{"word":"yes"}')], { AI_PROVIDER: "anthropic" });
    await expect(generate(ask)).rejects.toMatchObject({ statusCode: 401 });
    expect(sent).toEqual([]);
  });
  it("A2: the request has the output limit, the effort and the answer's shape, no thinking up front, and no temperature", async () => {
    const { generate, sent } = make([answer('{"word":"yes"}')]);
    expect(await generate(ask)).toMatchObject({ output: { word: "yes" }, usage: { inputTokens: 100, outputTokens: 20 } });
    expect(sent[0]).toMatchObject({ model: "claude-haiku-5-5", max_tokens: 500, system: "Say a word.", thinking: { type: "disabled" }, output_config: { effort: "low", format: { type: "json_schema" } } });
    expect(Object.keys(sent[0]).sort()).toEqual(["max_tokens", "messages", "model", "output_config", "system", "thinking"]);
    const sonnet = make([answer('{"word":"yes"}')]);
    await sonnet.generate({ ...ask, model: { id: "claude-sonnet-5-5" }, step: "gapPlan" });
    expect(sonnet.sent[0]).toMatchObject({ thinking: { type: "between_tools" }, output_config: { effort: "medium" } });
  });
  it("A3: a prompt that could be 100,000 tokens is not sent", async () => {
    const { generate, sent } = make([answer('{"word":"yes"}')]);
    await expect(generate({ ...ask, prompt: "a".repeat(MAX_PROMPT_BYTES) })).rejects.toMatchObject({ statusCode: 413 });
    expect(sent).toEqual([]);
    expect(MAX_PROMPT_BYTES).toBeLessThan(100_000);
  });
  it("A4: a 429 or a 529 is asked again after 1 and then 4 seconds, and no more than twice", async () => {
    const twice = make([429, 529, answer('{"word":"yes"}')]);
    expect(await twice.generate(ask)).toMatchObject({ output: { word: "yes" } });
    expect(twice.slept).toEqual([1000, 4000]);
    const always = make([429]);
    await expect(always.generate(ask)).rejects.toMatchObject({ statusCode: 429 });
    expect(always.sent.length).toBe(3);
  });
  it("A5: the service's own wait is used when it is short; a long one fails the call; nothing else is asked again", async () => {
    const short = make([{ status: 529, after: "2" }, answer('{"word":"yes"}')]);
    await short.generate(ask);
    expect(short.slept).toEqual([2000]);
    const long = make([{ status: 429, after: "60" }]);
    await expect(long.generate(ask)).rejects.toMatchObject({ statusCode: 429 });
    expect(long.sent.length).toBe(1);
    const broken = make([500]);
    await expect(broken.generate(ask)).rejects.toMatchObject({ statusCode: 500 });
    expect(broken.sent.length).toBe(1);
  });
  it("A6: the service's words never come out in the error", async () => {
    const error = await make([500]).generate(ask).catch((e: Error) => e);
    expect(String((error as Error).message)).not.toContain("own words");
  });
  it("A7: the daily cap stops the call before it is made", async () => {
    const s = scripted([answer('{"word":"yes"}')]);
    const generate = makeAnthropicGenerate({ env: { ...KEY, AI_DAILY_CALL_CAP: "1" }, client: s.client, cap: new DailyCap(), run: atMost(2) });
    await generate(ask);
    await expect(generate(ask)).rejects.toMatchObject({ statusCode: 429 });
    expect(s.sent.length).toBe(1);
  });
  it("A8: at most 2 calls run at once", async () => {
    const run = atMost(2);
    let now = 0;
    let most = 0;
    await Promise.all(
      [1, 2, 3, 4, 5].map(() =>
        run(async () => {
          now += 1;
          most = Math.max(most, now);
          await new Promise((r) => setTimeout(r, 5));
          now -= 1;
        }),
      ),
    );
    expect(most).toBe(2);
  });
  it("A9: an answer in the wrong shape, or cut off, is asked once more by callModel; a refusal is not", async () => {
    const wrong = make([answer('{"other":1}'), answer('{"word":"yes"}')]);
    const done = await callModel({ ...ask, generate: (a) => wrong.generate({ ...a, step: "skillMap" }) });
    expect(done).toMatchObject({ data: { word: "yes" }, repaired: true, usage: { inputTokens: 200, outputTokens: 40 } });
    const cut = make([answer('{"word":"yes"}', "max_tokens")]);
    await expect(callModel({ ...ask, generate: (a) => cut.generate({ ...a, step: "skillMap" }) })).rejects.toThrow();
    expect(cut.sent.length).toBe(2);
    const no = make([answer("", "refusal")]);
    await expect(callModel({ ...ask, generate: (a) => no.generate({ ...a, step: "skillMap" }) })).rejects.toMatchObject({ status: 422 });
    expect(no.sent.length).toBe(1);
  });
  it("A10: each of the check's four answer shapes fits Anthropic's limit of 16 fields that may be one of two types", () => {
    for (const schema of [cvReadSchema, cvFactsSchemaE, adReadSchemaE, matchSchema]) {
      const root = zodOutputFormat(schema as never).schema as { $defs?: Record<string, unknown> };
      const count = (n: unknown): number => {
        if (Array.isArray(n)) return n.reduce((a: number, x) => a + count(x), 0);
        if (!n || typeof n !== "object") return 0;
        const o = n as Record<string, unknown>;
        if (typeof o.$ref === "string") return count(root.$defs?.[o.$ref.split("/").pop()!]);
        return (Array.isArray(o.anyOf) || Array.isArray(o.type) ? 1 : 0) + Object.entries(o).filter(([k]) => k !== "$defs").reduce((a, [, x]) => a + count(x), 0);
      };
      expect(count(root)).toBeLessThanOrEqual(16);
    }
  });
});

describe("CR-87 O: one door to Anthropic", () => {
  it("O1: only lib/v2/ai/anthropicModel.ts imports the Anthropic package, and only it reads the key's value", () => {
    const files = ["app", "lib"].flatMap((d) => readdirSync(d, { recursive: true, encoding: "utf8" }).map((f) => `${d}/${f}`)).filter((f) => /\.tsx?$/.test(f));
    expect(files.filter((f) => /from "@anthropic-ai\//.test(readFileSync(f, "utf8")))).toEqual(["lib/v2/ai/anthropicModel.ts"]);
    expect(files.filter((f) => /\.ANTHROPIC_API_KEY/.test(readFileSync(f, "utf8"))).filter((f) => f !== "lib/v2/ai/anthropicModel.ts" && f !== "lib/v2/ai/provider.ts")).toEqual([]);
  });
});

describe("CR-87 H: the check through each provider", () => {
  const outputs: Record<string, unknown> = {
    cv: { location: null, languages: [], education: [], experience: [], projects: [], skills: [] },
    cvfacts: { place: null, availability: [], permits: [] },
    ad: { title: "Analyst", company: "Quillon Foods Ltd", requirements: [{ group: "must", type: "tool", quote: "SQL is needed", summary: "SQL", logistics: null }] },
    match: { results: [{ requirement: "R1", status: "missing", lines: [], quote: null, reason: "Not on the CV." }] },
  };
  const run = async (env: Record<string, string>) => {
    const asked: [string | undefined, string][] = [];
    const logged: string[] = [];
    const response = await handleCheck(new Request("http://local/api/v2/check", { method: "POST", body: JSON.stringify({ lines: ["Reporting analyst"], adText: "SQL is needed for this job." }) }), {
      env: { V2_ENABLED: "true", ...env },
      generate: async ({ model, step }) => {
        asked.push([step, model.id]);
        return { output: outputs[step!], usage: { inputTokens: 1000, outputTokens: 100 } };
      },
      cap: new DailyCap(),
      access: () => null,
      log: (line) => logged.push(line),
      now: () => new Date("2026-12-11T00:00:00Z"),
    });
    return { response, asked, logged };
  };

  it("H1: Anthropic with no key: refused with its own words, nothing asked", async () => {
    const { response, asked } = await run({ AI_PROVIDER: "anthropic", OPENROUTER_API_KEY: "x" });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: ANTHROPIC_KEY_MISSING });
    expect(asked).toEqual([]);
  });
  it("H2: Anthropic: each step its own model, and one line for each call with its cost", async () => {
    const { response, asked, logged } = await run(KEY);
    expect(response.status).toBe(200);
    expect(asked).toEqual([["cv", "claude-haiku-5-5"], ["cvfacts", "claude-haiku-5-5"], ["ad", "claude-haiku-5-5"], ["match", "claude-sonnet-5-5"]]);
    const lines = logged.filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
    // by hand: Haiku 1000 in and 100 out is 0.0001 + 0.00005 dollars; Sonnet is 0.002 + 0.001
    expect(lines.map((l) => [l.event, l.step, l.costUsd])).toEqual([["ai-call", "cv", 0.00015], ["ai-call", "cvfacts", 0.00015], ["ai-call", "ad", 0.00015], ["ai-call", "match", 0.003]]);
    // three Haiku calls and one Sonnet call: 450 + 3000 millionths of a dollar
    expect(logged.at(-1)).toContain("about $0.003");
  });
  it("H3: OpenRouter, the default: the live model for every step and the log lines as before", async () => {
    const { response, asked, logged } = await run({ OPENROUTER_API_KEY: "x" });
    expect(response.status).toBe(200);
    expect(new Set(asked.map((a) => a[1]))).toEqual(new Set(["anthropic/claude-sonnet-5.5"]));
    expect(logged.filter((l) => l.startsWith("{")).map((l) => JSON.parse(l).event)).toEqual(["v2-call", "v2-call", "v2-call", "v2-call"]);
  });
});
