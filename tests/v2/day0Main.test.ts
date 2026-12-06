import { describe, expect, it } from "vitest";
import type { z } from "zod";
import type { Answered } from "@/lib/v2/callModel";
import { ADS, PAIRS } from "@/lib/v2/day0Set";
import { V2_MODELS } from "@/lib/v2/models";
import { instructionsHash } from "@/lib/v2/prompts";
import { day0Main, DIR, RESULTS, type Day0Deps } from "@/scripts/v2/day0Main";

// CR-44 part E and F: the run's logic with a stand-in model. No AI call, no network, no file. The material is the invented set of tests/v2/day0Prepare.test.ts:
// every ad is "Alpha beta gamma delta epsilon." with three key musts (beta, gamma, delta) and one key task (epsilon); every pair key says r1 to r4 met L2.
//
// HAND-WORKED: 3 CVs + 12 ads + 12 matchings = 27 calls for each model, 54 in all. A model that answers from the keys meets every bar.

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
  // the developer's two pairs (P11, P12) are keyed "missing" everywhere: Long shot; the other ten are Strong. So the always-Strong easy answer is right in 10 of 12 = 83.3%, and a model that is right in 12 of 12 beats it (CR-45).
  for (const p of PAIRS) f[`fixtures/answer-keys/v2/pairs/${p.id}.key.txt`] = `pair: ${p.id}\ncv: ${p.cv}\nad: ${p.ad}\n` + (p.cv === "dev" ? "r1 missing\nr2 missing\nr3 missing\nr4 missing\n" : "r1 met L2\nr2 met L2\nr3 met L2\nr4 met L2\n");
  return f;
};

type Reply = (kind: "cv" | "ad" | "match", n: number, prompt: string) => Partial<Answered<unknown>> | { fail: { status: number; retryAfterMs?: number } };
function world(reply?: Reply, extra: Record<string, string> = {}) {
  const files = { ...baseFiles(), ...extra };
  const out: string[] = [];
  const calls: { kind: string; model: string }[] = [];
  const sleeps: number[] = [];
  const written: string[] = [];
  let clock = 1_000_000;
  const env: Record<string, string | undefined> = {};
  let loaded = 0;
  const deps: Day0Deps = {
    args: [],
    env,
    loadEnv: () => {
      loaded++;
      env.GROQ_API_KEY = "fake-key";
    },
    read: (p) => files[p] ?? null,
    write: (p, t) => {
      files[p] = t;
      written.push(p);
    },
    listModels: async () => V2_MODELS.map((m) => m.id),
    call: (async (a: { model: { id: string }; system: string; prompt: string; schema: z.ZodType }) => {
      const kind = a.system.startsWith("You read a CV") ? "cv" : a.system.startsWith("You read a job ad") ? "ad" : "match";
      calls.push({ kind, model: a.model.id });
      const r = reply?.(kind, calls.length, a.prompt);
      if (r && "fail" in r) throw Object.assign(new Error("x"), r.fail);
      clock += 3_000;
      const data = kind === "cv" ? { location: null, languages: [], education: [], experience: [], projects: [], skills: [] } : kind === "ad" ? { title: null, company: null, requirements: [{ group: "must", type: "tool", quote: "beta", summary: "s" }, { group: "must", type: "tool", quote: "gamma", summary: "s" }, { group: "must", type: "tool", quote: "delta", summary: "s" }, { group: "task", type: "experience", quote: "epsilon", summary: "s" }] } : { results: ["R1", "R2", "R3", "R4"].map((requirement) => (/^L1: Dev/m.test(a.prompt) ? { requirement, status: "missing", lines: [], quote: "", reason: "r" } : { requirement, status: "met", lines: ["L2"], quote: /^L2: .*?(\p{L}{4,})/mu.exec(a.prompt)?.[1] ?? "", reason: "r" })) };
      return { data, usage: { inputTokens: 1000, outputTokens: 500 }, limits: {}, seconds: 3, repaired: false, ...(r as object) };
    }) as Day0Deps["call"],
    coin: () => true,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
    now: () => clock,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  };
  return { deps, files, out: () => out.join(""), calls, sleeps, written, env, loaded: () => loaded };
}
const go = (w: ReturnType<typeof world>) => {
  w.env.V2_DAY0_GO = "yes";
  w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHash();
};

describe("CR-44 day0 run", () => {
  it("D1: --dry: no call, no settings file read, the plan and the command are printed, the blind mapping is saved and NOT printed", async () => {
    const w = world();
    w.deps.args = ["--dry"];
    expect(await day0Main(w.deps)).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
    expect(w.out()).toContain("12 ads, 3 CVs, 12 pairs");
    expect(w.out()).toContain(`EXPECT_INSTRUCTIONS_HASH=${instructionsHash()} npm run v2:day0`);
    expect(w.out()).toContain("320000 tokens in all and 170000 for each model");
    for (const m of V2_MODELS) expect(w.out()).not.toContain(m.id);
    expect(JSON.parse(w.files[`${DIR}/blind.json`])).toEqual({ A: V2_MODELS[0].id, B: V2_MODELS[1].id });
    const before = w.files[`${DIR}/blind.json`];
    w.deps.coin = () => false;
    await day0Main(w.deps); // a second dry run keeps the mapping
    expect(w.files[`${DIR}/blind.json`]).toBe(before);
  });

  it("D2: a real run needs the go word and the hash; without either nothing is sent and no settings are read", async () => {
    const w = world();
    expect(await day0Main(w.deps)).toBe(1);
    w.env.V2_DAY0_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = "0000000000";
    expect(await day0Main(w.deps)).toBe(1);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
  });

  it("D3: a set or keys that are not ready stop the run before anything: the problem is named", async () => {
    const w = world(undefined, { "fixtures/answer-keys/v2/pairs/P03.key.txt": "pair: P03\ncv: owner\nad: v2-01\nr1 met L9\nr2 met L2\nr3 met L2\nr4 met L2\n" });
    go(w);
    expect(await day0Main(w.deps)).toBe(1);
    expect(w.out()).toContain("P03 r1: the CV has no line L9");
    expect(w.calls).toEqual([]);
  });

  it("D4: a model that is not listed for the account: named by label only, nothing is sent", async () => {
    const w = world();
    go(w);
    w.deps.listModels = async () => [V2_MODELS[0].id];
    expect(await day0Main(w.deps)).toBe(1);
    expect(w.out()).toContain("Model B is not listed for this account");
    expect(w.calls).toEqual([]);
  });

  it("D5: the whole run: 27 calls for each model, results written with A and B only, every bar met by a model that answers from the keys", async () => {
    const w = world();
    go(w);
    expect(await day0Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(54);
    expect(w.calls.slice(0, 27).every((c) => c.model === V2_MODELS[0].id)).toBe(true);
    expect(w.calls.slice(27).every((c) => c.model === V2_MODELS[1].id)).toBe(true);
    const md = w.files[RESULTS];
    expect(md).toContain("## Model A");
    expect(md).toContain("## Model B");
    expect(md).toContain("Every bar met: **yes**");
    for (const m of V2_MODELS) expect(md).not.toContain(m.id);
    expect(w.written.filter((p) => p.startsWith(`${DIR}/A/`))).toHaveLength(27);
    for (const p of w.written) expect(p).not.toContain(V2_MODELS[0].id.split("/")[1]);
    expect(w.loaded()).toBe(1);
  });

  it("D6: a call that is already saved is not asked again", async () => {
    const first = world();
    go(first);
    await day0Main(first.deps);
    const again = world(undefined, Object.fromEntries(Object.entries(first.files).filter(([p]) => p.startsWith(`${DIR}/`))));
    go(again);
    await day0Main(again.deps);
    expect(again.calls).toEqual([]);
    expect(again.files[RESULTS]).toBe(first.files[RESULTS]);
  });

  it("D7: the token cap: a call whose worst case would pass the cap is not made; the run says where it stopped", async () => {
    // each call uses 100,000 tokens: after one call the model has 100,000; the next call's worst case (about 4,000 and more) is allowed, then at 200,000 none
    const w = world(() => ({ usage: { inputTokens: 90_000, outputTokens: 10_000 } }));
    go(w);
    await day0Main(w.deps);
    const perModel = (m: string) => w.calls.filter((c) => c.model === m).length;
    expect(perModel(V2_MODELS[0].id)).toBe(2); // 0 -> 100,000 -> 200,000 (the second was allowed at 100,000 + worst <= 170,000); then 200,000 + worst > 170,000
    expect(w.out()).toContain("Stopped: the token cap would be passed before");
    expect(w.files[RESULTS]).toContain("The run stopped early");
  });

  it("D8: a 429 that names a wait: that wait, one more try of the same call; a second 429 is recorded as failed and the run goes on; another status is not retried", async () => {
    // HAND-WORKED, model A, attempts counted from 1: cv owner: attempt 1 is a 429 (12 s), attempt 2 answers. cv analyst: attempt 3 is a 429 (5 s), attempt 4 is a 429 again: failed.
    // cv dev: attempt 5 answers. ad ad-01: attempt 6 is a 502: failed, not retried, and the pair that needs this ad (P01) is not matched. That leaves 11 ads and 11 matchings: 22 attempts.
    // Model A: 2 + 2 + 1 + 1 + 22 = 28. Model B: 27 (the failures name attempts 1, 3, 4 and 6 only). In all 55.
    const w = world((_k, call): ReturnType<Reply> => {
      if (call === 1) return { fail: { status: 429, retryAfterMs: 12_000 } };
      if (call === 3 || call === 4) return { fail: { status: 429, retryAfterMs: 5_000 } };
      if (call === 6) return { fail: { status: 502 } };
      return {};
    });
    go(w);
    await day0Main(w.deps);
    expect(w.sleeps).toContain(12_000);
    expect(w.sleeps.filter((s) => s === 5_000)).toHaveLength(1); // the wait comes once for a call, not after the second 429
    expect(w.calls).toHaveLength(55);
    expect(w.calls.filter((c) => c.model === V2_MODELS[0].id)).toHaveLength(28);
    expect(w.files[RESULTS]).toContain("Failed calls: 2.");
    expect(w.files[RESULTS]).toContain("Failed calls: 0.");
  });

  it("D9: the rate-limit headers are obeyed: little left in the minute means a longer wait before the next call", async () => {
    const w = world(() => ({ limits: { "x-ratelimit-remaining-tokens": "100", "x-ratelimit-limit-tokens": "6000" } }));
    go(w);
    await day0Main(w.deps);
    expect(Math.min(...w.sleeps)).toBeGreaterThanOrEqual(1500);
    expect(w.sleeps.some((s) => s >= 10_000)).toBe(true);
  });

  it("D10: CR-45: the results file has the table of key level against model level and the baseline line", async () => {
    const w = world();
    go(w);
    await day0Main(w.deps);
    const md = w.files[RESULTS];
    expect(md).toContain("### Key level against model level");
    expect(md).toContain("| Key \\ model | Not enough to judge | Long shot | Stretch | Good | Strong |");
    expect(md).toContain("| Strong | 0 | 0 | 0 | 0 | 10 |");
    expect(md).toContain("| Long shot | 0 | 2 | 0 | 0 | 0 |");
    expect(md).toContain("Always answering Strong would be right in 10 of 12 pairs (83.3%).");
  });
});
