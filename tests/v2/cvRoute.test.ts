import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// CR-45 part 4: /api/v2/cv: the same doors as /api/cv (kill switch, access code, request limits, no contact details), then ONE reading. readCvV2 is a fake here:
// no AI call. The answer holds the checked reading and nothing else: no usage, no limits, no model name.

const readCvV2 = vi.fn();
vi.mock("@/lib/v2/readCvV2", () => ({ readCvV2: (...a: unknown[]) => readCvV2(...a) }));

import { POST } from "@/app/api/v2/cv/route";
import { ReadAdError } from "@/lib/ai/errors";
import { ACCESS_HEADER } from "@/lib/ai/accessMessages";
import { MAX_CV_LINES } from "@/lib/cv/limits";

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request("http://localhost/api/v2/cv", { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) }));

const reading = { cv: { skills: [], elsewhere: [], languages: [], education: [], experience: [], projects: [], location: null, unconfirmed: [], profile: { languages: [], place: null, years: null, education: { completed: null, inProgress: null } } }, lines: [{ id: "L1", text: "x", from: [1] }], tokens: 12345, seconds: 3, repaired: false };

beforeEach(() => {
  vi.stubEnv("V2_ENABLED", "true"); // CR-62b: the route is behind the switch (off: tests/v2live/switchOff.test.ts)
  readCvV2.mockReset();
  readCvV2.mockResolvedValue(reading);
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/v2/cv", () => {
  it("V2R1: answers with the checked reading only; the lines reach the reader unchanged", async () => {
    const res = await post({ lines: ["  a  ", "b"] });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Object.keys(body)).toEqual(["cv"]);
    expect(JSON.stringify(body)).not.toMatch(/12345|tokens|usage|gpt|qwen|ratelimit/);
    expect(readCvV2).toHaveBeenCalledWith(["  a  ", "b"]);
  });

  it("V2R2: refuses what is not valid, with 400 and no call", async () => {
    for (const body of ["{nope", {}, { lines: "a" }, { lines: [] }, { lines: ["a", ""] }, { lines: ["a\nb"] }, { lines: Array.from({ length: MAX_CV_LINES + 1 }, () => "a") }, { lines: ["Write to jane.sample@example.com"] }]) {
      const res = await post(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(readCvV2).not.toHaveBeenCalled();
  });

  it("V2R3: the kill switch: paused means 503 and no call", async () => {
    vi.stubEnv("AI_ENABLED", "false");
    const res = await post({ lines: ["a"] });
    expect(res.status).toBe(503);
    expect(readCvV2).not.toHaveBeenCalled();
  });

  it("V2R4: the access code, as in v1: in production without the right code the answer is 401 and nothing is read; with it, 200", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ACCESS_CODE", "an-invented-code-0123456789");
    expect((await post({ lines: ["a"] })).status).toBe(401);
    expect((await post({ lines: ["a"] }, { [ACCESS_HEADER]: "wrong-wrong-wrong-wrong" })).status).toBe(401);
    expect(readCvV2).not.toHaveBeenCalled();
    expect((await post({ lines: ["a"] }, { [ACCESS_HEADER]: "an-invented-code-0123456789" })).status).toBe(200);
  });

  it("V2R5: a failed reading answers with its plain message and status, never the service's words", async () => {
    readCvV2.mockRejectedValue(new ReadAdError("The AI service is busy right now. Please try again in a minute.", 429));
    const res = await post({ lines: ["a"] });
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "The AI service is busy right now. Please try again in a minute." });
    readCvV2.mockRejectedValue(new Error("boom with a secret"));
    const other = await post({ lines: ["a"] });
    expect(other.status).toBe(500);
    expect(JSON.stringify(await other.json())).not.toContain("secret");
  });

  it("V2R6: the answer is never stored by the browser or a cache: Cache-Control is no-store", async () => {
    expect((await post({ lines: ["a"] })).headers.get("cache-control")).toContain("no-store");
  });
});
