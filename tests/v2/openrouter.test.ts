import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { callModel } from "@/lib/v2/callModel";
import { makeGenerate, OPENROUTER_URL, withOpenRouterPrivacy } from "@/scripts/v2/openrouter";

// CR-50 part C: OpenRouter as a second provider, for the scripts. No network: a stand-in fetch records every request. The key below is invented.
// THE RULE (docs/v2/DAY0C-PLAN.md, OpenRouter's provider-selection page): every request to OpenRouter carries provider.zdr = true and provider.data_collection = "deny"; a request that cannot be
// served fails and is never asked again without them; a 402 (credits or key limit) is one failed call with the status 402 and nothing more.

const schema = z.object({ ok: z.boolean() });
const completion = (content: string) => ({ id: "x", object: "chat.completion", created: 1, model: "m", choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } });
type Seen = { url: string; headers: Record<string, string>; body: Record<string, unknown> };
function fakeFetch(answers: (Response | (() => Response))[]) {
  const seen: Seen[] = [];
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    seen.push({ url: String(input), headers: Object.fromEntries(new Headers(init?.headers).entries()), body: JSON.parse(String(init?.body)) });
    const next = answers[Math.min(seen.length - 1, answers.length - 1)];
    return typeof next === "function" ? next() : next.clone();
  });
  return { f: f as unknown as typeof fetch, seen };
}
const ok = (content = '{"ok":true}') => new Response(JSON.stringify(completion(content)), { status: 200, headers: { "content-type": "application/json" } });
const status = (code: number) => new Response(JSON.stringify({ error: { message: "SECRET-WORD", code } }), { status: code, headers: { "content-type": "application/json" } });
const OR = { id: "anthropic/claude-haiku-5.5", provider: "openrouter" as const };

beforeEach(() => {
  vi.stubEnv("OPENROUTER_API_KEY", "invented-openrouter-key");
  vi.stubEnv("GROQ_API_KEY", "invented-groq-key");
});
afterEach(() => vi.unstubAllEnvs());

describe("CR-50 OpenRouter: the privacy option is in every request body", () => {
  it("OR1: withOpenRouterPrivacy sets zdr and data_collection, keeps the rest, and overrides a weaker choice", () => {
    const out = JSON.parse(withOpenRouterPrivacy(JSON.stringify({ model: "m", provider: { zdr: false, data_collection: "allow", order: ["x"] } })));
    expect(out.provider).toEqual({ zdr: true, data_collection: "deny", order: ["x"] });
    expect(out.model).toBe("m");
    expect(JSON.parse(withOpenRouterPrivacy(JSON.stringify({ model: "m" }))).provider).toEqual({ zdr: true, data_collection: "deny" });
  });
  it("OR2: a body that is not a JSON object is refused: nothing is sent without the option", () => {
    expect(() => withOpenRouterPrivacy(undefined)).toThrow();
    expect(() => withOpenRouterPrivacy("[1]")).toThrow();
    expect(() => withOpenRouterPrivacy("not json")).toThrow();
  });
  it("OR3: a real call: the OpenRouter address, the key, the model, and the option in the body", async () => {
    const { f, seen } = fakeFetch([ok()]);
    const r = await callModel({ model: OR, system: "s", prompt: "p", schema, maxOutputTokens: 50, generate: makeGenerate({ fetch: f }) });
    expect(r.data).toEqual({ ok: true });
    expect(seen).toHaveLength(1);
    expect(seen[0].url.startsWith(OPENROUTER_URL)).toBe(true);
    expect(seen[0].headers.authorization).toBe("Bearer invented-openrouter-key");
    expect(seen[0].body.model).toBe("anthropic/claude-haiku-5.5");
    expect(seen[0].body.provider).toEqual({ zdr: true, data_collection: "deny" });
  });
  it("OR4: the repair call carries the option too", async () => {
    const { f, seen } = fakeFetch([ok("not json at all"), ok()]);
    const r = await callModel({ model: OR, system: "s", prompt: "p", schema, maxOutputTokens: 50, generate: makeGenerate({ fetch: f }) });
    expect(r.repaired).toBe(true);
    expect(seen).toHaveLength(2);
    for (const s of seen) expect(s.body.provider).toEqual({ zdr: true, data_collection: "deny" });
  });
  it("OR5: a model's own extra body fields go along; Groq's provider options are not sent to OpenRouter", async () => {
    const { f, seen } = fakeFetch([ok()]);
    const model = { id: "openai/gpt-oss-120b", provider: "openrouter" as const, providerOptions: { groq: { reasoningEffort: "low" } }, openrouterBody: { reasoning: { effort: "low" } } };
    await callModel({ model, system: "s", prompt: "p", schema, maxOutputTokens: 50, generate: makeGenerate({ fetch: f }) });
    expect(seen[0].body.reasoning).toEqual({ effort: "low" });
    expect(seen[0].body.reasoning_effort).toBeUndefined();
    expect(seen[0].body.provider).toEqual({ zdr: true, data_collection: "deny" });
  });
  it("OR6: a Groq model goes to Groq with Groq's key and no provider field", async () => {
    const { f, seen } = fakeFetch([ok()]);
    await callModel({ model: { id: "qwen/qwen3.8-27b" }, system: "s", prompt: "p", schema, maxOutputTokens: 50, generate: makeGenerate({ fetch: f }) });
    expect(seen[0].url.startsWith("https://api.groq.com/")).toBe(true);
    expect(seen[0].headers.authorization).toBe("Bearer invented-groq-key");
    expect(seen[0].body.provider).toBeUndefined();
  });
});

describe("CR-50 OpenRouter: the wiring", () => {
  it("OR9: the real entry (scripts/v2/day0c.ts) makes its calls through makeGenerate; lib/ holds no OpenRouter address and no fetch", async () => {
    const fs = await import("node:fs");
    expect(fs.readFileSync("scripts/v2/day0c.ts", "utf8")).toContain("callModel({ ...a, generate })");
    expect(fs.readFileSync("lib/v2/callModel.ts", "utf8")).not.toMatch(/openrouter\.ai|\bfetch\b/);
  });
});

describe("CR-50 OpenRouter: a refusal is one failed call, never asked again without the option", () => {
  it("OR7: 402 (credits or key limit): status 402, one request, not the service's words", async () => {
    const { f, seen } = fakeFetch([status(402)]);
    const caught = await callModel({ model: OR, system: "s", prompt: "p", schema, maxOutputTokens: 50, generate: makeGenerate({ fetch: f }) }).catch((e: Error) => e);
    expect(caught).toMatchObject({ status: 402 });
    expect((caught as Error).message).not.toContain("SECRET-WORD");
    expect(seen).toHaveLength(1);
  });
  it("OR8: 404 (no endpoint can serve it under the option): fails once; no request without the option follows", async () => {
    const { f, seen } = fakeFetch([status(404), ok()]);
    const caught = await callModel({ model: OR, system: "s", prompt: "p", schema, maxOutputTokens: 50, generate: makeGenerate({ fetch: f }) }).catch((e: Error) => e);
    expect(caught).toMatchObject({ status: 404 });
    expect(seen).toHaveLength(1);
    expect(seen.every((s) => (s.body.provider as { zdr?: boolean }).zdr === true)).toBe(true);
  });
});
