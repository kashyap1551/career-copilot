import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { checkAdRead } from "@/lib/v2/check";
import { ADS, PAIRS } from "@/lib/v2/day0Set";
import { V2_MODELS } from "@/lib/v2/models";
import { matchPrompt } from "@/lib/v2/prompts";
import { instructionsHashB, MATCH_INSTRUCTIONS_B } from "@/lib/v2/promptsB";
import { instructionsHashD } from "@/lib/v2/promptsD";
import { match1Main, MATCH1_DIR, MATCH1_RESULTS, type Match1Deps } from "@/scripts/v2/match1Main";
import { prepare } from "@/scripts/v2/day0Prepare";

// CR-48 part A.5: `npm run v2:match1` in its DEFAULT mode (no flag): the Day 0B matching prompt, the saved readings, the id read and the can't-tell rule after the model. A stand-in model; no AI
// call, no network, no real file.
//
// HAND-WORKED, as in tests/v2/match1Main.test.ts: 12 pairs; each ad reading has 4 requirements (R1 to R3: must, tool: "beta", "gamma", "delta"; R4: task, experience: "epsilon"). The pair keys say
// "met" for all four rows for the owner's and the analyst's pairs (10 pairs) and "missing" for all four for the developer's pairs (P11 and P12). The stand-in model answers "missing" for every
// requirement and writes the field `requirement` as the WHOLE line ("R1: [must, tool] words"), as Qwen did.
//  With the id read: each answer is found under its id. The 2 developer pairs agree on all 4 rows = 8 of the 48 compared rows: 16.7%. By type: tool 6 of 36 (2 pairs x 3 rows), experience 2 of 12.
//  Without the id read: no answer is found under any id, every row is "can't tell" (not found) and disagrees with both "met" and "missing": 0 of 48.
// Each saved call used 1000 in and 500 out: 12 matchings = 18,000 tokens.

const KINDS: Record<string, [string, string]> = {};
ADS.forEach((a, i) => (KINDS[a.id] = [i < 4 ? "de" : "en", i < 9 ? "junior-product" : "senior"]));
const saved = (data: unknown, failed = false) => JSON.stringify({ usage: { inputTokens: 1000, outputTokens: 500 }, seconds: 3, repaired: false, limits: {}, ...(failed ? { failed: { status: 400 } } : { data }) });
const AD_READING = { title: null, company: null, requirements: [{ group: "must", type: "tool", quote: "beta", summary: "s" }, { group: "must", type: "tool", quote: "gamma", summary: "s" }, { group: "must", type: "tool", quote: "delta", summary: "s" }, { group: "task", type: "experience", quote: "epsilon", summary: "s" }] };
const CV_READING = { location: null, languages: [], education: [], experience: [], projects: [], skills: [] };
const QWEN_DIR = `${MATCH1_DIR}/qwen-qwen3.8-27b`;
const GPT_DIR = `${MATCH1_DIR}/openai-gpt-oss-120b`;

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
  // the Day 0B matchings of Qwen, already saved: they must never be touched
  for (const p of PAIRS) f[`local-data/v2-day0b/A/match-${p.id}.json`] = saved({ results: [] });
  return f;
}

type Call = { system: string; model: string; max: number; prompt: string };
function world(options: { files?: Record<string, string>; fail?: (n: number, c: Call) => unknown; wholeLine?: boolean } = {}) {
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
      const whole = options.wholeLine ?? true;
      const data = { results: ids.map((id, i) => ({ requirement: whole ? `${id}: [${i < 3 ? "must" : "task"}, ${i < 3 ? "tool" : "experience"}] words` : id, status: "missing", lines: [], quote: null, reason: "r" })) };
      return { data, usage: { inputTokens: 1000, outputTokens: 500 }, limits: {}, seconds: 3, repaired: false };
    }) as Match1Deps["call"],
    sleep: async (ms) => void (clock += ms),
    now: () => clock,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  };
  return { deps, fs, out: () => out.join(""), calls, env, loaded: () => loaded, clock: () => clock };
}
const go = (w: ReturnType<typeof world>, hash = instructionsHashB()) => {
  w.env.V2_MATCH1_GO = "yes";
  w.env.EXPECT_INSTRUCTIONS_HASH = hash;
  w.deps.args = ["--model", "qwen/qwen3.8-27b"];
};

describe("CR-48 v2:match1, the default mode", () => {
  it("D1: --dry (no flag): no call, no settings read, nothing written; the Day 0B hash, the pairs that can run, the budget and the command without the flag", async () => {
    const w = world();
    const before = Object.keys(w.fs).length;
    w.deps.args = ["--dry"];
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
    expect(Object.keys(w.fs).length).toBe(before);
    const text = w.out();
    expect(text).toContain(`V2_MATCH1_GO=yes EXPECT_INSTRUCTIONS_HASH=${instructionsHashB()} npm run v2:match1`);
    expect(text).not.toContain("V2_MATCH_STEP");
    expect(text).toContain(`the Day 0B hash): ${instructionsHashB()}`);
    expect(text).toContain("at most 60000 tokens for each model");
    expect(text).toContain("Model A (qwen/qwen3.8-27b): 12 of 12 pairs can run");
    expect(text).toContain("Model B (openai/gpt-oss-120b): 11 of 12 pairs can run");
    expect(text).toContain("48 requirements in all");
  });

  it("D2: the default mode uses the Day 0B prompt hash: the evidence step's hash, an older run's hash, none or no go word send nothing and read no settings", async () => {
    const w = world();
    w.deps.args = ["--model", "qwen/qwen3.8-27b"];
    expect(await match1Main(w.deps)).toBe(1); // no go word
    w.env.V2_MATCH1_GO = "yes";
    expect(await match1Main(w.deps)).toBe(1); // no hash
    w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashD(); // the parked mode's hash
    expect(await match1Main(w.deps)).toBe(1);
    w.env.EXPECT_INSTRUCTIONS_HASH = "fddb66ae19"; // Day 0's hash
    expect(await match1Main(w.deps)).toBe(1);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
    expect(instructionsHashB()).toBe("005a88c15d"); // the pinned Day 0B hash
  });

  it("D3: the run: Qwen's 12 matchings with the Day 0B instructions and the Day 0B prompt; the saved readings are reused (no ad or CV call); Day 0B's files are never written", async () => {
    const w = world();
    go(w);
    const written: string[] = [];
    const write = w.deps.write;
    w.deps.write = (p, t) => {
      written.push(p);
      write(p, t);
    };
    const before = Object.fromEntries(Object.entries(w.fs).filter(([p]) => p.startsWith("local-data/v2-day0b")));
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(12); // only matchings: 12 pairs, no ad (11 distinct) and no CV call
    expect(w.calls.every((c) => c.model === "qwen/qwen3.8-27b" && c.system === MATCH_INSTRUCTIONS_B && c.max === 3500)).toBe(true);
    // the prompt is the Day 0B one, built from the saved reading: for the first pair, byte for byte
    const prepared = prepare((p) => w.fs[p] ?? null).prepared!;
    const first = prepared.pairs[0];
    const reqs = checkAdRead(AD_READING as never, first.ad.text).filter((r) => r.inAd);
    expect(w.calls[0].prompt).toBe(matchPrompt(reqs, first.cv.lines.lines));
    expect(written.filter((p) => p.startsWith(`${QWEN_DIR}/match-`))).toHaveLength(12);
    expect(written.some((p) => p.startsWith("local-data/v2-day0b"))).toBe(false);
    expect(Object.fromEntries(Object.entries(w.fs).filter(([p]) => p.startsWith("local-data/v2-day0b")))).toEqual(before);
    expect(written.some((p) => p.startsWith(`${GPT_DIR}/`))).toBe(false);
    expect(written).toContain(MATCH1_RESULTS);
    expect(MATCH1_RESULTS).toBe("docs/v2/MATCH-1-RESULTS.md");
    expect(w.fs[MATCH1_RESULTS]).toContain("Match 1 results (CR-48)");
    expect(w.fs[MATCH1_RESULTS]).toContain("Tokens used: 18000");
    expect(w.fs[MATCH1_RESULTS]).toContain(instructionsHashB());
  });

  it("D4: the id read is applied: answers written as the whole line are found under their ids (8 of 48 agree), and without it none would be (0 of 48)", async () => {
    const w = world();
    go(w);
    await match1Main(w.deps);
    const text = w.fs[MATCH1_RESULTS];
    expect(text).toContain("| Matching: status agrees with the key | 16.7% (8 of 48) | at least 75% | NO |");
    expect(text).toContain("status agrees 0.0% (0 of 48), verdict same level");
    expect(text).toContain("with them 16.7% (8 of 48)");
  });

  it("D5: the split by requirement type: counts per key type, after the two steps", async () => {
    const w = world();
    go(w);
    await match1Main(w.deps);
    const text = w.fs[MATCH1_RESULTS];
    expect(text).toContain("## Split by requirement type");
    expect(text).toContain("| tool | 36 | 36 | 16.7% (6 of 36) | 16.7% (6 of 36) |");
    expect(text).toContain("| experience | 12 | 12 | 16.7% (2 of 12) | 16.7% (2 of 12) |");
    expect(text).toContain("| all | 48 | 48 | 16.7% (8 of 48) | 16.7% (8 of 48) |");
    expect(text).toContain("| quality | 0 | 0 | n/a | n/a |");
  });

  it("D6: a failed call makes the run Incomplete (no bars, no split); the same command asks again only the failed one, and keeps its record", async () => {
    const w = world({ fail: (n) => (n === 3 ? Object.assign(new Error("x"), { status: 500 }) : null) });
    go(w);
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(12);
    let text = w.fs[MATCH1_RESULTS];
    expect(text).toContain("**Incomplete: 1 of 27 calls failed. Not scored.**");
    expect(text).not.toContain("### The bars");
    expect(text).not.toContain("## Split by requirement type");
    expect(text).toContain("| P03 | not run (the matching P03 did not answer) |");
    const w2 = world({ files: w.fs });
    go(w2);
    expect(await match1Main(w2.deps)).toBe(0);
    expect(w2.calls).toHaveLength(1);
    expect(Object.keys(w2.fs).some((p) => p.startsWith(`${QWEN_DIR}/failed/match-P03-`))).toBe(true);
    text = w2.fs[MATCH1_RESULTS];
    expect(text).not.toContain("**Incomplete");
    expect(text).toContain("### The bars");
  });

  it("D7: paced as Day 0B is: after a 429 that names a wait it waits that time and asks again (up to 3 waits); the call then answers", async () => {
    const w = world({ fail: (n) => (n === 2 ? Object.assign(new Error("x"), { status: 429, retryAfterMs: 5000 }) : null) });
    go(w);
    const start = w.clock();
    expect(await match1Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(13); // 12 pairs, the second asked twice
    expect(w.out()).toContain("The service asked for a wait after a 429: 5 s (wait 1 of 3 for this call).");
    expect(w.clock() - start).toBeGreaterThanOrEqual(5000);
    expect(w.fs[MATCH1_RESULTS]).not.toContain("**Incomplete");
    // a 429 that keeps naming a wait: 3 waits, then the call is saved as failed and the run goes on
    const w2 = world({ fail: (n) => (n >= 2 && n <= 5 ? Object.assign(new Error("x"), { status: 429, retryAfterMs: 1000 }) : null) });
    go(w2);
    await match1Main(w2.deps);
    expect(w2.calls).toHaveLength(15); // 1 + (1 try and 3 waits = 4 asks) + 10
    expect(w2.fs[MATCH1_RESULTS]).toContain("Incomplete: 1 of 27 calls failed");
  });

  it("D8: a daily limit stops the run cleanly (exit 2): the saved answers stay and no results file is written", async () => {
    const w = world({ fail: (n) => (n === 2 ? Object.assign(new Error("x"), { status: 429, dailyLimit: true }) : null) });
    go(w);
    expect(await match1Main(w.deps)).toBe(2);
    expect(w.out()).toContain("daily allowance of qwen/qwen3.8-27b is used up");
    expect(w.fs[MATCH1_RESULTS]).toBeUndefined();
    expect(w.fs[`${QWEN_DIR}/match-P01.json`]).toBeDefined();
  });

  it("D9: a finished run asked again asks nothing; the cap is 60,000 tokens a model", async () => {
    const w = world();
    go(w);
    await match1Main(w.deps);
    const w2 = world({ files: w.fs });
    go(w2);
    expect(await match1Main(w2.deps)).toBe(0);
    expect(w2.calls).toEqual([]);
    expect(w.out()).not.toContain("token cap");
  });

  it("D10: gpt-oss-120b with one reading missing is left out and nothing is sent for it; with every reading it runs in its own folder, and its section is added to the results file without removing Qwen's", async () => {
    const w = world();
    w.env.V2_MATCH1_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB();
    expect(await match1Main(w.deps)).toBe(0); // no --model: both models
    expect(w.out()).toContain("Model B (openai/gpt-oss-120b) is left out");
    expect(w.calls.every((c) => c.model === "qwen/qwen3.8-27b")).toBe(true);
    expect(Object.keys(w.fs).some((p) => p.startsWith(`${GPT_DIR}/`))).toBe(false);
    // the missing reading answered: gpt-oss runs, Qwen asks nothing
    w.fs["local-data/v2-day0b/B/ad-v2-03.json"] = saved(AD_READING);
    const w2 = world({ files: w.fs });
    w2.env.V2_MATCH1_GO = "yes";
    w2.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB();
    expect(await match1Main(w2.deps)).toBe(0);
    expect(w2.calls).toHaveLength(12);
    expect(w2.calls.every((c) => c.model === "openai/gpt-oss-120b")).toBe(true);
    expect(Object.keys(w2.fs).filter((p) => p.startsWith(`${GPT_DIR}/match-`))).toHaveLength(12);
    const text = w2.fs[MATCH1_RESULTS];
    expect(text).toContain("## Model A (qwen/qwen3.8-27b)");
    expect(text).toContain("## Model B (openai/gpt-oss-120b)");
  });
});
