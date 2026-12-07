import { describe, expect, it } from "vitest";
import type { z } from "zod";
import type { Answered } from "@/lib/v2/callModel";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F, instructionsHashF, MATCH_INSTRUCTIONS_F } from "@/lib/v2/promptsF";
import { SET2_CAP_USD, SET2_DIR, SET2_GO_ENV, SET2_HASH, SET2_KEYS_DIR, SET2_MANIFEST, SET2_RESULTS } from "@/lib/v2/set2";
import { prepareSet2 } from "@/scripts/v2/set2Prepare";
import { estimateCost, model, set2Main, STOPPED_CREDITS, type Set2Deps } from "@/scripts/v2/set2Main";

// CR-52 part E: `npm run v2:set2`, the next test set, built like Day 0C's: a plan with no call, a go word and a hash for the real run, one model, a $3 cap, a 402 stop, no automatic retry. No AI call, no
// network, no real file: the whole world is in memory and the model is a stand-in. Every text is invented: every ad is "Alpha beta gamma delta epsilon.".
//
// HAND-WORKED:
//  The set: 12 ads (6 DE, 2 US, 2 GB, 2 IN), 3 CVs (owner, a "states", a "silent"), 12 pairs; kinds rotate over three; the first 5 ads have a must logistics row in their key.
//  Calls: 3 CV readings + 12 ad readings + 12 matchings = 27. The stand-in answers each with 1,000 tokens in and 500 out; B's prices are 2 and 10 dollars per million, so one call is
//  1,000 x 2 + 500 x 10 = 7,000 micro-dollars and 27 calls are 189,000 micro-dollars = $0.19.
//  Every ad reading gives four requirements: beta (tool), gamma (logistics, with the place Exampletown, DE), delta (tool), epsilon (task). The CV reading says the person is based in Exampletown, DE (line
//  L1). The matching answer has results for R1, R3 and R4 only (the model is not shown R2): all met on line L2. Every pair key says r1 met L2, r2 met (L1 or L2), r3 met L2, r4 met L2.
//  With the logistics rule R2 is met too (same city), so the status agrees on 12 x 4 = 48 of 48 rows. Without it R2 would be can't tell and 12 rows would disagree: 36 of 48.

const COUNTRIES = ["DE", "DE", "DE", "DE", "DE", "DE", "US", "US", "GB", "GB", "IN", "IN"];
const KINDS = ["junior-product", "senior", "operations"];
const adIds = Array.from({ length: 12 }, (_, i) => `s2-${String(i + 1).padStart(2, "0")}`);
const pairIds = Array.from({ length: 12 }, (_, i) => `S${String(i + 1).padStart(2, "0")}`);
const CVS = [
  { id: "owner", file: "fixtures/private-cvs/owner-test.txt", role: "owner" },
  { id: "cv-a", file: "fixtures/private-cvs/set2-a.txt", role: "states" },
  { id: "cv-b", file: "fixtures/private-cvs/set2-b.txt", role: "silent" },
];

function baseFiles(): Record<string, string> {
  const f: Record<string, string> = {};
  f[SET2_MANIFEST] = JSON.stringify({ ads: adIds.map((id, i) => ({ id, country: COUNTRIES[i] })), cvs: CVS, pairs: pairIds.map((id, i) => ({ id, cv: CVS[i % 3].id, ad: adIds[i] })) });
  adIds.forEach((id, i) => {
    f[`fixtures/real-ads/${id}.txt`] = "Alpha beta gamma delta epsilon.";
    f[`${SET2_KEYS_DIR}/ads/${id}.key.txt`] = `ad: ${id}\nlang: en\nkind: ${KINDS[i % 3]}\nread: x\nm|tool|beta\nm|${i < 5 ? "logistics" : "tool"}|gamma\nm|tool|delta\nt|experience|epsilon\n`;
    f[`${SET2_KEYS_DIR}/pairs/${pairIds[i]}.key.txt`] = `pair: ${pairIds[i]}\ncv: ${CVS[i % 3].id}\nad: ${id}\nr1 met L2\nr2 met ${i < 5 ? "L1" : "L2"}\nr3 met L2\nr4 met L2\n`;
  });
  for (const c of CVS) f[c.file] = "Sam Exampletown\nSkills: beta gamma delta epsilon";
  return f;
}

type Reply = (n: number, kind: "cv" | "ad" | "match") => Partial<Answered<unknown>> | { fail: { status: number; retryAfterMs?: number } } | undefined;
function world(reply?: Reply, files: Record<string, string> = baseFiles()) {
  const out: string[] = [];
  const calls: { kind: string; model: string; system: string; prompt: string }[] = [];
  const written: string[] = [];
  let clock = 1_000_000;
  const env: Record<string, string | undefined> = {};
  let loaded = 0;
  const deps: Set2Deps = {
    args: [],
    env,
    loadEnv: () => {
      loaded++;
      env.OPENROUTER_API_KEY = "invented";
    },
    read: (p) => files[p] ?? null,
    write: (p, t) => {
      files[p] = t;
      written.push(p);
    },
    call: (async (a: { model: { id: string }; system: string; prompt: string; schema: z.ZodType }) => {
      const kind = a.system.startsWith("You read a CV") ? "cv" : a.system.startsWith("You read a job ad") ? "ad" : "match";
      calls.push({ kind, model: a.model.id, system: a.system, prompt: a.prompt });
      const r = reply?.(calls.length, kind);
      if (r && "fail" in r) throw Object.assign(new Error("x"), r.fail);
      clock += 3_000;
      const none = { kinds: [], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null };
      const data =
        kind === "cv"
          ? { location: null, languages: [], education: [], experience: [], projects: [], skills: [], place: { city: "Exampletown", region: null, country: "DE", lines: ["L1"] }, availability: [], permits: [] }
          : kind === "ad"
            ? {
                title: null,
                company: null,
                requirements: [
                  { group: "must", type: "tool", quote: "beta", summary: "s", logistics: null },
                  { group: "must", type: "logistics", quote: "gamma", summary: "s", logistics: { ...none, kinds: ["place"], mode: "on_site", places: [{ city: "Exampletown", region: null, country: "DE", nearby: false }] } },
                  { group: "must", type: "tool", quote: "delta", summary: "s", logistics: null },
                  { group: "task", type: "experience", quote: "epsilon", summary: "s", logistics: null },
                ],
              }
            : { results: ["R1", "R3", "R4"].map((requirement) => ({ requirement, status: "met", lines: ["L2"], quote: "beta", reason: "r" })) };
      return { data, usage: { inputTokens: 1000, outputTokens: 500 }, limits: {}, seconds: 3, repaired: false, ...(r as object) };
    }) as Set2Deps["call"],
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
  w.env[SET2_GO_ENV] = "yes";
  w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHashF();
};

describe("U1 the plan, with no call", () => {
  it("U1a the hash of the plan is the prompts' hash, and the model is Claude Sonnet 5.5 through OpenRouter with the privacy option", () => {
    expect(SET2_HASH).toBe("003c32d556");
    expect(instructionsHashF()).toBe(SET2_HASH);
    expect(model().model.id).toBe("anthropic/claude-sonnet-5.5");
    expect(model().model.provider).toBe("openrouter"); // every OpenRouter request carries the option (tests/v2/openrouter.test.ts)
    expect(SET2_CAP_USD).toBe(3);
  });
  it("U1b --dry: no call, no settings file read, no file written; the set, the countries, the estimate in dollars, the hash and the command", async () => {
    const w = world();
    w.deps.args = ["--dry"];
    expect(await set2Main(w.deps)).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
    expect(w.written).toEqual([]);
    const out = w.out();
    expect(out).toContain("12 ads, 3 CVs, 12 pairs");
    expect(out).toContain("Ads by country: DE 6, GB 2, IN 2, US 2");
    expect(out).toContain("owner (owner), cv-a (states), cv-b (silent)");
    expect(out).toContain(`${SET2_GO_ENV}=yes EXPECT_INSTRUCTIONS_HASH=${SET2_HASH} npm run v2:set2`);
    expect(out).toContain(`Instructions hash (the three prompt texts): ${SET2_HASH}`);
    expect(out).toContain("27 (3 CV readings, 12 ad readings, 12 matchings)");
    expect(out).toMatch(/Cost estimate in dollars, before any call: \*\*likely \$\d+\.\d\d, at most \$\d+\.\d\d\*\*/);
    expect(out).toContain("Hard cap for the whole run: $3");
    expect(out).toContain("prices may change");
    expect(out).not.toContain("Alpha beta"); // no word of an ad
  });
  it("U1c the estimate by hand: at most, every call writes its whole limit (3 x 2,500 + 12 x 5,000 + 12 x 3,500 = 109,500 tokens at $10 per million is at least $1.095); likely is less", () => {
    const { prepared } = prepareSet2((p) => baseFiles()[p] ?? null);
    const est = estimateCost(prepared!);
    expect(est.calls).toBe(27);
    expect(est.atMostMicro).toBeGreaterThanOrEqual(1_095_000);
    expect(est.likelyMicro).toBeLessThan(est.atMostMicro);
    expect(est.atMostMicro).toBeLessThan(3_000_000); // a set of this size fits under the cap
  });
});

describe("U2 the set and its keys are checked before any call", () => {
  it("U2a a missing set file, a missing key, an unfilled pair key and a set short of the plan each stop the run, with the reasons listed", async () => {
    const noSet = world(undefined, (() => { const f = baseFiles(); delete f[SET2_MANIFEST]; return f; })());
    noSet.deps.args = ["--dry"];
    expect(await set2Main(noSet.deps)).toBe(1);
    expect(noSet.out()).toContain(`the set file ${SET2_MANIFEST} is missing`);
    expect(noSet.out()).toContain(`Instructions hash (the three prompt texts): ${SET2_HASH}`); // the hash is printed even before the set exists

    const noKey = world(undefined, (() => { const f = baseFiles(); delete f[`${SET2_KEYS_DIR}/pairs/S03.key.txt`]; return f; })());
    noKey.deps.args = ["--dry"];
    expect(await set2Main(noKey.deps)).toBe(1);
    expect(noKey.out()).toContain("S03: the pair key is missing");

    const todo = world(undefined, (() => { const f = baseFiles(); f[`${SET2_KEYS_DIR}/pairs/S04.key.txt`] = f[`${SET2_KEYS_DIR}/pairs/S04.key.txt`].replace("r1 met L2", "r1 TODO"); return f; })());
    todo.deps.args = ["--dry"];
    expect(await set2Main(todo.deps)).toBe(1);
    expect(todo.out()).toContain('unknown status "TODO"');

    const short = world(undefined, (() => { const f = baseFiles(); f[`${SET2_KEYS_DIR}/ads/s2-05.key.txt`] = f[`${SET2_KEYS_DIR}/ads/s2-05.key.txt`].replace("m|tool|beta", "m|tool|zzz"); return f; })());
    short.deps.args = ["--dry"];
    expect(await set2Main(short.deps)).toBe(1);
    expect(short.out()).toContain("s2-05 r1: the key's quote is not in the ad");
    for (const w of [noSet, noKey, todo, short]) expect(w.calls).toEqual([]);
  });
  it("U2b the plan's rules apply: an ad count, a country, the roles of the CVs", async () => {
    const f = baseFiles();
    const m = JSON.parse(f[SET2_MANIFEST]);
    m.ads = m.ads.map((a: { id: string; country: string }) => (a.country === "IN" ? { ...a, country: "DE" } : a));
    f[SET2_MANIFEST] = JSON.stringify(m);
    const w = world(undefined, f);
    w.deps.args = ["--dry"];
    expect(await set2Main(w.deps)).toBe(1);
    expect(w.out()).toMatch(/only 4 ads are from outside Germany/);
    expect(w.out()).toMatch(/only 0 ads from IN/);
  });
});

describe("U3 the real run", () => {
  it("U3a it needs the go word, and the hash must match; with either wrong nothing is sent and no settings file is read", async () => {
    const a = world();
    expect(await set2Main(a.deps)).toBe(1);
    expect(a.out()).toContain(`needs ${SET2_GO_ENV}=yes`);
    const b = world();
    b.env[SET2_GO_ENV] = "yes";
    b.env.EXPECT_INSTRUCTIONS_HASH = "0000000000";
    expect(await set2Main(b.deps)).toBe(1);
    for (const w of [a, b]) {
      expect(w.calls).toEqual([]);
      expect(w.loaded()).toBe(0);
    }
  });
  it("U3b without the OpenRouter key nothing is sent", async () => {
    const w = world();
    go(w);
    w.deps.loadEnv = () => undefined;
    expect(await set2Main(w.deps)).toBe(1);
    expect(w.calls).toEqual([]);
    expect(w.out()).toContain("OPENROUTER_API_KEY is not set");
  });
  it("U3c one model, 27 calls, exactly the three texts of the plan, and the model is never shown a logistics requirement", async () => {
    const w = world();
    go(w);
    expect(await set2Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(27);
    expect(w.calls.filter((c) => c.kind === "cv")).toHaveLength(3);
    expect(w.calls.filter((c) => c.kind === "ad")).toHaveLength(12);
    expect(w.calls.filter((c) => c.kind === "match")).toHaveLength(12);
    expect(new Set(w.calls.map((c) => c.model))).toEqual(new Set(["anthropic/claude-sonnet-5.5"]));
    expect(new Set(w.calls.map((c) => c.system))).toEqual(new Set([CV_INSTRUCTIONS_F, AD_INSTRUCTIONS_F, MATCH_INSTRUCTIONS_F]));
    for (const c of w.calls.filter((x) => x.kind === "match")) {
      expect(c.prompt).toContain("R1: [must, tool] beta");
      expect(c.prompt).toContain("R3: [must, tool] delta");
      expect(c.prompt).not.toMatch(/R2:/);
      expect(c.prompt).not.toContain("[must, logistics]");
    }
    expect(w.loaded()).toBe(1);
  });
  it("U3d the logistics rule fills the logistics rows: the status agrees on 48 of 48 rows, and the results name no word of an ad", async () => {
    const w = world();
    go(w);
    await set2Main(w.deps);
    const results = w.files[SET2_RESULTS];
    expect(results).toContain("# SET-2 results (CR-52)");
    expect(results).toContain("Matching: status agrees with the key | 100.0% (48 of 48)");
    expect(results).toContain("Money spent: $0.19 of the $3 cap");
    expect(results).not.toContain("Alpha beta");
    expect(results).not.toContain("Exampletown");
    expect(Object.keys(w.files).filter((f) => f.startsWith(`${SET2_DIR}/B/`))).toHaveLength(27);
  });
  it("U3e a refused call (429, with a wait named) is NOT asked again by the script: it is saved as failed, the run is Incomplete, and the same command asks only that call", async () => {
    const w = world((n) => (n === 5 ? { fail: { status: 429, retryAfterMs: 5000 } } : undefined));
    go(w);
    expect(await set2Main(w.deps)).toBe(2);
    expect(w.calls).toHaveLength(26); // the 5th call (the second ad reading) is not repeated, and the matching that waits for it (S02) is not asked: 27 - 1
    expect(w.out()).not.toMatch(/asked for a wait/);
    expect(w.files[SET2_RESULTS]).toContain("**Incomplete: 1 of 26 calls failed. Not scored.**");
    const failedFile = Object.keys(w.files).find((f) => f.startsWith(`${SET2_DIR}/B/`) && w.files[f].includes('"failed"'))!;
    expect(failedFile).toBeDefined();
    const again = world(undefined, w.files);
    go(again);
    expect(await set2Main(again.deps)).toBe(0);
    expect(again.calls).toHaveLength(2); // the ad reading that failed and the matching that waited for it; every other answer is kept
    expect(again.files[SET2_RESULTS]).not.toContain("**Incomplete");
    expect(Object.keys(again.files).filter((f) => f.includes("/failed/"))).toHaveLength(1); // the failed record is kept
  });
  it("U3f a 402 stops the run cleanly: 'Stopped: OpenRouter credits', every answer so far kept, the refused call not saved", async () => {
    const w = world((n) => (n === 4 ? { fail: { status: 402 } } : undefined));
    go(w);
    expect(await set2Main(w.deps)).toBe(2);
    expect(w.out()).toContain(STOPPED_CREDITS);
    expect(w.calls).toHaveLength(4);
    expect(Object.keys(w.files).filter((f) => f.startsWith(`${SET2_DIR}/B/`))).toHaveLength(3);
    expect(w.files[SET2_RESULTS].startsWith(`${STOPPED_CREDITS}.`)).toBe(true);
  });
  it("U3g the cap: a call whose worst case could pass it is not sent", async () => {
    const w = world();
    w.deps.capUsd = 0.01; // the first call's worst case alone is far above one cent
    go(w);
    expect(await set2Main(w.deps)).toBe(2);
    expect(w.calls).toEqual([]);
    expect(w.out()).toContain("cap would be passed");
  });
  it("U3h --score reads the saved answers again and writes the results, with no call", async () => {
    const w = world();
    go(w);
    await set2Main(w.deps);
    const before = w.files[SET2_RESULTS];
    const again = world(undefined, w.files);
    again.deps.args = ["--score"];
    again.deps.call = (async () => {
      throw new Error("no call allowed");
    }) as Set2Deps["call"];
    expect(await set2Main(again.deps)).toBe(0);
    expect(again.calls).toEqual([]);
    expect(again.loaded()).toBe(0);
    expect(again.files[SET2_RESULTS]).toBe(before.replace(" Money spent: $0.19 of the $3 cap.", "")); // the same results, without the money of a run that was not made now
  });
});
