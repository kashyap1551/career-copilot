import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { DEFAULT_LIMIT, lastLimitSeen, Pacer } from "@/lib/v2/pacer";
import { ADS, PAIRS } from "@/lib/v2/day0Set";
import { V2_MODELS } from "@/lib/v2/models";
import { instructionsHashB } from "@/lib/v2/promptsB";
import { match1Main, type Match1Deps } from "@/scripts/v2/match1Main";

// CR-49 part D: the pacer starts with the last limit seen for that model, saved with its answers, and keeps 6,000 only when none is saved. No AI call, no network, no real file.
//
// HAND-WORKED (limit header 8,000 -> share 7,200; default 6,000 -> share 5,400):
//  lastLimitSeen: the answers in the order given; the LAST one with a valid header counts. A failed answer has no headers ({}), a header of 0 or text is not a limit; the commas of
//  "8,000" are read. Nothing valid -> null (and the pacer keeps 6,000).
//  Pacer started at 8,000: limit() is 8,000. A call of 3,000 that started at 0, the clock at 10,000, a call of worst 3,000: 3,000 + 3,000 = 6,000 <= 7,200 -> no wait. The same pacer
//  started at the default 6,000: 6,000 > 5,400 -> it waits until the minute has gone, 50,000.
//  A later header still overrides the start (observe).
//  match1, first call, nothing of its own saved yet: the Day 0B readings of the model carry the header 8,000. The whole prompt of a pair is about 2,600 input tokens (this fixture, see
//  the check below): 2,600 + 3,500 = 6,100 is over 5,400 but under 7,200. With the readings' limit read, no "over" note is printed; with the readings carrying no header the note is printed
//  (the old behaviour, kept for a model with nothing saved).

const clock = () => {
  let t = 0;
  const sleeps: number[] = [];
  return { now: () => t, sleep: async (ms: number) => void (sleeps.push(ms), (t += ms)), sleeps, set: (v: number) => void (t = v) };
};

describe("CR-49 D: the pacer's first limit", () => {
  it("D1: lastLimitSeen takes the last valid header, skips answers with none, reads commas, and gives null when nothing is saved", () => {
    expect(lastLimitSeen([])).toBeNull();
    expect(lastLimitSeen([{ limits: {} }, { limits: undefined }])).toBeNull();
    expect(lastLimitSeen([{ limits: { "x-ratelimit-limit-tokens": "0" } }, { limits: { "x-ratelimit-limit-tokens": "lots" } }])).toBeNull();
    expect(lastLimitSeen([{ limits: { "x-ratelimit-limit-tokens": "6000" } }, { limits: { "x-ratelimit-limit-tokens": "8,000" } }, { limits: {} }])).toBe(8000);
    expect(lastLimitSeen([{ limits: { "x-ratelimit-limit-tokens": "8000" } }, { limits: { "x-ratelimit-limit-tokens": "6000" } }])).toBe(6000);
  });

  it("D2: a pacer started with 8,000 shares 7,200 at once; without a start it keeps 6,000", async () => {
    expect(new Pacer(clock()).limit()).toBe(DEFAULT_LIMIT);
    expect(new Pacer(clock(), null).limit()).toBe(DEFAULT_LIMIT);
    const c = clock();
    const p = new Pacer(c, 8000);
    expect(p.limit()).toBe(8000);
    p.record(0, 3000);
    c.set(10_000);
    await p.before(3000);
    expect(c.sleeps).toEqual([]);
    const c2 = clock();
    const q = new Pacer(c2, null);
    q.record(0, 3000);
    c2.set(10_000);
    await q.before(3000);
    expect(c2.sleeps).toEqual([50_000]);
  });

  it("D3: a header seen later still overrides the start", () => {
    const p = new Pacer(clock(), 8000);
    p.observe({ "x-ratelimit-limit-tokens": "6000" });
    expect(p.limit()).toBe(6000);
  });
});

// ---- the match1 wiring
const KINDS: Record<string, [string, string]> = {};
ADS.forEach((a, i) => (KINDS[a.id] = [i < 4 ? "de" : "en", i < 9 ? "junior-product" : "senior"]));
const saved = (data: unknown, limits: Record<string, string> = {}) => JSON.stringify({ usage: { inputTokens: 1000, outputTokens: 500 }, seconds: 3, repaired: false, limits, data });
const AD_READING = { title: null, company: null, requirements: [{ group: "must", type: "tool", quote: "beta", summary: "s" }, { group: "must", type: "tool", quote: "gamma", summary: "s" }, { group: "must", type: "tool", quote: "delta", summary: "s" }, { group: "task", type: "experience", quote: "epsilon", summary: "s" }] };
const CV_READING = { location: null, languages: [], education: [], experience: [], projects: [], skills: [] };
const LONG = Array.from({ length: 60 }, (_, i) => `Worked on project number ${i} with beta and gamma for the team, delivering results every quarter of the year`).join("\n");

function world(header: Record<string, string>) {
  const f: Record<string, string> = {};
  for (const a of ADS) {
    f[a.file] = "Alpha beta gamma delta epsilon.";
    f[`fixtures/answer-keys/v2/ads/${a.id}.key.txt`] = `ad: ${a.id}\nlang: ${KINDS[a.id][0]}\nkind: ${KINDS[a.id][1]}\nread: x\nm|tool|beta\nm|tool|gamma\nm|tool|delta\nt|experience|epsilon\n`;
    f[`local-data/v2-day0b/A/ad-${a.id}.json`] = saved(AD_READING, header);
  }
  for (const cv of ["owner", "analyst", "dev"]) f[`local-data/v2-day0b/A/cv-${cv}.json`] = saved(CV_READING, header);
  f["fixtures/private-cvs/owner-test.txt"] = `Sam\n${LONG}`;
  f["fixtures/known-cases/sam-example-cv.txt"] = `Dev\n${LONG}`;
  for (const p of PAIRS) f[`fixtures/answer-keys/v2/pairs/${p.id}.key.txt`] = `pair: ${p.id}\ncv: ${p.cv}\nad: ${p.ad}\nr1 met L2\nr2 met L2\nr3 met L2\nr4 met L2\n`;
  for (const p of PAIRS) f[`local-data/v2-day0b/A/match-${p.id}.json`] = saved({ results: [] }, header);
  const out: string[] = [];
  let t = 1_000_000;
  const env: Record<string, string | undefined> = { V2_MATCH1_GO: "yes", EXPECT_INSTRUCTIONS_HASH: instructionsHashB() };
  const deps: Match1Deps = {
    args: ["--model", "qwen/qwen3.8-27b"],
    env,
    loadEnv: () => void (env.GROQ_API_KEY = "fake"),
    read: (p) => f[p] ?? null,
    write: (p, text) => void (f[p] = text),
    listModels: async () => V2_MODELS.map((m) => m.id),
    call: (async (a: { prompt: string; schema: z.ZodType }) => {
      t += 3000;
      const ids = [...a.prompt.matchAll(/^(R\d+):/gm)].map((m) => m[1]);
      return { data: { results: ids.map((id) => ({ requirement: id, status: "missing", lines: [], quote: null, reason: "r" })) }, usage: { inputTokens: 1000, outputTokens: 500 }, limits: header, seconds: 3, repaired: false };
    }) as Match1Deps["call"],
    sleep: async (ms) => void (t += ms),
    now: () => t,
    out: (s) => void out.push(s),
    err: (s) => void out.push(s),
  };
  return { deps, out: () => out.join(""), files: f };
}

describe("CR-49 D: v2:match1 starts its pacer with the limit saved with the model's readings", () => {
  it("D4: the readings carry 8,000: no 'over' note on the first call; the saved answers of this run carry it too", async () => {
    const w = world({ "x-ratelimit-limit-tokens": "8000" });
    await match1Main(w.deps);
    expect(w.out()).not.toMatch(/is over 5400/);
    expect(w.out()).not.toMatch(/is over 7200/);
  });

  it("D5: the readings carry no header: the old start (6,000, share 5,400) and its note, so the test fixture really is a case that differs", async () => {
    const w = world({});
    await match1Main(w.deps);
    expect(w.out()).toMatch(/is over 5400/);
  });

  it("D6: the first call is sized by the share of the saved limit: with 6,000 saved, the note names 5400", async () => {
    const w = world({ "x-ratelimit-limit-tokens": "6000" });
    await match1Main(w.deps);
    expect(w.out()).toMatch(/is over 5400/);
  });
});
