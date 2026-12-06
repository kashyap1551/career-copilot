import { describe, expect, it } from "vitest";
import { cv1Main, CV1_DIR, CV1_RESULTS, type Cv1Deps } from "@/scripts/v2/cv1Main";
import { instructionsHash } from "@/lib/v2/prompts";
import type { CvRead } from "@/lib/v2/schemas";

// CR-45 part 4.8: the logic of `npm run v2:cv1`, with a stand-in model: no AI call, no network, no file. The owner's CV is replaced by an invented one with the same
// shape (the eight named skills in its skills part, the four noise items elsewhere); the two invented CVs of the repository are read as they are.
//
// HAND-WORKED: 3 CVs, 3 calls, 1 run. The stand-in cites lines it finds in the prompt: for the owner CV the answer of tests/v2/cv1.test.ts; for the others one skill that
// stands in a line of their own skills part. Cap: 15,000 tokens in all: the stand-in uses 1,000 a call (700 in, 300 out), so 3,000 in all.

const OWNER = [
  "Sam Example", "Based in Hamburg, Germany", "Experience", "Pick and pack customer orders in a hub.", "Projects", "Order Tracker with a CSV export", "Skills",
  "Technical: JavaScript, TypeScript, SQL, Git, GitHub.", "Business: competitor analysis, pricing research, HubSpot.", "Languages: English (fluent), German (B1)", "Writing", "Blog on Medium and Hashnode",
].join("\n");
const sk = (name: string, line: string) => ({ name, group: "tool" as const, lines: [line] });
const OWNER_READ: CvRead = {
  location: { text: "Hamburg, Germany", lines: ["L2"] },
  languages: [{ language: "English", level: "fluent", lines: ["L10"] }],
  education: [], experience: [], projects: [],
  skills: [sk("JavaScript", "L8"), sk("TypeScript", "L8"), sk("SQL", "L8"), sk("Git", "L8"), sk("GitHub", "L8"), sk("HubSpot", "L9"), sk("competitor analysis", "L9"), sk("pricing research", "L9"), sk("Pick and pack", "L4"), sk("CSV export", "L6"), sk("Medium", "L12"), sk("Hashnode", "L12")],
};

// for the two invented CVs: one skill, named in a line of the prompt, cited by that line's number
function otherRead(prompt: string): CvRead {
  for (const word of ["SQL", "Git"]) {
    const m = new RegExp(`^(L\\d+): .*${word}`, "m").exec(prompt);
    if (m) return { location: null, languages: [], education: [], experience: [], projects: [], skills: [sk(word, m[1])] };
  }
  return { location: null, languages: [], education: [], experience: [], projects: [], skills: [] };
}

function world(over: { limits?: Record<string, string>; read?: (n: number, prompt: string) => CvRead | "fail" | undefined } = {}) {
  const files: Record<string, string> = { "fixtures/private-cvs/owner-test.txt": OWNER, "fixtures/known-cases/sam-example-cv.txt": "Sam\nSkills\nTechnical: Python, Git.\nLanguages: English (fluent)\nBerlin, Germany" };
  const out: string[] = [];
  const calls: string[] = [];
  const sleeps: number[] = [];
  const env: Record<string, string | undefined> = {};
  let loaded = 0;
  const deps: Cv1Deps = {
    args: [],
    env,
    loadEnv: () => {
      loaded++;
      env.GROQ_API_KEY = "fake";
    },
    read: (p) => files[p] ?? null,
    write: (p, t) => void (files[p] = t),
    call: (async (a: { prompt: string }) => {
      calls.push(a.prompt);
      const r = over.read?.(calls.length, a.prompt);
      if (r === "fail") throw Object.assign(new Error("x"), { status: 503 });
      const read: CvRead = r ?? (calls.length === 1 ? OWNER_READ : otherRead(a.prompt));
      return { data: read, usage: { inputTokens: 700, outputTokens: 300 }, limits: over.limits ?? {}, seconds: 2, repaired: false };
    }) as Cv1Deps["call"],
    sleep: async (ms: number) => void sleeps.push(ms),
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
    now: () => new Date("2026-12-06T00:00:00Z"),
  };
  return { deps, files, out: () => out.join(""), calls, sleeps, env, loaded: () => loaded };
}
const go = (w: ReturnType<typeof world>) => {
  w.env.V2_CV1_GO = "yes";
  w.env.EXPECT_INSTRUCTIONS_HASH = instructionsHash();
};

describe("CR-45 CV-1 run", () => {
  it("K1: --dry: no call, no settings read, the plan, the bar, the cap and the command are printed; no CV text", async () => {
    const w = world();
    w.deps.args = ["--dry"];
    expect(await cv1Main(w.deps)).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
    expect(w.out()).toContain("3 CVs");
    expect(w.out()).toContain("at most 15000 tokens");
    expect(w.out()).toContain(`V2_CV1_GO=yes EXPECT_INSTRUCTIONS_HASH=${instructionsHash()} npm run v2:cv1`);
    expect(w.out()).not.toContain("Sam Example");
  });

  it("K2: a real run needs the go word and the hash", async () => {
    const w = world();
    expect(await cv1Main(w.deps)).toBe(1);
    w.env.V2_CV1_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = "0000000000";
    expect(await cv1Main(w.deps)).toBe(1);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
  });

  it("K3: the run: 3 calls, the owner's first; results written; the bar is met; no CV words in the results", async () => {
    const w = world();
    go(w);
    expect(await cv1Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(3);
    expect(w.calls[0]).toContain("L2: Based in Hamburg, Germany");
    const md = w.files[CV1_RESULTS];
    expect(md).toContain("Every check met: **yes**");
    expect(md).toContain("Tokens used: 3000");
    expect(md).not.toContain("Hamburg");
    expect(Object.keys(w.files).filter((f) => f.startsWith(`${CV1_DIR}/`))).toHaveLength(3);
  });

  it("K4: a fault in the reading shows in the bar: the noise item as a skill, a missing named skill, an invented CV refused", async () => {
    const noisy: CvRead = { ...OWNER_READ, skills: [...OWNER_READ.skills.filter((s) => s.name !== "SQL")] };
    // the noise items sit outside the skills part, so the section rule keeps them out; a missing SQL is a real fault
    const w = world({ read: (n) => (n === 1 ? noisy : n === 2 ? "fail" : undefined) });
    go(w);
    expect(await cv1Main(w.deps)).toBe(0);
    const md = w.files[CV1_RESULTS];
    expect(md).toContain("Every check met: **no**");
    expect(md).toContain("missing: SQL");
    expect(md).toContain("analyst: refused");
  });

  it("K5: one run: a failed call is not asked again, and a saved answer is reused if the command is typed again", async () => {
    const w = world({ read: (n) => (n === 2 ? "fail" : undefined) });
    go(w);
    await cv1Main(w.deps);
    expect(w.calls).toHaveLength(3); // each CV once
    const again = world();
    go(again);
    for (const [k, v] of Object.entries(w.files)) if (k.startsWith(`${CV1_DIR}/`)) again.files[k] = v;
    await cv1Main(again.deps);
    expect(again.calls).toEqual([]); // the saved ones, including the saved failure, are not asked again
  });

  it("K6: the cap: a call that could pass 15,000 tokens is not made", async () => {
    const w = world({ read: () => OWNER_READ });
    go(w);
    // each call uses 14,000 tokens: after the first only 1,000 are left, and the next call's worst case is more
    const call = w.deps.call;
    w.deps.call = (async (a: never) => {
      const r = await (call as never as (x: never) => Promise<{ usage: { inputTokens: number; outputTokens: number } }>)(a);
      return { ...r, usage: { inputTokens: 12_000, outputTokens: 2_000 } };
    }) as never;
    await cv1Main(w.deps);
    expect(w.calls).toHaveLength(1);
    expect(w.out()).toContain("Stopped: the token cap would be passed");
  });

  it("K7: the pace (a fault found in the first live run: the two invented CVs were refused with 429 right after the owner's CV): when Groq says little of the minute is left, the next call waits for the missing part", async () => {
    // hand-worked: 100 tokens left of a 6,000 a minute allowance (100 a second): a next call that may need about W tokens waits ceil((W - 100) / 100) seconds plus 0.5 s.
    // The next call's worst case is at least the 2,500 it may write, so the wait is at least (2,500 - 100) / 100 = 24 seconds: well over 10 seconds.
    const w = world({ limits: { "x-ratelimit-remaining-tokens": "100", "x-ratelimit-limit-tokens": "6000" } });
    go(w);
    await cv1Main(w.deps);
    expect(w.calls).toHaveLength(3);
    expect(w.sleeps.filter((ms) => ms >= 24_000)).toHaveLength(2); // before the second and the third call; none before the first
    const plenty = world({ limits: { "x-ratelimit-remaining-tokens": "8000", "x-ratelimit-limit-tokens": "8000" } });
    go(plenty);
    await cv1Main(plenty.deps);
    expect(Math.max(...plenty.sleeps)).toBeLessThan(5_000);
  });
});
