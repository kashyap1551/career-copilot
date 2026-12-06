import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { V2_MODELS } from "@/lib/v2/models";
import { instructionsHashB } from "@/lib/v2/promptsB";
import { ADS, PAIRS } from "@/lib/v2/day0Set";
import { day0bConfigFor, day0Main, DAY0B_CONFIG, type Day0Deps } from "@/scripts/v2/day0Main";

// CR-45c part D: Day 0B finishes what is missing or failed and keeps every saved answer; the pacing and the waits are the new rules; the second model is run with
// `--model`. No AI call, no network, no file: a stand-in model and a stand-in clock, as in tests/v2/day0b.test.ts.
//
// HAND-WORKED (12 ads, 3 CVs, 12 pairs; the stand-in reads every ad as 4 requirements and answers every matching):
//  A first run in which the very first ad reading (ad-01) is refused with 400: 3 CV + 12 ad (1 failed) + 11 matchings (P01 has no reading to match) = 26 calls.
//  A second run (the same command again) asks only: ad-01 again, and P01. = 2 calls. If also the saved file of ad v2-09 and of its pair P08 are gone: + 2 = 4 calls.
//  The 23 other saved answers are not touched (their text is the same after the second run), and the failed record of ad-01 is kept under failed/.
//  Each call uses 1,500 tokens (1,000 in, 500 out); the stand-in clock moves 3,000 ms a call.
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

type Fail = { status: number; retryAfterMs?: number; dailyLimit?: boolean; code?: string; type?: string };
function world(fs: Record<string, string> = files()) {
  const out: string[] = [];
  const calls: { system: string; model: string; at: number }[] = [];
  const sleeps: number[] = [];
  const env: Record<string, string | undefined> = {};
  let clock = 1_000_000;
  const plan: { fail?: (n: number, kind: string) => Fail | undefined } = {};
  const deps: Day0Deps = {
    args: [],
    env,
    loadEnv: () => void (env.GROQ_API_KEY = "fake"),
    read: (p) => fs[p] ?? null,
    write: (p, t) => void (fs[p] = t),
    listModels: async () => V2_MODELS.map((m) => m.id),
    call: (async (a: { model: { id: string }; system: string; prompt: string; schema: z.ZodType; maxOutputTokens: number }) => {
      calls.push({ system: a.system, model: a.model.id, at: clock });
      const kind = a.system.startsWith("You read a CV") ? "cv" : a.system.startsWith("You read a job ad") ? "ad" : "match";
      const fail = plan.fail?.(calls.length, kind);
      if (fail) throw Object.assign(new Error("x"), fail);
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
    sleep: async (ms) => void (sleeps.push(ms), (clock += ms)),
    now: () => clock,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  };
  const go = () => {
    env.V2_DAY0B_GO = "yes";
    env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB();
  };
  return { deps, fs, out: () => out.join(""), calls, sleeps, env, plan, go };
}

const B = "local-data/v2-day0b/B";
describe("CR-45c Day 0B: only what is missing or failed", () => {
  it("F1: the same command again asks only the failed and the missing; every other saved answer is untouched; the failed record is kept", async () => {
    const w = world();
    w.go();
    w.plan.fail = (n, kind) => (n === 4 && kind === "ad" ? { status: 400, code: "json_validate_failed", type: "invalid_request_error" } : undefined);
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(0);
    expect(w.calls).toHaveLength(26);
    expect(JSON.parse(w.fs[`${B}/ad-ad-01.json`]).failed.status).toBe(400);

    // the owner types it again; one more saved answer (v2-09 and P08) is gone, as if it had never been asked
    delete w.fs[`${B}/ad-v2-09.json`];
    delete w.fs[`${B}/match-P08.json`];
    const before = { ...w.fs };
    w.plan.fail = undefined;
    w.calls.length = 0;
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(0);
    expect(w.calls).toHaveLength(4);
    const answered = (p: string) => p.startsWith(`${B}/`) && !p.includes("/failed/");
    const untouched = Object.keys(before).filter(answered).filter((p) => !["ad-ad-01", "ad-v2-09", "match-P01", "match-P08"].some((k) => p.endsWith(`${k}.json`)));
    expect(untouched.length).toBeGreaterThan(20);
    for (const p of untouched) expect(w.fs[p], p).toBe(before[p]);
    expect(JSON.parse(w.fs[`${B}/ad-ad-01.json`]).failed).toBeUndefined();
    expect(JSON.parse(w.fs[`${B}/failed/ad-ad-01-1.json`]).failed.code).toBe("json_validate_failed");
    expect(w.fs["docs/v2/DAY0B-RESULTS.md"]).toContain("Failed calls: 0");
  });

  it("F2: a run with nothing missing asks nothing", async () => {
    const w = world();
    w.go();
    await day0Main(w.deps, DAY0B_CONFIG);
    w.calls.length = 0;
    await day0Main(w.deps, DAY0B_CONFIG);
    expect(w.calls).toEqual([]);
  });

  it("F3: the tokens of the saved answers count toward the 150,000 cap", async () => {
    const w = world();
    w.go();
    await day0Main(w.deps, DAY0B_CONFIG);
    expect(w.out()).toContain("Tokens B: 40500"); // 27 x 1,500
    w.calls.length = 0;
    await day0Main(w.deps, DAY0B_CONFIG);
    expect(w.out().match(/Tokens B: 40500/g)).toHaveLength(2); // the kept answers are counted again, not asked again
    expect(w.calls).toEqual([]);
  });
});

describe("CR-45c Day 0B: the new pacing and waits in the run", () => {
  it("F4: before every call, the last 60 seconds' tokens plus the call stay under 90% of 6,000 (no header is seen)", async () => {
    const w = world();
    w.go();
    await day0Main(w.deps, DAY0B_CONFIG);
    expect(w.calls).toHaveLength(27);
    w.calls.forEach((c, i) => {
      const inWindow = w.calls.slice(0, i).filter((x) => c.at - x.at < 60_000).length * 1500;
      expect(inWindow + 1500, `call ${i + 1}`).toBeLessThanOrEqual(5400);
    });
  });

  it("F5: a 429 that names a wait: the wait, then the same call again, up to three waits; the fourth 429 is a failed call and the run goes on", async () => {
    const w = world();
    w.go();
    w.plan.fail = (n) => (n <= 2 ? { status: 429, retryAfterMs: 7123 } : n === 5 || n === 6 || n === 7 || n === 8 ? { status: 429, retryAfterMs: 4321 } : undefined);
    // calls 1 and 2 are refused, the 3rd (the same CV reading) answers; calls 5-8 are four refusals of the second ... one call is asked 4 times and fails
    await day0Main(w.deps, DAY0B_CONFIG);
    const said = w.out().split("\n").filter((l) => l.includes("asked for a wait after a 429"));
    expect(said.map((l) => /wait (\d) of 3/.exec(l)![1])).toEqual(["1", "2", "1", "2", "3"]); // two waits for the first call, three for the one that failed
    expect(said.filter((l) => l.includes("7 s"))).toHaveLength(2);
    expect(said.filter((l) => l.includes("4 s"))).toHaveLength(3);
    expect(w.calls).toHaveLength(32); // 27 + 2 + 3 asks again
    const failed = Object.entries(w.fs).filter(([p, t]) => p.startsWith(`${B}/`) && t.includes('"failed"'));
    expect(failed).toHaveLength(1);
    expect(JSON.parse(failed[0][1]).failed.status).toBe(429);
  });

  it("F6: a 429 that names the daily limit stops the run cleanly: the model is named, tomorrow's allowance is asked for, nothing is scored, saved answers stay, and the next run goes on", async () => {
    const w = world();
    w.go();
    w.plan.fail = (n) => (n === 6 ? { status: 429, retryAfterMs: 20_000, dailyLimit: true } : undefined);
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(2);
    expect(w.calls).toHaveLength(6);
    expect(w.out()).toContain("openai/gpt-oss-120b");
    expect(w.out()).toMatch(/tomorrow/i);
    expect(w.fs["docs/v2/DAY0B-RESULTS.md"]).toBeUndefined();
    expect(Object.keys(w.fs).filter((p) => p.startsWith(`${B}/`))).toHaveLength(5); // the five answered calls are saved; the refused one is not
    w.plan.fail = undefined;
    w.calls.length = 0;
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(0);
    expect(w.calls).toHaveLength(22); // 27 - 5
    expect(w.fs["docs/v2/DAY0B-RESULTS.md"]).toContain("Failed calls: 0");
  });
});

describe("CR-45c Day 0B for the second model", () => {
  const QWEN = "qwen/qwen3.8-27b";
  it("F7: --dry names the command with --model and the same hash; no call", async () => {
    const w = world();
    w.deps.args = ["--dry", "--model", QWEN];
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.out()).toContain(`V2_DAY0B_GO=yes EXPECT_INSTRUCTIONS_HASH=${instructionsHashB()} npm run v2:day0b -- --model ${QWEN}`);
    expect(w.out()).toContain("at most 150000 tokens");
  });

  it("F8: the run: 27 calls to qwen only, with the same prompts and limits; its answers and results are apart from gpt-oss's", async () => {
    const w = world();
    w.go();
    w.deps.args = ["--model", QWEN];
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(0);
    expect(w.calls).toHaveLength(27);
    expect(w.calls.every((c) => c.model === QWEN)).toBe(true);
    expect(Object.keys(w.fs).filter((p) => p.startsWith("local-data/v2-day0b/A/"))).toHaveLength(27);
    expect(Object.keys(w.fs).filter((p) => p.startsWith(`${B}/`))).toHaveLength(0);
    expect(w.fs["docs/v2/DAY0B-QWEN-RESULTS.md"]).toContain(QWEN);
    expect(w.fs["docs/v2/DAY0B-RESULTS.md"]).toBeUndefined();
  });

  it("F9: gpt-oss can be named too; any other model is refused before anything is sent", async () => {
    const w = world();
    w.go();
    w.deps.args = ["--model", "openai/gpt-oss-120b"];
    expect(await day0Main(w.deps, DAY0B_CONFIG)).toBe(0);
    expect(w.calls.every((c) => c.model === "openai/gpt-oss-120b")).toBe(true);
    const w2 = world();
    w2.go();
    w2.deps.args = ["--model", "some/other-model"];
    expect(await day0Main(w2.deps, DAY0B_CONFIG)).toBe(1);
    expect(w2.calls).toEqual([]);
    expect(day0bConfigFor("some/other-model")).toBeNull();
  });
});
