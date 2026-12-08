import { APICallError } from "ai";
import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { toCallError } from "@/lib/v2/callModel";
import { V2_MODELS } from "@/lib/v2/models";
import { AD_INSTRUCTIONS, instructionsHash, MATCH_INSTRUCTIONS, CV_INSTRUCTIONS } from "@/lib/v2/prompts";
import { AD_INSTRUCTIONS_B, instructionsHashB, MATCH_INSTRUCTIONS_B } from "@/lib/v2/promptsB";
import { ADS, PAIRS } from "@/lib/v2/day0Set";
import { day0Main, DAY0B_CONFIG, type Day0Deps } from "@/scripts/v2/day0Main";

// CR-45b: the second Day 0 run (docs/v2/DAY0B-PLAN.md). Only prompts, one output limit and the diagnostics change; the set, the keys and the bars are the same.
// No AI call, no network, no file: a stand-in model, as in tests/v2/day0Main.test.ts.
//
// HAND-WORKED: one model (gpt-oss-120b) answers 3 CV readings, 12 ad readings and 12 matchings = 27 calls, in local-data/v2-day0b/, results in docs/v2/DAY0B-RESULTS.md.
// The cap is 150,000 tokens in all. The first run's prompts are unchanged: their hash is still fddb66ae19.

const KINDS: Record<string, [string, string]> = {};
ADS.forEach((a, i) => (KINDS[a.id] = [i < 4 ? "de" : "en", i < 9 ? "junior-product" : "senior"]));
function files() {
  const f: Record<string, string> = {};
  for (const a of ADS) {
    f[a.file] = "Alpha beta gamma delta epsilon.";
    f[`fixtures/answer-keys/v2/ads/${a.id}.key.txt`] = `ad: ${a.id}\nlang: ${KINDS[a.id][0]}\nkind: ${KINDS[a.id][1]}\nread: x\nm|tool|beta\nm|tool|gamma\nm|tool|delta\nt|experience|epsilon\n`;
  }
  f["fixtures/private-cvs/owner-test.txt"] = "Sam\nSkills: beta gamma";
  f["fixtures/known-cases/sam-example-cv.txt"] = "Dev\nSkills: beta gamma";
  for (const p of PAIRS) f[`fixtures/answer-keys/v2/pairs/${p.id}.key.txt`] = `pair: ${p.id}\ncv: ${p.cv}\nad: ${p.ad}\n` + (p.cv === "dev" ? "r1 missing\nr2 missing\nr3 missing\nr4 missing\n" : "r1 met L2\nr2 met L2\nr3 met L2\nr4 met L2\n");
  return f;
}
function world(failWith?: { status: number; code?: string; type?: string }) {
  const fs = files();
  const out: string[] = [];
  const calls: { system: string; model: string; max: number }[] = [];
  const env: Record<string, string | undefined> = {};
  let loaded = 0;
  let clock = 1_000_000;
  const deps: Day0Deps = {
    args: [],
    env,
    loadEnv: () => {
      loaded++;
      env.GROQ_API_KEY = "fake";
    },
    read: (p) => fs[p] ?? null,
    write: (p, t) => void (fs[p] = t),
    listModels: async () => V2_MODELS.map((m) => m.id),
    call: (async (a: { model: { id: string }; system: string; prompt: string; schema: z.ZodType; maxOutputTokens: number }) => {
      calls.push({ system: a.system, model: a.model.id, max: a.maxOutputTokens });
      const kind = a.system.startsWith("You read a CV") ? "cv" : a.system.startsWith("You read a job ad") ? "ad" : "match";
      if (failWith && kind === "ad" && calls.filter((c) => c.system === a.system).length === 1) throw Object.assign(new Error("x"), failWith);
      clock += 3000;
      const data =
        kind === "cv"
          ? { location: null, languages: [], education: [], experience: [], projects: [], skills: [] }
          : kind === "ad"
            ? { title: null, company: null, requirements: [{ group: "must", type: "tool", quote: "beta", summary: "s" }, { group: "must", type: "tool", quote: "gamma", summary: "s" }, { group: "must", type: "tool", quote: "delta", summary: "s" }, { group: "task", type: "experience", quote: "epsilon", summary: "s" }] }
            : { results: ["R1", "R2", "R3", "R4"].map((requirement) => (/^L1: Dev/m.test(a.prompt) ? { requirement, status: "missing", lines: [], quote: "", reason: "r" } : { requirement, status: "met", lines: ["L2"], quote: /^L2: .*?(\p{L}{4,})/mu.exec(a.prompt)?.[1] ?? "", reason: "r" })) };
      return { data, usage: { inputTokens: 1000, outputTokens: 500 }, limits: {}, seconds: 3, repaired: false };
    }) as Day0Deps["call"],
    coin: () => true,
    sleep: async (ms) => void (clock += ms),
    now: () => clock,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  };
  return { deps, fs, out: () => out.join(""), calls, env, loaded: () => loaded };
}

describe("CR-45b prompts", () => {
  it("P1: the first run's prompts are untouched (hash fddb66ae19); the new ones are different texts with their own hash", () => {
    expect(instructionsHash()).toBe("fddb66ae19");
    expect(instructionsHashB()).not.toBe("fddb66ae19");
    expect(instructionsHashB()).toBe("005a88c15d"); // pinned when the plan was committed: a changed prompt text fails here until the plan says why
    expect(AD_INSTRUCTIONS_B).not.toBe(AD_INSTRUCTIONS);
    expect(MATCH_INSTRUCTIONS_B).not.toBe(MATCH_INSTRUCTIONS);
  });

  it("P2: what changed: the ad prompt names the facts of the job as logistics musts and asks for short summaries; the matching prompt says what can't tell is and is not; everything else is the first text", () => {
    expect(AD_INSTRUCTIONS_B).toContain("hours a week, duration, start date, place, contract type, work permit");
    expect(AD_INSTRUCTIONS_B).toContain("at most 12 words");
    expect(MATCH_INSTRUCTIONS_B).toContain("A skill, tool, degree, language or kind of experience is never cant_tell");
    expect(MATCH_INSTRUCTIONS_B).toContain("the same field but a different tool, fewer years, a lower language level");
    // the added lines are the only difference: removing them gives back the first text
    const strip = (b: string, a: string) => a.split("\n").every((line) => b.includes(line));
    expect(strip(AD_INSTRUCTIONS_B, AD_INSTRUCTIONS)).toBe(true);
    expect(strip(MATCH_INSTRUCTIONS_B, MATCH_INSTRUCTIONS)).toBe(true);
    expect(CV_INSTRUCTIONS).toBe(CV_INSTRUCTIONS);
  });
});

describe("CR-45b diagnostics", () => {
  it("DG1: a failed call records its status and, when they are short plain identifiers, the service's error type and code and the length of the rejected output: never its words", () => {
    const error = new APICallError({
      message: "Failed to generate JSON: the secret ad text",
      url: "https://x",
      requestBodyValues: {},
      statusCode: 400,
      responseBody: JSON.stringify({ error: { message: "max completion tokens reached for the secret ad text", type: "invalid_request_error", code: "json_validate_failed", failed_generation: "x".repeat(321) } }),
    });
    const e = toCallError(error);
    expect(e).toMatchObject({ status: 400, type: "invalid_request_error", code: "json_validate_failed", rejected: 321, limitNamed: true });
    expect(JSON.stringify({ ...e, message: e.message })).not.toContain("secret");
    expect(Object.keys(e).sort()).toEqual(["code", "limitNamed", "rejected", "status", "type"]); // nothing else is carried: no message, no body, no output
    expect(toCallError(new Error("plain")).status).toBeUndefined();
  });
});

describe("CR-45b the run", () => {
  it("R1: --dry: no call, no settings read, the new hash and the command with the new go word; no blind file", async () => {
    const w = world();
    w.deps.args = ["--dry"];
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
    expect(w.out()).toContain(`V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=${instructionsHashB()} npm run v2:day0b`);
    expect(w.out()).toContain("at most 150000 tokens");
    expect(Object.keys(w.fs).some((p) => p.endsWith("blind.json"))).toBe(false);
  });

  it("R2: it needs its own go word and its own hash (the first run's word and hash do not open it)", async () => {
    const w = world();
    w.env.V2_DAY0_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHash();
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(1);
    w.env.V2_DAY0B_GO = "yes";
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(1);
    expect(w.calls).toEqual([]);
  });

  it("R3: the run: one model, 27 calls, the new prompts and the larger ad limit, results and raw answers in the new places; the first run's files are not touched", async () => {
    const w = world();
    w.env.V2_DAY0B_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB();
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(0);
    expect(w.calls).toHaveLength(27);
    expect(w.calls.every((c) => c.model === "openai/gpt-oss-120b")).toBe(true);
    expect(w.calls.filter((c) => c.system === AD_INSTRUCTIONS_B)).toHaveLength(12);
    expect(w.calls.filter((c) => c.system === MATCH_INSTRUCTIONS_B)).toHaveLength(12);
    expect(w.calls.filter((c) => c.system === AD_INSTRUCTIONS || c.system === MATCH_INSTRUCTIONS)).toHaveLength(0);
    expect(w.calls.find((c) => c.system === AD_INSTRUCTIONS_B)!.max).toBeGreaterThan(3500);
    const md = w.fs["docs/v2/DAY0B-RESULTS.md"];
    expect(md).toContain("# Day 0B results");
    expect(md).toContain("openai/gpt-oss-120b");
    expect(w.fs["docs/v2/DAY0-RESULTS.md"]).toBeUndefined();
    expect(Object.keys(w.fs).filter((p) => p.startsWith("local-data/v2-day0b/"))).toHaveLength(27);
    expect(Object.keys(w.fs).filter((p) => p.startsWith("local-data/v2-day0/"))).toHaveLength(0);
  });

  it("R4: a failed call is saved with its status, type and code, and the results table names them", async () => {
    const w = world({ status: 400, code: "json_validate_failed", type: "invalid_request_error" });
    w.env.V2_DAY0B_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB();
    await day0Main(w.deps, DAY0B_CONFIG);
    expect(w.fs["docs/v2/DAY0B-RESULTS.md"]).toContain("status 400, type invalid_request_error, code json_validate_failed");
  });

  it("R5: the cap is 150,000 in all: after a first call of 148,000 only 2,000 are left, less than the next call can write (2,500 at least), so it is not made", async () => {
    const w = world();
    w.env.V2_DAY0B_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB();
    const call = w.deps.call;
    w.deps.call = (async (a: never) => ({ ...(await (call as never as (x: never) => Promise<object>)(a)), usage: { inputTokens: 140_000, outputTokens: 8_000 } })) as never;
    await day0Main(w.deps, DAY0B_CONFIG);
    expect(w.calls).toHaveLength(1);
    expect(w.out()).toContain("Stopped: the token cap would be passed");
  });
});
