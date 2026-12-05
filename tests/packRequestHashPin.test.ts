import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { capturePackRequestBody } from "@/lib/ai/packRequestBody";
import { PACK_REQUEST_HASH } from "@/lib/ai/packRequestHash";
import { INSTRUCTIONS_PACK } from "@/lib/ai/writePack";
import { requestHash } from "@/lib/engine/evalFingerprint";

// CR-32: the interview pack's request is pinned like the other AI requests, call-free (the real writer runs on a fake fetch), with the model
// openai/gpt-oss-120b. The value was computed from the instruction text of CR-32 (3,162 characters). If the prompt, the answer schema or a setting changes
// on purpose, change this literal AND lib/ai/packRequestHash.ts in the same commit, and say so in docs/DECISIONS.md.
const PINNED = "f45c38c0d8";

beforeEach(() => vi.stubEnv("GROQ_MODEL", "openai/gpt-oss-120b"));
afterEach(() => vi.unstubAllEnvs());

describe("CR-32: the pack's request hash is pinned", () => {
  it("PK1: the captured request hashes to the literal of this file and to PACK_REQUEST_HASH; the instruction text has 3,162 characters", async () => {
    const hash = requestHash(await capturePackRequestBody()).slice(0, 10);
    expect(hash).toBe(PINNED);
    expect(hash).toBe(PACK_REQUEST_HASH);
    expect(INSTRUCTIONS_PACK.length).toBe(3162);
  });

  it("PK2: it differs from the other pins", () => {
    for (const other of ["85357f8fac", "193e02ee3f", "e96370fe4c", "d8d0785f78", "5e3da9fa30"]) expect(PINNED).not.toBe(other);
  });
});
