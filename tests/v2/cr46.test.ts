import { APICallError } from "ai";
import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { serviceMessage } from "@/lib/ai/serviceError";
import { callModel } from "@/lib/v2/callModel";
import { ADS, PAIRS } from "@/lib/v2/day0Set";
import { V2_MODELS } from "@/lib/v2/models";
import { fitOutput, Pacer, pacedCall, SAFETY_MS } from "@/lib/v2/pacer";
import { instructionsHashB } from "@/lib/v2/promptsB";
import { DAY0B_CONFIG, day0bConfigFor, day0Main, type Day0Deps } from "@/scripts/v2/day0Main";

// CR-46: Qwen's Day 0B failed on our pacing again (11 of 19 calls refused with a 429 that named the output limit, and a results file that showed 0% verdicts for pairs that never ran).
// No AI call, no network, no file: a stand-in model and a stand-in clock, as in tests/v2/day0bRerun.test.ts. No fixture text is copied here; the stand-in texts are invented.
//
// HAND-WORKED
//  A. A Day 0B run in which the 4th call (the first ad reading, ad-01) is refused with 400: 3 CV readings + 12 ad readings (one failed) + 11 matchings (P01 has no reading of its ad to
//     match) = 26 calls asked, 1 failed, 27 - 26 = 1 never asked. So the file must say "Incomplete: 1 of 26 calls failed. Not scored.", list P01 as not run, and show no bars and no verdicts.
//  B. A 429 whose words hold an organisation id, the numbers of the limit, and (beside the message) a rejected output and the request: the record keeps the numbers, not the id, not the
//     rejected output, not the request. 400 characters at most; only a 429 has its words kept.
//  C. The observed sequence: the service refuses a request when, for the minute after each earlier call ended, those calls' input plus their maxOutputTokens, plus this request's, pass
//     8,000. A call of 1,000 input and 5,000 maxOutputTokens counts 6,000; it used 1,500. A second such call right after the 60 seconds from the START of the first is refused: the first
//     ended 3 s after it started. With the fix the second waits until 60 s + SAFETY_MS after the END of the first, and is answered.
//  C.2. A 429 of type tokens without a wait: wait until the window is empty (the first call is counted from its end + SAFETY_MS, so the wait is that + 60,000 minus the time passed); with
//     an empty window: 60,000; it is one of the 3 waits (4 asks at most).
//  C.3. input 3,000, configured 5,000, limit 8,000 (share 7,200): the cut is 7,200 - 3,000 = 4,200; a call of its kind wrote 1,359: floor 1,359 x 1.5 = 2,039 (rounded up) -> 4,200 stands.
//     Wrote 3,000: floor 4,500 > 4,200 -> stop. Nothing answered yet: no cut. 3,000 + 4,000 = 7,000 <= 7,200: no cut.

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

type Fail = { status: number; retryAfterMs?: number; code?: string; type?: string; limitNamed?: boolean; serviceMessage?: string };
type Sim = { limit: number; input: number };
function world(over: { fail?: (n: number, kind: string) => Fail | undefined; sim?: Sim; wrote?: number; call?: Day0Deps["call"] } = {}) {
  const fs = files();
  const out: string[] = [];
  const calls: { kind: string; at: number; max: number; refused: boolean }[] = [];
  const sleeps: number[] = [];
  const env: Record<string, string | undefined> = {};
  let clock = 1_000_000;
  const seen: { end: number; requested: number }[] = [];
  const deps: Day0Deps = {
    args: [],
    env,
    loadEnv: () => void (env.GROQ_API_KEY = "fake"),
    read: (p) => fs[p] ?? null,
    write: (p, t) => void (fs[p] = t),
    listModels: async () => V2_MODELS.map((m) => m.id),
    call:
      over.call ??
      ((async (a: { model: { id: string }; system: string; prompt: string; schema: z.ZodType; maxOutputTokens: number }) => {
        const kind = a.system.startsWith("You read a CV") ? "cv" : a.system.startsWith("You read a job ad") ? "ad" : "match";
        const entry = { kind, at: clock, max: a.maxOutputTokens, refused: false };
        calls.push(entry);
        const fail = over.fail?.(calls.length, kind);
        if (fail) throw Object.assign(new Error("x"), fail);
        if (over.sim) {
          const requested = over.sim.input + a.maxOutputTokens;
          const inWindow = seen.filter((e) => clock - e.end < 60_000).reduce((n, e) => n + e.requested, 0);
          if (inWindow + requested > over.sim.limit) {
            entry.refused = true;
            throw Object.assign(new Error("x"), { status: 429, type: "tokens", code: "rate_limit_exceeded", limitNamed: true });
          }
          seen.push({ end: clock + 3000, requested });
        }
        clock += 3000;
        const data =
          kind === "cv"
            ? { location: null, languages: [], education: [], experience: [], projects: [], skills: [] }
            : kind === "ad"
              ? { title: null, company: null, requirements: [{ group: "must", type: "tool", quote: "beta", summary: "s" }, { group: "must", type: "tool", quote: "gamma", summary: "s" }, { group: "must", type: "tool", quote: "delta", summary: "s" }, { group: "task", type: "experience", quote: "epsilon", summary: "s" }] }
              : { results: ["R1", "R2", "R3", "R4"].map((requirement) => (/^L1: Dev/m.test(a.prompt) ? { requirement, status: "missing", lines: [], quote: "", reason: "r" } : { requirement, status: "met", lines: ["L2"], quote: /^L2: .*?(\p{L}{4,})/mu.exec(a.prompt)?.[1] ?? "", reason: "r" })) };
        const input = over.sim?.input ?? 1000;
        const output = over.wrote !== undefined && kind === "ad" ? over.wrote : 500;
        return { data, usage: { inputTokens: input, outputTokens: output }, limits: over.sim ? { "x-ratelimit-limit-tokens": String(over.sim.limit) } : {}, seconds: 3, repaired: false };
      }) as Day0Deps["call"]),
    coin: () => true,
    sleep: async (ms) => void (sleeps.push(ms), (clock += ms)),
    now: () => clock,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  };
  env.V2_DAY0B_GO = "yes";
  env.EXPECT_INSTRUCTIONS_HASH = instructionsHashB();
  return { deps, fs, out: () => out.join(""), calls, sleeps };
}
const RESULTS = "docs/v2/DAY0B-RESULTS.md";

describe("CR-46 part A: a run with failed calls is not scored", () => {
  it("A1: one failed call: the file says so, lists it, shows no bars, no verdicts, no splits; the pair that never ran is 'not run'", async () => {
    const w = world({ fail: (n) => (n === 4 ? { status: 400, code: "json_validate_failed", type: "invalid_request_error" } : undefined) });
    await day0Main(w.deps, DAY0B_CONFIG);
    const md = w.fs[RESULTS];
    expect(md).toContain("**Incomplete: 1 of 26 calls failed. Not scored.**");
    expect(md).toContain("1 more calls were never asked");
    expect(md).toContain("| ad ad-01 |"); // the failed call is listed
    expect(md).toContain("| P01 | not run (the ad reading ad-01 did not answer) |");
    expect(md).toContain("| P02 | yes |");
    for (const gone of ["### The bars", "Every bar met", "### Split", "### Verdicts, pair by pair", "Not enough to judge", "Key level against model level"]) expect(md, gone).not.toContain(gone);
    expect(md).toContain("Failed calls: 1.");
    expect(w.out()).toContain("not scored");
  });

  it("A2: a not-run pair is never a verdict: with the matching of one pair refused, that pair is 'not run' and no verdict row or 'Not enough to judge' appears for any pair", async () => {
    const w = world({ fail: (n, kind) => (kind === "match" && n === 20 ? { status: 503 } : undefined) });
    await day0Main(w.deps, DAY0B_CONFIG);
    const md = w.fs[RESULTS];
    expect(md).toContain("**Incomplete: 1 of 27 calls failed. Not scored.**");
    expect(md.match(/not run \(the matching P\d\d did not answer\)/g)).toHaveLength(1);
    expect(md).not.toContain("Not enough to judge");
    expect(md).not.toContain("### Verdicts");
  });

  it("A3: a full run is scored as before: the bars, the splits and the verdicts are there, and there is no 'Incomplete'", async () => {
    const w = world();
    await day0Main(w.deps, DAY0B_CONFIG);
    const md = w.fs[RESULTS];
    expect(w.calls).toHaveLength(27);
    expect(md).toContain("### The bars");
    expect(md).toContain("### Verdicts, pair by pair");
    expect(md).toContain("Failed calls: 0.");
    expect(md).not.toContain("Incomplete");
  });

  it("A4: a run stopped by the cap before every call was asked is not scored either, and says how many calls were not asked", async () => {
    const w = world();
    await day0Main(w.deps, { ...DAY0B_CONFIG, totalCap: 6000, modelCap: 6000 });
    const md = w.fs[RESULTS];
    expect(md).toMatch(/\*\*Incomplete: the run stopped before \d+ calls were asked\. Not scored\.\*\*/);
    expect(md).not.toContain("### The bars");
  });
});

describe("CR-46 part B: the failed record keeps the 429's words, without the organisation id and without any CV or ad text", () => {
  const body = (message: string, extra: object = {}) => JSON.stringify({ error: { message, type: "tokens", code: "rate_limit_exceeded", ...extra } });
  const api = (status: number, responseBody: string) => new APICallError({ message: "m", url: "https://example.invalid", requestBodyValues: { prompt: "AD-TEXT-MARKER cv line" }, statusCode: status, responseHeaders: {}, responseBody });
  const WORDS = "Rate limit reached for model `m/x` in organization `org_01abcXYZ9q` service tier `on_demand` on tokens per minute (TPM): Limit 8000, Used 6500, Requested 6700. Please try again in 3.2s.";

  it("B1: serviceMessage: a 429 gives its words with the organisation id removed; any other status gives nothing; at most 400 characters", () => {
    const said = serviceMessage(api(429, body(WORDS)))!;
    expect(said).toContain("Limit 8000, Used 6500, Requested 6700");
    expect(said).not.toContain("org_01abcXYZ9q");
    expect(said).toContain("[organisation id removed]");
    expect(serviceMessage(api(400, body(WORDS)))).toBeNull();
    expect(serviceMessage(api(429, "not json"))).toBeNull();
    expect(serviceMessage(new Error("x"))).toBeNull();
    expect(serviceMessage(api(429, body("x".repeat(900))))!.length).toBe(400);
  });

  it("B2: through a whole run: the saved failed record holds the numbers of the limit and not the id, the rejected output, the request or the fixture text", async () => {
    const generate = async () => {
      throw api(429, body(WORDS, { failed_generation: "CV-TEXT-MARKER" }));
    };
    const w = world({ call: (async (a: { model: never; system: string; prompt: string; schema: z.ZodType; maxOutputTokens: number }) => callModel({ ...a, generate: generate as never })) as Day0Deps["call"] });
    await day0Main(w.deps, DAY0B_CONFIG);
    const saved = Object.entries(w.fs).filter(([p, t]) => p.startsWith("local-data/v2-day0b/B/") && t.includes('"failed"'));
    expect(saved.length).toBeGreaterThan(0);
    for (const [, text] of saved) {
      expect(text).toContain("Requested 6700");
      for (const forbidden of ["org_01abcXYZ9q", "CV-TEXT-MARKER", "AD-TEXT-MARKER", "Alpha beta gamma"]) expect(text, forbidden).not.toContain(forbidden);
    }
    expect(w.fs[RESULTS]).toContain("Requested 6700");
    expect(w.fs[RESULTS]).not.toContain("org_01abcXYZ9q");
  });
});

describe("CR-46 part C: the pacer counts what the service counts", () => {
  function clock(start = 0) {
    let t = start;
    const sleeps: number[] = [];
    return { now: () => t, sleep: async (ms: number) => void (sleeps.push(ms), (t += ms)), sleeps, advance: (ms: number) => void (t += ms) };
  }
  const tokens429 = () => Object.assign(new Error("x"), { status: 429, type: "tokens", code: "rate_limit_exceeded", limitNamed: true });
  const ok = { usage: { inputTokens: 1000, outputTokens: 500 }, limits: { "x-ratelimit-limit-tokens": "8000" } };

  // a stand-in service: counts, for the minute after each answered call ended, its input plus its maxOutputTokens
  function service(c: ReturnType<typeof clock>) {
    const seen: { end: number; requested: number }[] = [];
    const asked: number[] = [];
    return {
      asked,
      call: (maxOut: number) => async () => {
        asked.push(c.now());
        const requested = 1000 + maxOut;
        if (seen.filter((e) => c.now() - e.end < 60_000).reduce((n, e) => n + e.requested, 0) + requested > 8000) throw tokens429();
        c.advance(3000); // the call takes 3 s
        seen.push({ end: c.now(), requested });
        return ok;
      },
    };
  }
  const go = (c: ReturnType<typeof clock>, p: Pacer, call: () => Promise<typeof ok>, extra: object = {}) => pacedCall({ pacer: p, model: "m/x", worst: 7000, call, now: c.now, sleep: c.sleep, log: () => undefined, ...extra });

  it("C1: the observed sequence: a pass of 1,500 used tokens, then the next call: it counted 6,000, so the next must wait for its minute to end; with 'requested' counting it waits and passes, counting what was used it is refused", async () => {
    const c = clock();
    const s = service(c);
    const p = new Pacer(c);
    expect((await go(c, p, s.call(5000), { count: "requested", maxOut: 5000, maxWaits: 0 })).ok).toBe(true);
    expect((await go(c, p, s.call(5000), { count: "requested", maxOut: 5000, maxWaits: 0 })).ok).toBe(true);
    // the 2nd was asked 60 s + SAFETY_MS after the 1st ended (3,000), not 60 s after it started
    expect(s.asked[1] - s.asked[0]).toBe(3000 + SAFETY_MS + 60_000);

    const c2 = clock();
    const s2 = service(c2);
    const p2 = new Pacer(c2);
    expect((await go(c2, p2, s2.call(5000), { maxWaits: 0 })).ok).toBe(true);
    const second = await go(c2, p2, s2.call(5000), { maxWaits: 0 }); // the CR-45c rule: counts the 1,500 it used, from its start
    expect(second.ok).toBe(false);
  });

  it("C2: a 429 that names the token limit but no wait: wait until the window is empty, ask again; with an empty window a whole minute; one of the 3 waits", async () => {
    const c = clock();
    const p = new Pacer(c);
    const log: string[] = [];
    // a call answered at once (counts from 2,000 on, for 60 s): then a refusal without a wait: the window empties at 62,000
    await pacedCall({ pacer: p, model: "m/x", worst: 1000, call: async () => ok, now: c.now, sleep: c.sleep, log: () => undefined, count: "requested", maxOut: 2000 });
    let n = 0;
    const out = await pacedCall({ pacer: p, model: "m/x", worst: 1000, call: async () => (++n === 1 ? Promise.reject(tokens429()) : ok), now: c.now, sleep: c.sleep, log: (l) => void log.push(l), count: "requested", maxOut: 2000 });
    expect(out.ok).toBe(true);
    expect(c.sleeps).toEqual([62_000]);
    expect(log[0]).toContain("wait 1 of 3");

    const c2 = clock();
    let m = 0;
    const e = await pacedCall({ pacer: new Pacer(c2), model: "m/x", worst: 1000, call: async () => (++m === 1 ? Promise.reject(tokens429()) : ok), now: c2.now, sleep: c2.sleep, log: () => undefined });
    expect(e.ok).toBe(true);
    expect(c2.sleeps).toEqual([60_000]); // an empty window: a whole minute

    const c3 = clock();
    let k = 0;
    const f = await pacedCall({ pacer: new Pacer(c3), model: "m/x", worst: 1000, call: async () => (++k, Promise.reject(tokens429())), now: c3.now, sleep: c3.sleep, log: () => undefined });
    expect(f.ok).toBe(false);
    expect(k).toBe(4); // 3 waits, 4 asks, never a fifth
    expect(c3.sleeps).toEqual([60_000, 60_000, 60_000]);
  });

  it("C3: a 429 of another kind, or one that names no limit, is not waited for", async () => {
    for (const reply of [Object.assign(new Error("x"), { status: 429 }), Object.assign(new Error("x"), { status: 429, type: "requests" }), Object.assign(new Error("x"), { status: 503, type: "tokens" })]) {
      const c = clock();
      let k = 0;
      const out = await pacedCall({ pacer: new Pacer(c), model: "m/x", worst: 1000, call: async () => (++k, Promise.reject(reply)), now: c.now, sleep: c.sleep, log: () => undefined });
      expect(out.ok).toBe(false);
      expect(k).toBe(1);
      expect(c.sleeps).toEqual([]);
    }
  });

  it("C4: gpt-oss and Qwen keep separate windows: a call of one model does not delay the other", async () => {
    const c = clock();
    const qwen = new Pacer(c);
    const gpt = new Pacer(c);
    await go(c, qwen, async () => ok, { model: V2_MODELS[0].id, count: "requested", maxOut: 5000 });
    const before = c.sleeps.length;
    await go(c, gpt, async () => ok, { model: V2_MODELS[1].id, count: "requested", maxOut: 5000 });
    expect(c.sleeps.length).toBe(before); // gpt-oss asked at once
    await go(c, qwen, async () => ok, { model: V2_MODELS[0].id, count: "requested", maxOut: 5000 });
    expect(c.sleeps.length).toBe(before + 1); // Qwen's own window made Qwen wait
  });

  it("C5: a repaired answer counts its input and its maxOutputTokens twice (it asked twice)", async () => {
    const c = clock();
    const p = new Pacer(c);
    await pacedCall({ pacer: p, model: "m/x", worst: 1000, call: async () => ({ ...ok, repaired: true }), now: c.now, sleep: c.sleep, log: () => undefined, count: "requested", maxOut: 2000 });
    // 1,000 + 2 x 2,000 = 5,000 in the window; a call of worst 2,300 would be 7,300 > 7,200
    await p.before(2300);
    expect(c.sleeps).toHaveLength(1);
    const d = clock();
    const q = new Pacer(d);
    await pacedCall({ pacer: q, model: "m/x", worst: 1000, call: async () => ok, now: d.now, sleep: d.sleep, log: () => undefined, count: "requested", maxOut: 2000 });
    q.observe(ok.limits);
    await q.before(2300); // 1,000 + 2,000 = 3,000 + 2,300 = 5,300 <= 7,200
    expect(d.sleeps).toEqual([]);
  });

  it("C6: fitOutput: a cut that fits, no cut when it already fits, no cut with nothing answered, and a stop when the cut would go under 150% of what was written", () => {
    const base = { what: "ad x", inputEstimate: 3000, configured: 5000, limit: 8000 };
    expect(fitOutput({ ...base, floor: 1359 })).toMatchObject({ max: 4200, cut: true });
    expect(fitOutput({ ...base, floor: 1359 }) as { note: string }).toHaveProperty("note", expect.stringContaining("lowered from 5000 to 4200"));
    expect(fitOutput({ ...base, configured: 4000, floor: 1359 })).toMatchObject({ max: 4000, cut: false, note: null });
    expect(fitOutput({ ...base, floor: null })).toMatchObject({ max: 5000, cut: false });
    expect((fitOutput({ ...base, floor: 2800 }) as { max: number }).max).toBe(4200); // 150% of 2,800 = 4,200: just fits
    const stop = fitOutput({ ...base, floor: 3000 });
    expect(stop).toHaveProperty("stop", expect.stringContaining("cannot fit"));
  });
});

describe("CR-46 part C in the run", () => {
  it("C7: the observed sequence in a whole Day 0B run: the service refuses a call whose minute is not over; with the fix not one call is refused (27 asks, no failure), and the saved file is a full scored run", async () => {
    const w = world({ sim: { limit: 8000, input: 1000 } });
    await day0Main(w.deps, DAY0B_CONFIG);
    expect(w.calls.filter((c) => c.refused)).toHaveLength(0);
    expect(w.calls).toHaveLength(27);
    expect(w.fs[RESULTS]).toContain("### The bars");
    expect(w.fs[RESULTS]).toContain("Failed calls: 0.");
  });

  it("C8: the cut in the run: the first ad reading goes as configured (nothing answered yet); after answers of 500 tokens an ad whose worst case is over the share is sent with a lower limit that stays at least 150% of 500; the log says so", async () => {
    // limit 8,000 seen -> share 7,200. The stand-in ads are short, so the estimated input is small and nothing is over; a smaller limit makes the worst case pass: 4,000 -> share 3,600.
    const w = world({ sim: { limit: 4000, input: 400 } });
    await day0Main(w.deps, { ...DAY0B_CONFIG, out: { cv: 1000, ad: 3500, match: 1000 } });
    const ads = w.calls.filter((c) => c.kind === "ad");
    expect(ads[0].max).toBe(3500); // nothing of its kind answered when the limit was still the default 6,000 (share 5,400): fits as configured
    const cut = ads.filter((c) => c.max < 3500);
    expect(cut.length).toBeGreaterThan(0);
    for (const c of cut) expect(c.max).toBeGreaterThanOrEqual(750);
    expect(w.out()).toContain("output limit lowered from 3500 to");
  });

  it("C9: a cut that cannot fit stops the run with a plain message: the ads wrote 3,000 and the share leaves less than 150% of that", async () => {
    const w = world({ sim: { limit: 4000, input: 400 }, wrote: 3000 });
    await day0Main(w.deps, { ...DAY0B_CONFIG, out: { cv: 1000, ad: 3500, match: 1000 } });
    expect(w.out()).toMatch(/Stopped: ad .* cannot fit/);
    expect(w.fs[RESULTS]).toContain("Incomplete");
  });

  it("C10: the prompts did not change: the Day 0B hash is still 005a88c15d, and the qwen run has the same prompts", () => {
    expect(instructionsHashB()).toBe("005a88c15d");
    expect(day0bConfigFor(V2_MODELS[0].id)!.hash()).toBe("005a88c15d");
  });
});
