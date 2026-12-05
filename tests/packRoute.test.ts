import { APICallError } from "ai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const writePack = vi.fn();
vi.mock("@/lib/ai/writePack", () => ({ writePack: (...a: unknown[]) => writePack(...a) }));

import { POST } from "@/app/api/pack/route";
import { ReadAdError, toReadError } from "@/lib/ai/errors";
import { PACK_CONTACT } from "@/lib/shell/packWording";
import { REQUEST } from "./support/packWorld";

// CR-32: the route /api/pack, in the order of the other AI routes: kill switch, access code, body, schema, contact details, the one call. The writer is a
// stub: no AI. Expectations by hand.

const CODE = "a-test-code-of-20-ch";
const send = (body: unknown, header: string | null = CODE) =>
  POST(new Request("http://localhost/api/pack", { method: "POST", headers: header === null ? {} : { "x-access-code": header }, body: typeof body === "string" ? body : JSON.stringify(body) }));
const OK = { pack: { questions: [], gaps: [], ask: ["What does a week look like?"], whyMe: [] }, dropped: [], usage: { inputTokens: 1, outputTokens: 2 }, limits: { "x-ratelimit-remaining-tokens": "1" } };
const said = async (r: Response) => [r.status, r.headers.get("Cache-Control"), await r.json()] as const;

beforeEach(() => {
  vi.stubEnv("ACCESS_CODE", CODE);
  vi.stubEnv("NODE_ENV", "production");
  writePack.mockReset();
  writePack.mockResolvedValue(OK);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("CR-32 /api/pack", () => {
  it("RP1: a good request: 200 with the checked pack and what was dropped, nothing else, never cached; the writer gets the request as sent", async () => {
    expect(await said(await send(REQUEST))).toEqual([200, "no-store", { pack: OK.pack, dropped: [] }]);
    expect(writePack.mock.calls).toEqual([[REQUEST]]);
  });

  it("RP2: paused: 503 before the access code is looked at", async () => {
    vi.stubEnv("AI_ENABLED", "false");
    const r = await send(REQUEST, null);
    expect(r.status).toBe(503);
    expect(writePack).not.toHaveBeenCalled();
  });

  it("RP3: no or a wrong access code: 401, nothing read and nothing called", async () => {
    expect((await send(REQUEST, null)).status).toBe(401);
    expect((await send("not json", "wrong-code-wrong-code")).status).toBe(401);
    expect(writePack).not.toHaveBeenCalled();
  });

  it("RP4: not JSON, or wrong fields and limits: 400 with a fixed sentence that holds none of the input", async () => {
    const bad = [
      "not json",
      {},
      { ...REQUEST, requirements: [] },
      { ...REQUEST, requirements: Array.from({ length: 13 }, (_, i) => ({ id: i + 1, text: "x", importance: "must", result: "missing", lines: [] })) },
      { ...REQUEST, lines: Array.from({ length: 31 }, (_, i) => ({ n: i + 1, text: "x" })) },
      { ...REQUEST, lines: [{ n: 3, text: "y".repeat(201) }, { n: 4, text: "z" }] },
      { ...REQUEST, requirements: [{ ...REQUEST.requirements[0], lines: [7] }] },
      { ...REQUEST, extra: "SECRET-WORD" },
      { ...REQUEST, language: "de", address: "du" }, // CR-33: the language is the one code reads from the requirements
      { ...REQUEST, address: "Sie" },
      { ...REQUEST, language: "fr" },
    ];
    for (const body of bad) {
      const [status, cache, json] = await said(await send(body));
      expect([status, cache], JSON.stringify(body).slice(0, 60)).toEqual([400, "no-store"]);
      expect(JSON.stringify(json)).not.toContain("SECRET-WORD");
    }
    expect(writePack).not.toHaveBeenCalled();
  });

  it("RP5: a CV line with an email address, a phone number or a link: 400 with the contact sentence, and no call", async () => {
    for (const text of ["Write to jane.sample@example.com", "Call +49 30 0000000", "See https://example.org/jane"]) {
      expect(await said(await send({ ...REQUEST, lines: [{ n: 3, text }, { n: 4, text: "z" }] })), text).toEqual([400, "no-store", { error: PACK_CONTACT }]);
    }
    expect(writePack).not.toHaveBeenCalled();
  });

  it("RP6: an address in the ad's words goes as it is", async () => {
    const body = { ...REQUEST, requirements: [{ id: 1, text: "Write to recruiter@example.org", importance: "must", result: "missing", lines: [] }] };
    expect((await send(body)).status).toBe(200);
  });

  it("RP7: a busy service: 429 with its sentence; an unexpected throw: 500 and one fixed console line", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    writePack.mockRejectedValueOnce(new ReadAdError("The AI service is busy right now. Please try again in a minute.", 429, "detail text"));
    expect(await said(await send(REQUEST))).toEqual([429, "no-store", { error: "The AI service is busy right now. Please try again in a minute." }]);
    writePack.mockRejectedValueOnce(new Error("SECRET-WORD"));
    expect(await said(await send(REQUEST))).toEqual([500, "no-store", { error: "Something went wrong. Please try again." }]);
    expect(quiet.mock.calls).toEqual([["pack: unexpected error in route"]]);
  });

  it("RP8: the reader's errors for a pack say 'pack' in the log and speak of the interview pack", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(toReadError(new Error("boom"), "pack").message).toBe("Something went wrong while making the interview pack. Please try again.");
    expect(toReadError(new APICallError({ message: "x", url: "https://example.invalid", requestBodyValues: {}, statusCode: 429 }), "pack").status).toBe(429);
    expect(quiet.mock.calls).toEqual([["pack: unexpected error"], ["pack: AI service error, status 429"]]);
  });
});
