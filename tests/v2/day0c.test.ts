import { describe, expect, it } from "vitest";
import type { z } from "zod";
import type { Answered } from "@/lib/v2/callModel";
import { CostCap, COST_CAP_USD, DAY0C_HASH, DAY0C_MODELS, decide, LABELS, microDollars, type Candidate } from "@/lib/v2/day0c";
import { ADS, PAIRS } from "@/lib/v2/day0Set";
import { AD_INSTRUCTIONS_B, instructionsHashB, MATCH_INSTRUCTIONS_B } from "@/lib/v2/promptsB";
import { CV_INSTRUCTIONS } from "@/lib/v2/prompts";
import type { Bar } from "@/lib/v2/score";
import { DAY0C_DECISION, DAY0C_DIR, DAY0C_RESULTS, day0cMain, estimateCost, STOPPED_CREDITS, type Day0cDeps } from "@/scripts/v2/day0cMain";
import { prepare } from "@/scripts/v2/day0Prepare";

// CR-50 part D: Day 0C, the last model test: four models, Day 0B's prompts, a $3 cap, a 402 stop, blind letters, and the decision rule written before the run.
// No AI call, no network, no file. The material is the invented set of tests/v2/day0Main.test.ts: every ad is "Alpha beta gamma delta epsilon." with three key musts and one task; every
// pair key says r1 to r4 met L2 (the developer's pairs: missing).
//
// HAND-WORKED:
//  27 calls for each model (3 CVs, 12 ads, 12 matchings), 108 in all. The stand-in answers every call with 1,000 tokens in and 500 out.
//  Dollars of one call, in micro-dollars: ceil(1000 x in + 500 x out per million): Qwen 0 (Groq, free); gpt-oss-120b 330 + 355 = 685; Haiku 100 + 250 = 350; Sonnet 2,000 + 5,000 = 7,000.
//  For 27 calls: 0; 18,495; 9,450; 189,000. In all 216,945 micro-dollars, $0.22.

const KINDS: Record<string, [string, string]> = {};
ADS.forEach((a, i) => (KINDS[a.id] = [i < 4 ? "de" : "en", i < 9 ? "junior-product" : "senior"]));
const baseFiles = (): Record<string, string> => {
  const f: Record<string, string> = {};
  for (const a of ADS) {
    f[a.file] = "Alpha beta gamma delta epsilon.";
    f[`fixtures/answer-keys/v2/ads/${a.id}.key.txt`] = `ad: ${a.id}\nlang: ${KINDS[a.id][0]}\nkind: ${KINDS[a.id][1]}\nread: x\nm|tool|beta\nm|tool|gamma\nm|tool|delta\nt|experience|epsilon\n`;
  }
  f["fixtures/private-cvs/owner-test.txt"] = "Sam\nSkills: beta gamma";
  f["fixtures/known-cases/sam-example-cv.txt"] = "Dev\nSkills: beta gamma";
  for (const p of PAIRS) f[`fixtures/answer-keys/v2/pairs/${p.id}.key.txt`] = `pair: ${p.id}\ncv: ${p.cv}\nad: ${p.ad}\n` + (p.cv === "dev" ? "r1 missing\nr2 missing\nr3 missing\nr4 missing\n" : "r1 met L2\nr2 met L2\nr3 met L2\nr4 met L2\n");
  return f;
};

type Reply = (n: number, model: string, kind: "cv" | "ad" | "match") => Partial<Answered<unknown>> | { fail: { status: number } } | undefined;
function world(reply?: Reply) {
  const files = baseFiles();
  const out: string[] = [];
  const calls: { kind: string; model: string; system: string }[] = [];
  const written: string[] = [];
  let clock = 1_000_000;
  const env: Record<string, string | undefined> = {};
  let loaded = 0;
  const deps: Day0cDeps = {
    args: [],
    env,
    loadEnv: () => {
      loaded++;
      env.GROQ_API_KEY = "invented";
      env.OPENROUTER_API_KEY = "invented";
    },
    read: (p) => files[p] ?? null,
    write: (p, t) => {
      files[p] = t;
      written.push(p);
    },
    call: (async (a: { model: { id: string }; system: string; prompt: string; schema: z.ZodType }) => {
      const kind = a.system.startsWith("You read a CV") ? "cv" : a.system.startsWith("You read a job ad") ? "ad" : "match";
      calls.push({ kind, model: a.model.id, system: a.system });
      const r = reply?.(calls.length, a.model.id, kind);
      if (r && "fail" in r) throw Object.assign(new Error("x"), r.fail);
      clock += 3_000;
      const data = kind === "cv" ? { location: null, languages: [], education: [], experience: [], projects: [], skills: [] } : kind === "ad" ? { title: null, company: null, requirements: [{ group: "must", type: "tool", quote: "beta", summary: "s" }, { group: "must", type: "tool", quote: "gamma", summary: "s" }, { group: "must", type: "tool", quote: "delta", summary: "s" }, { group: "task", type: "experience", quote: "epsilon", summary: "s" }] } : { results: ["R1", "R2", "R3", "R4"].map((requirement) => (/^L1: Dev/m.test(a.prompt) ? { requirement, status: "missing", lines: [], quote: "", reason: "r" } : { requirement, status: "met", lines: ["L2"], quote: /^L2: .*?(\p{L}{4,})/mu.exec(a.prompt)?.[1] ?? "", reason: "r" })) };
      return { data, usage: { inputTokens: 1000, outputTokens: 500 }, limits: {}, seconds: 3, repaired: false, ...(r as object) };
    }) as Day0cDeps["call"],
    shuffle: (items) => [...items], // the order of DAY0C_MODELS: A = Qwen, B = gpt-oss-120b, C = Haiku, D = Sonnet
    sleep: async (ms) => {
      clock += ms;
    },
    now: () => clock,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  };
  return { deps, files, out: () => out.join(""), calls, written, env, loaded: () => loaded };
}
const go = (w: ReturnType<typeof world>) => {
  w.env.V2_DAY0C_GO = "yes";
  w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB();
};

describe("CR-50 Day 0C: the plan", () => {
  it("P1: four models: Qwen through Groq, the other three through OpenRouter, with the prices of the round (dollars per million tokens)", () => {
    expect(DAY0C_MODELS.map((m) => [m.name, m.model.id, m.via, m.inPerM, m.outPerM])).toEqual([
      ["Qwen", "qwen/qwen3.8-27b", "groq", 0, 0],
      ["gpt-oss-120b", "openai/gpt-oss-120b", "openrouter", 0.33, 0.71],
      ["Claude Haiku 5.5", "anthropic/claude-haiku-5.5", "openrouter", 0.1, 0.5],
      ["Claude Sonnet 5.5", "anthropic/claude-sonnet-5.5", "openrouter", 2, 10],
    ]);
    for (const m of DAY0C_MODELS) expect(m.model.provider === "openrouter").toBe(m.via === "openrouter"); // every OpenRouter model is sent with the privacy option (tests/v2/openrouter.test.ts)
    expect(COST_CAP_USD).toBe(3);
  });
  it("P2: Day 0B's prompts, unchanged: the hash is 005a88c15d and the run sends exactly those three texts", async () => {
    expect(DAY0C_HASH).toBe("005a88c15d");
    expect(instructionsHashB()).toBe("005a88c15d");
    const w = world();
    go(w);
    await day0cMain(w.deps);
    const systems = new Set(w.calls.map((c) => c.system));
    expect(systems).toEqual(new Set([CV_INSTRUCTIONS, AD_INSTRUCTIONS_B, MATCH_INSTRUCTIONS_B]));
  });
  it("P3: the hash must match the prompts: a changed prompt would stop the run (the guard), and the wrong hash sends nothing", async () => {
    const w = world();
    w.env.V2_DAY0C_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = "0000000000";
    expect(await day0cMain(w.deps)).toBe(1);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
  });
  it("P4: --dry: no call, no settings file read, the models and prices, the estimate in dollars, the hash and the command; the mapping is saved and NOT printed", async () => {
    const w = world();
    w.deps.args = ["--dry"];
    expect(await day0cMain(w.deps)).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
    const out = w.out();
    expect(out).toContain("12 ads, 3 CVs, 12 pairs");
    expect(out).toContain(`V2_DAY0C_GO=yes EXPECT_INSTRUCTIONS_HASH=${DAY0C_HASH} npm run v2:day0c`);
    expect(out).toContain("prices may change");
    expect(out).toMatch(/Cost estimate in dollars, before any call: \*\*likely \$\d+\.\d\d, at most \$\d+\.\d\d\*\*/);
    expect(out).toContain("Hard cap for the whole run: $3");
    expect(JSON.parse(w.files[`${DAY0C_DIR}/blind.json`])).toEqual({ A: "qwen/qwen3.8-27b", B: "openai/gpt-oss-120b", C: "anthropic/claude-haiku-5.5", D: "anthropic/claude-sonnet-5.5" });
    expect(out).not.toContain("blind.json\"");
    const before = w.files[`${DAY0C_DIR}/blind.json`];
    w.deps.shuffle = (items) => [...items].reverse();
    await day0cMain(w.deps); // a second dry run keeps the mapping
    expect(w.files[`${DAY0C_DIR}/blind.json`]).toBe(before);
  });
  it("P5: the estimate by hand: a model's at-most is the sum, over its 27 calls, of the dollars of its input estimate plus the output limit", () => {
    const { prepared } = prepare((p) => baseFiles()[p] ?? null);
    const est = estimateCost(prepared!, DAY0C_MODELS);
    expect(est.map((e) => e.calls)).toEqual([27, 27, 27, 27]);
    expect(est[0].atMostMicro).toBe(0); // Qwen is free
    expect(est[3].atMostMicro).toBeGreaterThan(est[2].atMostMicro * 10); // Sonnet's prices are 20 and 20 times Haiku's: more than ten times
    expect(est[3].likelyMicro).toBeLessThan(est[3].atMostMicro);
    // 3 CV calls at 2,500 and 12 ad calls at 5,000 and 12 matchings at 3,500 of output, whatever the input, is at least this much for Sonnet at $10 per million
    expect(est[3].atMostMicro).toBeGreaterThanOrEqual((3 * 2500 + 12 * 5000 + 12 * 3500) * 10);
  });
});

describe("CR-50 Day 0C: the run", () => {
  it("R1: a real run needs the go word; the keys of both services are needed; nothing is sent without them", async () => {
    const w = world();
    expect(await day0cMain(w.deps)).toBe(1);
    w.env.V2_DAY0C_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB();
    w.deps.loadEnv = () => {
      w.env.GROQ_API_KEY = "invented"; // no OpenRouter key
    };
    expect(await day0cMain(w.deps)).toBe(1);
    expect(w.out()).toContain("OPENROUTER_API_KEY is not set. Nothing was sent.");
    expect(w.calls).toEqual([]);
  });
  it("R2: the whole run: 27 calls for each of the four models; the results use the letters A to D only; the dollars are the hand count", async () => {
    const w = world();
    go(w);
    expect(await day0cMain(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(108);
    expect(w.calls.slice(0, 27).every((c) => c.model === "qwen/qwen3.8-27b")).toBe(true);
    expect(w.calls.slice(81).every((c) => c.model === "anthropic/claude-sonnet-5.5")).toBe(true);
    const md = w.files[DAY0C_RESULTS];
    for (const l of LABELS) expect(md).toContain(`## Model ${l}`);
    for (const word of ["qwen", "gpt-oss", "claude", "anthropic", "Haiku", "Sonnet", "Qwen"]) expect(md).not.toContain(word);
    expect(md).toContain("Money spent in all: $0.22 of the $3 cap");
    expect(md).not.toContain("Stopped");
    expect(w.written.filter((p) => p.startsWith(`${DAY0C_DIR}/D/`))).toHaveLength(27);
    for (const p of w.written) expect(p).not.toMatch(/qwen|claude|gpt-oss|anthropic/);
    expect(microDollars(DAY0C_MODELS[1], 1000, 500) * 27 + microDollars(DAY0C_MODELS[2], 1000, 500) * 27 + microDollars(DAY0C_MODELS[3], 1000, 500) * 27).toBe(216_945);
  });
  it("R3: the blind letters follow the shuffle and are kept for the next run", async () => {
    const w = world();
    w.deps.shuffle = (items) => [...items].reverse(); // A = Sonnet, B = Haiku, C = gpt-oss, D = Qwen
    go(w);
    await day0cMain(w.deps);
    expect(JSON.parse(w.files[`${DAY0C_DIR}/blind.json`])).toEqual({ A: "anthropic/claude-sonnet-5.5", B: "anthropic/claude-haiku-5.5", C: "openai/gpt-oss-120b", D: "qwen/qwen3.8-27b" });
    expect(w.calls.slice(0, 27).every((c) => c.model === "qwen/qwen3.8-27b")).toBe(true); // the order of the run is by price, not by letter
    expect(w.written.filter((p) => p.startsWith(`${DAY0C_DIR}/D/`))).toHaveLength(27); // Qwen's answers are in D
  });
  it("R4: the $3 cap, asked at the worst case before each call: Qwen is free, gpt-oss answers 3 calls of 1,000,000 tokens out (about $0.71 each... here 2,000,000), and the 4th is refused before it is sent", async () => {
    // each gpt-oss call is reported as 2,000,000 tokens out: 2,000,000 x 0.71 = 1,420,000 micro-dollars = $1.42. After 1 call $1.42, after 2 $2.84.
    // Before call 3 (the third CV reading): 2.84 + worst(twice (input estimate x 0.33 + 2,500 x 0.71)) is about $0.004: allowed. After call 3: $4.26. Before call 4 (the first ad, ad-01): 4.26 > 3: refused.
    const w = world((n, model) => (model === "openai/gpt-oss-120b" ? { usage: { inputTokens: 1000, outputTokens: 2_000_000 } } : undefined));
    go(w);
    expect(await day0cMain(w.deps)).toBe(2); // stopped, not finished
    expect(w.calls.filter((c) => c.model === "openai/gpt-oss-120b")).toHaveLength(3); // the three CV readings
    expect(w.calls.filter((c) => c.model.startsWith("anthropic/"))).toHaveLength(0);
    const md = w.files[DAY0C_RESULTS];
    expect(md).toContain("The run stopped early: the $3 cap would be passed before ad ad-01");
    expect(md).not.toContain("every bar met: **yes** Stopped");
  });
  it("R5: a 402 from OpenRouter stops the run cleanly: the file says 'Stopped: OpenRouter credits', every answer so far is saved, the refused call is not saved, nothing later is asked", async () => {
    // calls 1 to 54 (Qwen, gpt-oss) answer; Haiku's calls 55 to 58 answer; call 59 is a 402
    const w = world((n) => (n === 59 ? { fail: { status: 402 } } : undefined));
    go(w);
    expect(await day0cMain(w.deps)).toBe(2);
    expect(w.calls).toHaveLength(59);
    expect(w.calls.some((c) => c.model === "anthropic/claude-sonnet-5.5")).toBe(false);
    const md = w.files[DAY0C_RESULTS];
    expect(md.startsWith(`${STOPPED_CREDITS}.`)).toBe(true);
    expect(w.written.filter((p) => p.startsWith(`${DAY0C_DIR}/C/`))).toHaveLength(4);
    expect(w.files[`${DAY0C_DIR}/C/cv-owner.json`]).toBeDefined();
    const incomplete = md.split("## Model ").filter((s) => s.startsWith("C") || s.startsWith("D"));
    expect(incomplete.every((s) => s.includes("Not scored"))).toBe(true);
    expect(md).toContain("## Model A");
  });
  it("R6: the same command goes on where it stopped: saved answers are not asked again, and the refused call is asked", async () => {
    const first = world((n) => (n === 59 ? { fail: { status: 402 } } : undefined));
    go(first);
    await day0cMain(first.deps);
    const second = world();
    Object.assign(second.files, first.files);
    go(second);
    expect(await day0cMain(second.deps)).toBe(0);
    expect(second.calls).toHaveLength(108 - 58);
  });
  it("R7: a failed call (a 404: no endpoint with zero data retention) is saved as failed, the run goes on, and the model is not scored", async () => {
    const w = world((n) => (n === 40 ? { fail: { status: 404 } } : undefined));
    go(w);
    await day0cMain(w.deps);
    // call 40 is gpt-oss-120b's 13th: 3 CV readings and the 10th ad, v2-07, which only pair P07 uses: that one matching is never asked (a matching is asked only when its ad was read): 107 calls
    expect(w.calls).toHaveLength(107);
    expect(JSON.parse(w.files[`${DAY0C_DIR}/B/ad-v2-07.json`]).failed.status).toBe(404);
    expect(w.files[DAY0C_RESULTS]).toContain("Incomplete: 1 of 26 calls failed. Not scored.");
  });
});

describe("CR-50 Day 0C: the cost cap itself", () => {
  it("C1: a call is allowed when what is spent plus its worst case (twice input and output, for the repair) stays within the cap", () => {
    const sonnet = DAY0C_MODELS[3];
    const cap = new CostCap(1_000_000); // $1
    // worst of 10,000 in and 5,000 out: 2 x (10,000 x 2 + 5,000 x 10) = 2 x 70,000 = 140,000 micro-dollars
    expect(cap.worstMicro(sonnet, 10_000, 5_000)).toBe(140_000);
    expect(cap.allows(sonnet, 10_000, 5_000)).toBe(true);
    cap.add(sonnet, 0, 86_000); // 860,000 spent
    expect(cap.allows(sonnet, 10_000, 5_000)).toBe(true); // 860,000 + 140,000 = 1,000,000: exactly the cap
    cap.add(sonnet, 1, 0); // 2 more
    expect(cap.allows(sonnet, 10_000, 5_000)).toBe(false);
  });
  it("C2: a model through Groq costs nothing and is always allowed", () => {
    const cap = new CostCap(1);
    expect(cap.allows(DAY0C_MODELS[0], 1_000_000, 1_000_000)).toBe(true);
  });
});

describe("CR-50 Day 0C: the decision, fixed before any call", () => {
  const bar = (name: string, met: boolean, value: number | null = null, shown = ""): Bar => ({ name, met, value, shown, target: "x" });
  const cand = (name: string, label: Candidate["label"], status: number, everyMet: boolean, withinOne: boolean, costMicro: number, incomplete = false): Candidate => ({
    name,
    label,
    costMicro,
    incomplete,
    bars: [bar("Matching: status agrees with the key", everyMet || status >= 75, status, `${status}%`), bar("Verdict: within one level in every pair", everyMet || withinOne), bar("Other", everyMet)],
  });
  it("X1: the cheapest model that meets every bar", () => {
    const d = decide([cand("Sonnet", "D", 90, true, true, 190_000), cand("Haiku", "C", 88, true, true, 9_000), cand("Qwen", "A", 60, false, false, 0)]);
    expect(d).toMatchObject({ kind: "meets-every-bar", name: "Haiku" });
  });
  it("X2: none meets every bar: among the models with 70% and every verdict within one level, the highest status agreement", () => {
    const d = decide([cand("Sonnet", "D", 78, false, true, 190_000), cand("Haiku", "C", 74, false, true, 9_000), cand("Qwen", "A", 60, false, true, 0)]);
    expect(d).toMatchObject({ kind: "highest-agreement", name: "Sonnet" });
    expect(d.why).toContain("Its gaps are shown in the app and the case study.");
  });
  it("X3: a tie in status goes to the cheaper", () => {
    const d = decide([cand("Sonnet", "D", 78, false, true, 190_000), cand("Haiku", "C", 78, false, true, 9_000)]);
    expect(d.name).toBe("Haiku");
  });
  it("X4: the highest is under 70%: no model is named, and no more runs of this kind are made", () => {
    const d = decide([cand("Sonnet", "D", 69, false, true, 190_000), cand("Haiku", "C", 60, false, true, 9_000)]);
    expect(d).toMatchObject({ kind: "none", name: null });
    expect(d.why).toContain("The next round redesigns matching, and no more runs of this kind are made.");
  });
  it("X5: the highest is 70% or more but a verdict is more than one level off: it does not qualify; the highest AMONG THOSE THAT QUALIFY is named (the reviewer's reading, 2026-12-07)", () => {
    const d = decide([cand("Sonnet", "D", 80, false, false, 190_000), cand("Haiku", "C", 72, false, true, 9_000)]);
    expect(d).toMatchObject({ kind: "highest-agreement", name: "Haiku" });
  });
  it("X5b: none qualifies (one under 70%, one with a verdict more than one level off): no model is named", () => {
    const d = decide([cand("Sonnet", "D", 80, false, false, 190_000), cand("Haiku", "C", 66, false, true, 9_000)]);
    expect(d).toMatchObject({ kind: "none", name: null });
    expect(d.why).toContain("no more runs of this kind are made");
  });
  it("X6: exactly 70% passes; an incomplete run cannot be named, whatever its bars say", () => {
    expect(decide([cand("Haiku", "C", 70, false, true, 9_000)])).toMatchObject({ kind: "highest-agreement", name: "Haiku" });
    expect(decide([cand("Sonnet", "D", 95, true, true, 190_000, true), cand("Haiku", "C", 71, false, true, 9_000)])).toMatchObject({ name: "Haiku" });
    expect(decide([cand("Sonnet", "D", 95, true, true, 190_000, true)])).toMatchObject({ kind: "none", name: null });
  });
  it("X7: --decide: from the saved answers only, the letters are named with the dollars of each; a stand-in that answers from the keys: every model meets every bar and the cheapest, Qwen, is named", async () => {
    const w = world();
    go(w);
    await day0cMain(w.deps);
    const before = w.calls.length;
    w.deps.args = ["--decide"];
    expect(await day0cMain(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(before); // no call
    const md = w.files[DAY0C_DECISION];
    expect(md).toContain("| A | Qwen | groq | $0.00 |");
    expect(md).toContain("| D | Claude Sonnet 5.5 | openrouter | $0.19 |");
    expect(md).toContain("**Qwen.**");
    expect(md).toContain("Total spent: $0.22");
  });
});
