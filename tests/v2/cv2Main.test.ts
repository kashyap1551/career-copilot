import { describe, expect, it } from "vitest";
import { cv2Main, CV2_DIR, CV2_RESULTS, type Cv2Deps } from "@/scripts/v2/cv2Main";
import { CV_INSTRUCTIONS_C, cvInstructionsHashC } from "@/lib/v2/promptsC";
import type { CvReadC } from "@/lib/v2/schemas";

// CR-45c part C.4: the logic of `npm run v2:cv2`, the second live check of the v2 CV reading (docs/v2/CV-2-PLAN.md), with a stand-in model: no AI call, no network, no file.
// The owner's CV is replaced by an invented one with the same shape: the skills part holds the joined phrases of the owner's CV ("JavaScript and TypeScript basics",
// "Git and GitHub", "SQL basics", "CRM (HubSpot)") and the noise items stand elsewhere. The two invented CVs of the repository are read as they are.
//
// HAND-WORKED: 3 CVs, 3 calls. The stand-in gives the joined phrases as the AI did in CV-1. After the split by code: JavaScript, TypeScript, SQL, Git, GitHub, CRM, HubSpot
// (7 items that came from a phrase the code changed) + competitor analysis, pricing research stand as they are: all 8 named skills are items' names -> the bar is met.
// 1,000 tokens a call (700 in, 300 out) = 3,000 of 15,000.

const OWNER = [
  "Sam Example", "Based in Hamburg, Germany", "Experience", "Pick and pack customer orders in a hub.", "Projects", "Order Tracker with a CSV export", "Skills",
  "Technical: JavaScript and TypeScript basics, Git and GitHub, SQL basics.", "Business: competitor analysis, pricing research, CRM (HubSpot).", "Languages: English (fluent), German (B1)", "Writing", "Blog on Medium and Hashnode",
].join("\n");
const sk = (name: string, line: string, level: string | null = null) => ({ name, group: "tool" as const, level, lines: [line] });
const lineOf = (prompt: string, start: string) => new RegExp(`^(L\\d+): ${start}`, "m").exec(prompt)![1];
function ownerRead(prompt: string): CvReadC {
  const t = lineOf(prompt, "Technical");
  const b = lineOf(prompt, "Business");
  return {
    location: { text: "Hamburg, Germany", lines: [lineOf(prompt, "Based")] },
    languages: [{ language: "English", level: "fluent", lines: [lineOf(prompt, "Languages")] }],
    education: [], experience: [], projects: [],
    skills: [sk("JavaScript and TypeScript basics", t), sk("Git and GitHub", t), sk("SQL basics", t), sk("competitor analysis", b), sk("pricing research", b), sk("CRM (HubSpot)", b), sk("Pick and pack", lineOf(prompt, "Pick")), sk("CSV export", lineOf(prompt, "Order")), sk("Medium", lineOf(prompt, "Blog")), sk("Hashnode", lineOf(prompt, "Blog"))],
  };
}
function otherRead(prompt: string): CvReadC {
  for (const word of ["SQL", "Git"]) {
    const m = new RegExp(`^(L\\d+): .*${word}`, "m").exec(prompt);
    if (m) return { location: null, languages: [], education: [], experience: [], projects: [], skills: [sk(word, m[1])] };
  }
  return { location: null, languages: [], education: [], experience: [], projects: [], skills: [] };
}

type Fail = { status: number; retryAfterMs?: number; dailyLimit?: boolean };
function world(over: { limits?: Record<string, string>; fail?: (n: number) => Fail | undefined } = {}) {
  const files: Record<string, string> = { "fixtures/private-cvs/owner-test.txt": OWNER, "fixtures/known-cases/sam-example-cv.txt": "Sam\nSkills\nTechnical: Python, Git.\nLanguages: English (fluent)\nBerlin, Germany" };
  const out: string[] = [];
  const calls: { system: string; prompt: string; schemaKeys: string[] }[] = [];
  const sleeps: number[] = [];
  const env: Record<string, string | undefined> = {};
  let loaded = 0;
  let clock = 5_000_000;
  const deps: Cv2Deps = {
    args: [],
    env,
    loadEnv: () => {
      loaded++;
      env.GROQ_API_KEY = "fake";
    },
    read: (p) => files[p] ?? null,
    write: (p, t) => void (files[p] = t),
    call: (async (a: { system: string; prompt: string; schema: { shape: { skills: { element: { shape: object } } } } }) => {
      calls.push({ system: a.system, prompt: a.prompt, schemaKeys: Object.keys(a.schema.shape.skills.element.shape) });
      const f = over.fail?.(calls.length);
      if (f) throw Object.assign(new Error("x"), f);
      clock += 2000;
      const isOwner = /^L\d+: Technical: JavaScript/m.test(a.prompt);
      return { data: isOwner ? ownerRead(a.prompt) : otherRead(a.prompt), usage: { inputTokens: 700, outputTokens: 300 }, limits: over.limits ?? {}, seconds: 2, repaired: false };
    }) as Cv2Deps["call"],
    sleep: async (ms: number) => void (sleeps.push(ms), (clock += ms)),
    now: () => clock,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  };
  return { deps, files, out: () => out.join(""), calls, sleeps, env, loaded: () => loaded };
}
const go = (w: ReturnType<typeof world>) => {
  w.env.V2_CV2_GO = "yes";
  w.env.EXPECT_INSTRUCTIONS_HASH = cvInstructionsHashC();
};

describe("CR-45c CV-2 run", () => {
  it("W1: --dry: no call, no settings read, the plan, the bar, the cap, the hash and the command are printed; no CV text", async () => {
    const w = world();
    w.deps.args = ["--dry"];
    expect(await cv2Main(w.deps)).toBe(0);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
    expect(w.out()).toContain("3 CVs");
    expect(w.out()).toContain("at most 15000 tokens");
    expect(w.out()).toContain(`V2_CV2_GO=yes EXPECT_INSTRUCTIONS_HASH=${cvInstructionsHashC()} npm run v2:cv2`);
    expect(w.out()).not.toContain("Sam Example");
  });

  it("W2: a real run needs its own go word and its own hash (the CV-1 word and hash do not open it)", async () => {
    const w = world();
    expect(await cv2Main(w.deps)).toBe(1);
    w.env.V2_CV1_GO = "yes";
    w.env.V2_CV2_GO = "yes";
    w.env.EXPECT_INSTRUCTIONS_HASH = "fddb66ae19";
    expect(await cv2Main(w.deps)).toBe(1);
    expect(w.calls).toEqual([]);
    expect(w.loaded()).toBe(0);
  });

  it("W3: the run: 3 calls with the new CV prompt and the schema with a level; the joined phrases are split; the bar is met; no CV words in the results", async () => {
    const w = world();
    go(w);
    expect(await cv2Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(3);
    expect(w.calls.every((c) => c.system === CV_INSTRUCTIONS_C)).toBe(true);
    expect(w.calls[0].schemaKeys).toEqual(["name", "group", "level", "lines"]);
    const md = w.files[CV2_RESULTS];
    expect(md).toContain("Every check met: **yes**");
    expect(md).toContain("Tokens used: 3000");
    expect(md).toContain("Skill items the code split or cleaned (owner): 7");
    expect(md).not.toContain("Hamburg");
    expect(md).not.toContain("HubSpot)");
    expect(Object.keys(w.files).filter((f) => f.startsWith(`${CV2_DIR}/`))).toHaveLength(3);
  });

  it("W4: the bar is not changed to fit: a named skill the reading lacks shows in the bar as missing, after the split too", async () => {
    const w = world({});
    go(w);
    const call = w.deps.call;
    w.deps.call = (async (a: { prompt: string }) => {
      const r = await (call as never as (x: unknown) => Promise<{ data: CvReadC }>)(a);
      return { ...r, data: { ...r.data, skills: r.data.skills.filter((s) => s.name !== "SQL basics") } };
    }) as never;
    await cv2Main(w.deps);
    expect(w.files[CV2_RESULTS]).toContain("Every check met: **no**");
    expect(w.files[CV2_RESULTS]).toContain("missing: SQL");
  });

  it("W5: the saved readings are rebuilt by the current code, not asked again; a saved failure IS asked again, the other readings are not", async () => {
    const w = world({ fail: (n) => (n === 2 ? { status: 503 } : undefined) });
    go(w);
    await cv2Main(w.deps);
    expect(w.calls).toHaveLength(3);
    // CR-47 part D.1: a run with a failed call is "Incomplete" and not scored (as Day 0B since CR-46): no checks, no "Every check met", the failed call and what the service answered, the readings that ran
    const md = w.files[CV2_RESULTS];
    expect(md).toContain("**Incomplete: 1 of 3 readings failed. Not scored.**");
    expect(md).toContain("| analyst | status 503 |");
    expect(md).toContain("Tokens used: 2000 of 15000.");
    expect(md).not.toContain("Every check met");
    expect(md).not.toContain("analyst: refused");
    expect(md).not.toContain("| Check | Met |");
    const before = Object.fromEntries(Object.entries(w.files).filter(([k]) => k.startsWith(`${CV2_DIR}/`)));
    const again = world();
    go(again);
    for (const [k, v] of Object.entries(w.files)) again.files[k] = v;
    await cv2Main(again.deps);
    expect(again.calls).toHaveLength(1); // only the analyst, whose saved answer is a failed call
    expect(again.files[CV2_RESULTS]).toContain("Every check met: **yes**");
    for (const [k, v] of Object.entries(before)) if (!k.endsWith("analyst.json")) expect(again.files[k], k).toBe(v);
  });

  it("W9: a run that stopped before every reading was asked (the cap) is Incomplete too, and says how many were never asked; the owner's reading that did run is listed", async () => {
    // HAND-WORKED: the first reading uses 14,000 of the 15,000; the other two cannot be asked (14,000 + about 3,700 > 15,000). 1 asked and answered, 2 never asked.
    const w = world();
    go(w);
    const call = w.deps.call;
    w.deps.call = (async (a: never) => ({ ...(await (call as never as (x: never) => Promise<object>)(a)), usage: { inputTokens: 12_000, outputTokens: 2_000 } })) as never;
    await cv2Main(w.deps);
    const md = w.files[CV2_RESULTS];
    expect(md).toContain("**Incomplete: the run stopped before 2 readings were asked. Not scored.**");
    expect(md).not.toContain("Every check met");
    expect(md).toContain("| owner | 14000 |");
  });

  it("W6: the cap: a call that could pass 15,000 tokens is not made", async () => {
    const w = world();
    go(w);
    const call = w.deps.call;
    w.deps.call = (async (a: never) => ({ ...(await (call as never as (x: never) => Promise<object>)(a)), usage: { inputTokens: 12_000, outputTokens: 2_000 } })) as never;
    await cv2Main(w.deps);
    expect(w.calls).toHaveLength(1);
    expect(w.out()).toContain("Stopped: the token cap would be passed");
  });

  it("W7: the pace (CR-46: a call counts as its input plus the most it may write, from its end plus 2 s, not as the tokens it used): the worst case of a reading is about 3,700 tokens; the first call counts 700 + 2,500 = 3,200; 3,200 + 3,700 = 6,900 > 5,400, so before the 2nd and again before the 3rd it waits until the previous call has left the minute (60,500 ms: its 2 s, the 1.5 s gap already slept)", async () => {
    // HAND-WORKED (CR-46 changes the CR-45c numbers of this test, which counted the 1,000 tokens each call used: then only the 3rd call waited). The stand-in clock moves 2,000 ms a call.
    // Call 1 ends at T+2,000 and counts from T+4,000. The min gap sleeps 1,500 (T+3,500). 3,200 + 3,700 > 5,400: it sleeps 4,000 + 60,000 - 3,500 = 60,500. Likewise before the 3rd: 60,500.
    const w = world();
    go(w);
    await cv2Main(w.deps);
    expect(w.calls).toHaveLength(3);
    expect(w.sleeps.filter((ms) => ms >= 60_000 && ms <= 62_000)).toEqual([60_500, 60_500]);
  });

  it("W8: a 429 that names a wait: waited, asked again, up to three waits; the daily limit stops the run cleanly (exit 2, the model named, no results)", async () => {
    const w = world({ fail: (n) => (n === 1 || n === 2 ? { status: 429, retryAfterMs: 7019 } : undefined) });
    go(w);
    expect(await cv2Main(w.deps)).toBe(0);
    expect(w.calls).toHaveLength(5);
    expect(w.out().match(/asked for a wait after a 429/g)).toHaveLength(2);

    const d = world({ fail: (n) => (n === 2 ? { status: 429, retryAfterMs: 20_000, dailyLimit: true } : undefined) });
    go(d);
    expect(await cv2Main(d.deps)).toBe(2);
    expect(d.out()).toContain("daily allowance");
    expect(d.out()).toMatch(/tomorrow/i);
    expect(d.files[CV2_RESULTS]).toBeUndefined();
    expect(Object.keys(d.files).filter((f) => f.startsWith(`${CV2_DIR}/`))).toHaveLength(1); // the owner's reading is saved
  });
});
