import fs from "node:fs";
import { APICallError } from "ai";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { callModel, type Generate } from "@/lib/v2/callModel";
import { failedLine, failureWords, keepingWords } from "@/scripts/v2/failureWords";

// CR-59 part B: what a SCRIPT keeps of a refused call. For status 400, 404, 413, 422, 429 and any 5xx: the service's message, OpenRouter's provider name and the provider's own message from
// error.metadata.raw; organisation ids removed, whitespace folded, at most 400 characters each. Never the request, a failed_generation or any output. The app's path is unchanged. Invented words only.

const api = (status: number, error: unknown) =>
  new APICallError({ message: "m", url: "https://example.invalid", requestBodyValues: { prompt: "REQUEST-MARKER" }, statusCode: status, responseHeaders: {}, responseBody: typeof error === "string" ? error : JSON.stringify({ error }) });

describe("CR-59 B failureWords", () => {
  it("B1 the statuses: 400, 404, 413, 422, 429, 500 and 503 give the words; 401, 402 and 403 give nothing", () => {
    for (const s of [400, 404, 413, 422, 429, 500, 503]) expect(failureWords(api(s, { message: "no" })), String(s)).toEqual({ message: "no" });
    for (const s of [200, 401, 402, 403]) expect(failureWords(api(s, { message: "no" })), String(s)).toBeNull();
    expect(failureWords(new Error("x"))).toBeNull();
    expect(failureWords(api(502, "<html>bad gateway</html>"))).toBeNull();
  });
  it("B2 the cuts: ids removed, whitespace folded, 400 characters; never a request or a failed_generation", () => {
    const said = failureWords(api(400, { message: ` a\n\n b  org_01abcXYZ9q c 0f8fad5b-d9cb-469f-a165-70867728950e `, failed_generation: "OUTPUT-MARKER", metadata: { provider_name: "P", raw: "x".repeat(900) } }))!;
    expect(said.message).toBe("a b [organisation id removed] c [id removed]");
    expect(said.providerMessage).toHaveLength(400);
    expect(JSON.stringify(said)).not.toMatch(/OUTPUT-MARKER|REQUEST-MARKER/);
  });
  it("B2b the provider's raw: JSON gives its message only; JSON without a message, or broken JSON, gives nothing of it; plain text is kept", () => {
    const of = (raw: unknown) => failureWords(api(400, { message: "m", metadata: { raw } }))?.providerMessage;
    expect(of('{"error":{"message":"inner"},"request":"REQUEST-MARKER"}')).toBe("inner");
    expect(of('{"message":"flat"}')).toBe("flat");
    expect(of({ error: { message: "already parsed" } })).toBe("already parsed");
    expect(of('{"failed_generation":"OUTPUT-MARKER"}')).toBeUndefined();
    expect(of('{"error": "cut off')).toBeUndefined();
    expect(of("overloaded, try later")).toBe("overloaded, try later");
  });
  it("B4 the app's path is unchanged: a plain generate gives no words; only the scripts' wrapper adds them, and callModel passes them on", async () => {
    const refuse: Generate = async () => {
      throw api(400, { message: "WORDS" });
    };
    const args = { model: { id: "m" }, system: "s", prompt: "p", schema: z.object({ a: z.string() }), maxOutputTokens: 10 };
    const plain = await callModel({ ...args, generate: refuse }).catch((e: object) => e);
    expect(plain).not.toHaveProperty("failureWords");
    expect(plain).not.toHaveProperty("serviceMessage");
    const kept = await callModel({ ...args, generate: keepingWords(refuse) }).catch((e: object) => e);
    expect(kept).toMatchObject({ status: 400, failureWords: { message: "WORDS" } });
    expect(kept).not.toHaveProperty("serviceMessage");
    // nothing of app/ or lib/ imports the scripts' function
    for (const f of ["lib/v2/live/openrouterModel.ts", "lib/v2/live/pipeline.ts", "lib/v2/live/handler.ts", "lib/v2/readCvV2.ts"]) expect(fs.readFileSync(f, "utf8"), f).not.toMatch(/failureWords|keepingWords/);
  });
  it("B5 the terminal line", () => {
    expect(failedLine("cv owner", 400, { message: "Provider returned error", provider: "Anthropic", providerMessage: "too complex" })).toBe("cv owner: status 400 (provider Anthropic): too complex\n");
    expect(failedLine("ad x", 500, { message: "broke" })).toBe("ad x: status 500: broke\n");
    expect(failedLine("match S01", undefined)).toBe("match S01: status none\n");
  });
  it("B6 every script that makes an AI call keeps the words: its entry calls through makeGenerate, and its logic saves them and prints the line", () => {
    for (const name of ["day0", "day0b", "day0c", "cv1", "cv2", "match1", "set2"]) {
      const entry = fs.readFileSync(`scripts/v2/${name}.ts`, "utf8");
      expect(entry, name).toContain("makeGenerate()");
      expect(entry, name).toContain("callModel({ ...a, generate })");
    }
    for (const name of ["day0Main", "day0cMain", "cv1Main", "cv2Main", "match1Main", "set2Main"]) {
      const main = fs.readFileSync(`scripts/v2/${name}.ts`, "utf8");
      expect(main, name).toContain("failedLine(");
      expect(main, name).toContain("failureWords");
    }
  });
});
