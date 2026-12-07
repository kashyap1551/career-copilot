import { describe, expect, it } from "vitest";
import { z } from "zod";
import { callModel } from "@/lib/v2/callModel";
import { ALLOWED_BODY_KEYS, PROVIDER_OPTIONS, SAFE_PARAMETERS } from "@/lib/v2/live/config";
import { makeLiveGenerate } from "@/lib/v2/live/openrouterModel";

// CR-54 part C: the OpenRouter call through the official package, with a stand-in in place of the network. The package's own `fetch` setting is handed a recorder, so what is
// asserted is the real request body the package builds. By hand: the package sends model, messages, max_tokens, response_format and provider, and nothing else; the provider
// object is exactly the three options; of those keys the ones that are parameters of the endpoints list (max_tokens, response_format) are in the pinned safe list.

const schema = z.strictObject({ answer: z.string() });
type Seen = { url: string; headers: Record<string, string>; body: Record<string, unknown> };

function recorder(answer: (n: number) => Response) {
  const seen: Seen[] = [];
  const stand = (async (url: unknown, init?: RequestInit) => {
    seen.push({ url: String(url), headers: Object.fromEntries(new Headers(init?.headers).entries()), body: JSON.parse(String(init?.body)) as Record<string, unknown> });
    return answer(seen.length);
  }) as typeof fetch;
  return { seen, stand };
}
const ok = (content: string) =>
  new Response(JSON.stringify({ id: "gen-1", model: "anthropic/claude-sonnet-5.5", choices: [{ index: 0, finish_reason: "stop", message: { role: "assistant", content } }], usage: { prompt_tokens: 120, completion_tokens: 30, total_tokens: 150 } }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
const env = { OPENROUTER_API_KEY: "test-key-not-real" };

describe("CR-54 C: the provider options and the parameters of every request", () => {
  it("OM1: the request carries the three provider options, exactly, and the key as a bearer token", async () => {
    const { seen, stand } = recorder(() => ok('{"answer":"x"}'));
    const generate = makeLiveGenerate({ env, settings: { fetch: stand } });
    await generate({ model: { id: "anthropic/claude-sonnet-5.5" }, system: "S", prompt: "P", schema, maxOutputTokens: 500 });
    expect(seen).toHaveLength(1);
    expect(seen[0].body.provider).toEqual(PROVIDER_OPTIONS);
    expect(seen[0].body.provider).toEqual({ data_collection: "deny", zdr: true, require_parameters: true });
    expect(seen[0].headers.authorization).toBe("Bearer test-key-not-real");
    expect(seen[0].url).toContain("openrouter.ai");
    expect(seen[0].body.model).toBe("anthropic/claude-sonnet-5.5");
  });
  it("OM2: the body holds only the planned keys, and only parameters the endpoints list: no temperature, no seed, no top_p", async () => {
    const { seen, stand } = recorder(() => ok('{"answer":"x"}'));
    const generate = makeLiveGenerate({ env, settings: { fetch: stand } });
    await generate({ model: { id: "anthropic/claude-sonnet-5.5" }, system: "S", prompt: "P", schema, maxOutputTokens: 500 });
    const keys = Object.keys(seen[0].body).sort();
    expect(keys).toEqual([...ALLOWED_BODY_KEYS].sort());
    expect(keys).toEqual(["max_tokens", "messages", "model", "provider", "response_format"]);
    for (const k of keys.filter((k) => !["model", "messages", "provider"].includes(k))) expect(SAFE_PARAMETERS as readonly string[], k).toContain(k);
    expect(seen[0].body.max_tokens).toBe(500);
    expect((seen[0].body.response_format as { type: string }).type).toBe("json_schema");
  });
  it("OM3: the instructions and the prompt are the messages, in that order, and nothing else is sent", async () => {
    const { seen, stand } = recorder(() => ok('{"answer":"x"}'));
    const generate = makeLiveGenerate({ env, settings: { fetch: stand } });
    await generate({ model: { id: "anthropic/claude-sonnet-5.5" }, system: "THE INSTRUCTIONS", prompt: "THE PROMPT", schema, maxOutputTokens: 500 });
    const messages = seen[0].body.messages as { role: string; content: unknown }[];
    expect(messages.map((m) => m.role)).toEqual(["system", "user"]);
    expect(JSON.stringify(messages)).toContain("THE INSTRUCTIONS");
    expect(JSON.stringify(messages)).toContain("THE PROMPT");
  });
  it("OM4: the repair call (an answer in the wrong shape, asked once more) carries the same provider options", async () => {
    const { seen, stand } = recorder((n) => (n === 1 ? ok('{"wrong":1}') : ok('{"answer":"fixed"}')));
    const generate = makeLiveGenerate({ env, settings: { fetch: stand } });
    const answered = await callModel({ model: { id: "anthropic/claude-sonnet-5.5" }, system: "S", prompt: "P", schema, maxOutputTokens: 500, generate });
    expect(answered.data).toEqual({ answer: "fixed" });
    expect(answered.repaired).toBe(true);
    expect(seen).toHaveLength(2);
    for (const s of seen) expect(s.body.provider).toEqual(PROVIDER_OPTIONS);
    expect(Object.keys(seen[1].body).sort()).toEqual(["max_tokens", "messages", "model", "provider", "response_format"]);
  });
  it("OM5: the model id comes from the caller; there is no retry by the package (one request per call)", async () => {
    const { seen, stand } = recorder(() => new Response("{}", { status: 500 }));
    const generate = makeLiveGenerate({ env, settings: { fetch: stand } });
    await expect(generate({ model: { id: "x/y" }, system: "S", prompt: "P", schema, maxOutputTokens: 100 })).rejects.toBeTruthy();
    expect(seen).toHaveLength(1);
    expect(seen[0].body.model).toBe("x/y");
  });
});

describe("CR-54 C: a failed call, and an error inside a 200", () => {
  it("OM6: 402 and 403 come out with their status", async () => {
    for (const status of [402, 403]) {
      const { stand } = recorder(() => new Response(JSON.stringify({ error: { code: status, message: "credits" } }), { status, headers: { "content-type": "application/json" } }));
      const generate = makeLiveGenerate({ env, settings: { fetch: stand } });
      await expect(callModel({ model: { id: "m" }, system: "S", prompt: "P", schema, maxOutputTokens: 100, generate }), String(status)).rejects.toMatchObject({ status });
    }
  });
  it("OM7: a 200 answer that carries an error is a failed call, with the error's own code as its status", async () => {
    const { stand } = recorder(() => new Response(JSON.stringify({ error: { code: 402, message: "Insufficient credits" } }), { status: 200, headers: { "content-type": "application/json" } }));
    const generate = makeLiveGenerate({ env, settings: { fetch: stand } });
    await expect(callModel({ model: { id: "m" }, system: "S", prompt: "P", schema, maxOutputTokens: 100, generate })).rejects.toMatchObject({ status: 402 });
  });
  it("OM8: a 200 with an error that has no code is a failed call too (status 502), and is never read as an answer", async () => {
    const { stand } = recorder(() => new Response(JSON.stringify({ error: { message: "provider returned error" } }), { status: 200, headers: { "content-type": "application/json" } }));
    const generate = makeLiveGenerate({ env, settings: { fetch: stand } });
    await expect(callModel({ model: { id: "m" }, system: "S", prompt: "P", schema, maxOutputTokens: 100, generate })).rejects.toMatchObject({ status: 502 });
  });
  it("OM9: a 200 with no choice is a failed call, not an empty answer", async () => {
    const { stand } = recorder(() => new Response(JSON.stringify({ id: "x", choices: [] }), { status: 200, headers: { "content-type": "application/json" } }));
    const generate = makeLiveGenerate({ env, settings: { fetch: stand } });
    await expect(callModel({ model: { id: "m" }, system: "S", prompt: "P", schema, maxOutputTokens: 100, generate })).rejects.toBeTruthy();
  });
});
