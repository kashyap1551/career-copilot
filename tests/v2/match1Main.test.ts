import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { ADS, PAIRS } from "@/lib/v2/day0Set";
import { V2_MODELS } from "@/lib/v2/models";
import { instructionsHash } from "@/lib/v2/prompts";
import { instructionsHashB } from "@/lib/v2/promptsB";
import { instructionsHashD, MATCH_INSTRUCTIONS_D } from "@/lib/v2/promptsD";
import { match1Main, MATCH1_DIR, type Match1Deps } from "@/scripts/v2/match1Main";

// CR-47 part C.5: `npm run v2:match1`, with a stand-in model. No AI call, no network, no real file.
//
// HAND-WORKED: the set is the Day 0 set (12 ads, 12 pairs, 3 CVs). Each ad reading has 4 requirements (3 musts of type tool: "beta", "gamma", "delta"; 1 task "epsilon"). The saved readings of
// Day 0B are in the fake folder for qwen (A: all 12 ads) and for gpt-oss (B: all but the ad v2-03, whose reading failed). So a real run for both models asks:
//  qwen: 12 matchings (one for each pair), gpt-oss: none (a pair is not ready, so the model is left out and nothing is sent for it).
// The matching instructions are the new ones (lib/v2/promptsD.ts); the go word is V2_MATCH1_GO; the flag is V2_MATCH_STEP=candidates; the cap is 60,000 tokens a model.

const KINDS: Record<string, [string, string]> = {};
ADS.forEach((a, i) => (KINDS[a.id] = [i < 4 ? "de" : "en", i < 9 ? "junior-product" : "senior"]));
const saved = (data: unknown, failed = false) => JSON.stringify({ usage: { inputTokens: 1000, outputTokens: 500 }, seconds: 3, repaired: false, limits: {}, ...(failed ? { failed: { status: 400 } } : { data }) });
const AD_READING = { title: null, company: null, requirements: [{ group: "must", type: "tool", quote: "beta", summary: "s" }, { group: "must", type: "tool", quote: "gamma", summary: "s" }, { group: "must", type: "tool", quote: "delta", summary: "s" }, { group: "task", type: "experience", quote: "epsilon", summary: "s" }] };
const CV_READING = { location: null, languages: [], education: [], experience: [], projects: [], skills: [] };

function files(options: { gptMissing?: string } = {}) {
  const f: Record<string, string> = {};
  for (const a of ADS) {
    f[a.file] = "Alpha beta gamma delta epsilon.";
    f[`fixtures/answer-keys/v2/ads/${a.id}.key.txt`] = `ad: ${a.id}\nlang: ${KINDS[a.id][0]}\nkind: ${KINDS[a.id][1]}\nread: x\nm|tool|beta\nm|tool|gamma\nm|tool|delta\nt|experience|epsilon\n`;
    f[`local-data/v2-day0b/A/ad-${a.id}.json`] = saved(AD_READING);
    f[`local-data/v2-day0b/B/ad-${a.id}.json`] = saved(AD_READING, a.id === (options.gptMissing ?? "v2-03"));
  }
  for (const cv of ["owner", "analyst", "dev"]) for (const l of ["A", "B"]) f[`local-data/v2-day0b/${l}/cv-${cv}.json`] = saved(CV_READING);
  f["fixtures/private-cvs/owner-test.txt"] = "Sam\nSkills: beta gamma";
  f["fixtures/known-cases/sam-example-cv.txt"] = "Dev\nSkills: beta gamma";
  for (const p of PAIRS) f[`fixtures/answer-keys/v2/pairs/${p.id}.key.txt`] = `pair: ${p.id}\ncv: ${p.cv}\nad: ${p.ad}\n` + (p.cv === "dev" ? "r1 missing\nr2 missing\nr3 missing\nr4 missing\n" : "r1 met L2\nr2 met L2\nr3 met L2\nr4 met L2\n");
  return f;
}

type Call = { system: string; model: string; max: number; prompt: string };
function world(options: { files?: Record<string, string>; fail?: (n: number, c: Call) => unknown; tokens?: { inputTokens: number; outputTokens: number } } = {}) {
  const fs = options.files ?? files();
  const out: string[] = [];
  const calls: Call[] = [];
  const env: Record<string, string | undefined> = {};
  let loaded = 0;
  let clock = 1_000_000;
  const deps: Match1Deps = {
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
      const call = { system: a.system, model: a.model.id, max: a.maxOutputTokens, prompt: a.prompt };
      calls.push(call);
      const failure = options.fail?.(calls.length, call);
      if (failure) throw failure;
      clock += 3000;
      const ids = [...a.prompt.matchAll(/^(R\d+):/gm)].map((m) => m[1]);
      const data = { results: ids.map((requirement) => ({ requirement, status: "missing", lines: [], quote: null, reason: "r" })) };
      return { data, usage: options.tokens ?? { inputTokens: 1000, outputTokens: 500 }, limits: {}, seconds: 3, repaired: false };
    }) as Match1Deps["call"],
    sleep: async (ms) => void (clock += ms),
    now: () => clock,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  };
  return { deps, fs, out: () => out.join(""), calls, env, loaded: () => loaded };
}
const go = (w: ReturnType<typeof world>) => {
  w.env.V2_MATCH_STEP = "candidates";
  w.env.V2_MATCH1_GO = "yes";
  w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashD();
};

describe("CR-47 v2:match1", () => {
  it("M1: --dry: no call, no settings read; the hash, the pairs that can run, the budget and the command with the flag, the go word and the hash; nothing is written", async () => {
    const w = world();
    w.env.V2_MATCH_STEP = "candidates"; // CR-48: the parked mode is now the one that needs the flag; the default mode is tested in match1Default.test.ts
    const before = Object.keys(w.fs).length;
    w.deps.args = ["--dry"];
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
    expect(Object.keys(w.fs).length).toBe(before);
    const text = w.out();
    expect(text).toContain(`V2_MATCH_STEP=candidates V2_MATCH1_GO=yes EXPECT_INSTRUCTIONS_HASH=${instructionsHashD()} npm run v2:match1`);
    expect(text).toContain("at most 60000 tokens for each model");
    expect(text).toContain("Model A (qwen/qwen3.8-27b): 12 of 12 pairs can run");
    expect(text).toContain("Model B (openai/gpt-oss-120b): 11 of 12 pairs can run");
    expect(text).toContain("P05: not ready");
    expect(instructionsHashD()).not.toBe(instructionsHash());
    expect(instructionsHashD()).not.toBe(instructionsHashB());
  });

  it("M2: a real run needs the flag, the go word and the hash; without any of them nothing is sent and the settings are not read", async () => {
    const w = world();
    expect(await match1Main(w.deps)).toBe(1); // no flag
    w.env.V2_MATCH_STEP = "candidates";
    expect(await match1Main(w.deps)).toBe(1); // no go word
    w.env.V2_MATCH1_GO = "yes";
    expect(await match1Main(w.deps)).toBe(1); // no hash
    w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB(); // another run's hash
    expect(await match1Main(w.deps)).toBe(1);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
  });

  it("M3: the run: qwen's 12 matchings with the new instructions; gpt-oss-120b is left out (one reading missing) and nothing is sent for it; the readings are not asked again and Day 0B's files are not written", async () => {
    const w = world();
    go(w);
    const written: string[] = [];
    const write = w.deps.write;
    w.deps.write = (p, t) => {
      written.push(p);
      write(p, t);
    };
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(12);
    expect(w.calls.every((c) => c.model === "qwen/qwen3.8-27b" && c.system === MATCH_INSTRUCTIONS_D)).toBe(true);
    expect(w.calls.every((c) => c.max === 3500)).toBe(true);
    expect(w.calls[0].prompt).toContain("<requirements>");
    expect(w.calls[0].prompt).toContain("<cv_lines>");
    expect(w.out()).toContain("Model B (openai/gpt-oss-120b) is left out");
    expect(written.filter((p) => p.startsWith(`${MATCH1_DIR}/A/match-`))).toHaveLength(12);
    expect(written.some((p) => p.startsWith("local-data/v2-day0b"))).toBe(false);
    expect(written.some((p) => p.startsWith(`${MATCH1_DIR}/B/`))).toBe(false);
    expect(written).toContain("docs/v2/MATCH1-QWEN-RESULTS.md");
    expect(written).not.toContain("docs/v2/MATCH1-GPT-OSS-RESULTS.md");
    const results = w.fs["docs/v2/MATCH1-QWEN-RESULTS.md"];
    expect(results).toContain("Match 1 results (CR-47), qwen/qwen3.8-27b");
    expect(results).toContain("## Rescored with the CR-47 rule (no new call)");
    expect(results).toContain("Tokens used: 18000"); // 12 calls of 1000 in and 500 out
  });

  it("M4: with the third saved reading of gpt-oss answered, both models run: 24 matchings, each model's own", async () => {
    const w = world({ files: files({ gptMissing: "none" }) });
    go(w);
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls.filter((c) => c.model === "qwen/qwen3.8-27b")).toHaveLength(12);
    expect(w.calls.filter((c) => c.model === "openai/gpt-oss-120b")).toHaveLength(12);
    expect(w.fs["docs/v2/MATCH1-GPT-OSS-RESULTS.md"]).toContain("openai/gpt-oss-120b");
  });

  it("M5: --model runs one model only", async () => {
    const w = world({ files: files({ gptMissing: "none" }) });
    go(w);
    w.deps.args = ["--model", "openai/gpt-oss-120b"];
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(12);
    expect(w.calls.every((c) => c.model === "openai/gpt-oss-120b")).toBe(true);
    w.deps.args = ["--model", "nobody/none"];
    expect(await match1Main(w.deps)).toBe(1);
  });

  it("M6: the cap is 60,000 tokens a model: the run stops before a call that could pass it, and says so; the saved answers stay", async () => {
    // each call uses 5,200 tokens. The budget asks first for the worst case (the input's estimate, about 1,500 here, plus 3,500 = about 5,000). Before the 12th call 57,200 are used and 57,200 + 5,000 is over 60,000:
    // it stops there, so 11 are asked (by hand: 11 x 5,200 = 57,200, and before the 11th 52,000 + 5,000 = 57,000 is under 60,000). The used tokens stay under 60,000.
    const w = world({ tokens: { inputTokens: 3200, outputTokens: 2000 } });
    go(w);
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(11);
    expect(w.calls.length * 5200).toBeLessThanOrEqual(60_000);
    expect(w.out()).toContain("the token cap of 60000 would be passed");
    expect(w.fs["docs/v2/MATCH1-QWEN-RESULTS.md"]).toContain("Incomplete");
  });

  it("M7: a call that fails is saved as failed and is NOT retried; the run goes on; the same command asks again only the failed one", async () => {
    const w = world({ fail: (n) => (n === 3 ? Object.assign(new Error("x"), { status: 429, retryAfterMs: 5000 }) : null) });
    go(w);
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(12); // 12 asked once each: the 429 with a wait was not asked again
    const failed = Object.entries(w.fs).filter(([p, t]) => p.startsWith(`${MATCH1_DIR}/A/match-`) && JSON.parse(t).failed);
    expect(failed).toHaveLength(1);
    expect(w.fs["docs/v2/MATCH1-QWEN-RESULTS.md"]).toContain("Incomplete");
    // the same command again: only the failed one
    const w2 = world({ files: w.fs });
    go(w2);
    expect(await match1Main(w2.deps)).toBe(0);
    expect(w2.calls).toHaveLength(1);
    expect(Object.keys(w2.fs).some((p) => p.startsWith(`${MATCH1_DIR}/A/failed/`))).toBe(true);
    expect(w2.fs["docs/v2/MATCH1-QWEN-RESULTS.md"]).not.toContain("Incomplete");
  });

  it("M8: a daily limit stops the run cleanly (exit 2), with the saved answers kept and no results file for that model", async () => {
    const w = world({ fail: (n) => (n === 2 ? Object.assign(new Error("x"), { status: 429, dailyLimit: true }) : null) });
    go(w);
    expect(await match1Main(w.deps)).toBe(2);
    expect(w.calls).toHaveLength(2);
    expect(w.out()).toContain("daily allowance of qwen/qwen3.8-27b is used up");
    expect(w.fs["docs/v2/MATCH1-QWEN-RESULTS.md"]).toBeUndefined();
    expect(w.fs[`${MATCH1_DIR}/A/match-P01.json`]).toBeDefined();
  });

  it("M9: a finished run asked again asks nothing", async () => {
    const w = world();
    go(w);
    await match1Main(w.deps);
    const w2 = world({ files: w.fs });
    go(w2);
    expect(await match1Main(w2.deps)).toBe(0);
    expect(w2.calls).toEqual([]);
  });
});
