import { APICallError, NoObjectGeneratedError } from "ai";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { callModel, type Generate } from "@/lib/v2/callModel";

// CR-44 part E: one call, and one repair try for an answer that is not valid. No network: a stand-in generate function. Hand-worked on a fake clock.

const schema = z.object({ ok: z.boolean() });
const MODEL = { id: "m" };
const invalid = (inputTokens: number, outputTokens: number) =>
  new NoObjectGeneratedError({ message: "bad", text: '{"ok": ', response: { id: "r", timestamp: new Date(), modelId: "m" }, usage: { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens } as never, finishReason: "stop" });
const good = (inputTokens: number, outputTokens: number, headers = {}): Awaited<ReturnType<Generate>> => ({ output: { ok: true }, usage: { inputTokens, outputTokens }, response: { headers }, finishReason: "stop" });
let clock = 0;
const now = () => (clock += 2_000); // each reading of the clock is 2 s later

describe("CR-44 callModel", () => {
  it("CMD1: a valid answer: the data, the tokens, only the rate-limit headers, the seconds", async () => {
    clock = 0;
    const generate = vi.fn<Generate>(async () => good(1000, 200, { "x-ratelimit-remaining-tokens": "5000", "set-cookie": "x" }));
    const r = await callModel({ model: MODEL, system: "s", prompt: "p", schema, maxOutputTokens: 100, generate, now });
    expect(r).toEqual({ data: { ok: true }, usage: { inputTokens: 1000, outputTokens: 200 }, limits: { "x-ratelimit-remaining-tokens": "5000" }, seconds: 2, repaired: false });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("CMD2: an invalid answer gets ONE repair try; both calls count; the second prompt shows the first answer", async () => {
    clock = 0;
    const generate = vi.fn<Generate>().mockRejectedValueOnce(invalid(1000, 300)).mockResolvedValueOnce(good(1500, 250));
    const r = await callModel({ model: MODEL, system: "s", prompt: "p", schema, maxOutputTokens: 100, generate, now });
    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate.mock.calls[1][0].prompt).toContain('{"ok": ');
    expect(r).toMatchObject({ usage: { inputTokens: 2500, outputTokens: 550 }, repaired: true });
  });

  it("CMD3: two invalid answers: no third try; the error says only that the shape was wrong, with the tokens spent", async () => {
    const generate = vi.fn<Generate>().mockRejectedValue(invalid(1000, 300));
    await expect(callModel({ model: MODEL, system: "s", prompt: "p", schema, maxOutputTokens: 100, generate, now })).rejects.toMatchObject({ message: "The answer was not in the expected shape.", usage: { inputTokens: 2000, outputTokens: 600 } });
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("CMD4: a 429 that names a wait: the error carries the status and the wait in ms, never the service's message; no repair, no second call", async () => {
    const error = new APICallError({ message: "SECRET-WORD", url: "https://example.invalid", requestBodyValues: {}, statusCode: 429, responseHeaders: { "retry-after": "12" } });
    const generate = vi.fn<Generate>().mockRejectedValue(error);
    const caught = await callModel({ model: MODEL, system: "s", prompt: "p", schema, maxOutputTokens: 100, generate, now }).catch((e: Error) => e);
    expect(caught).toMatchObject({ status: 429, retryAfterMs: 12_000 });
    expect((caught as Error).message).not.toContain("SECRET-WORD");
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("CMD5: any other failure: only its status", async () => {
    const error = new APICallError({ message: "SECRET-WORD", url: "https://example.invalid", requestBodyValues: {}, statusCode: 502 });
    const caught = await callModel({ model: MODEL, system: "s", prompt: "p", schema, maxOutputTokens: 100, generate: async () => Promise.reject(error), now }).catch((e: Error) => e);
    expect(caught).toMatchObject({ status: 502 });
    expect(caught).not.toHaveProperty("retryAfterMs");
  });
});
