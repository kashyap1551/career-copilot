// CR-110: six more invented pairs for the rating of the interview prep, and the paid run that asks for them (`npm run interview:cr110`). Free: no AI, no network. Pairs are named by id (N1..N6) and rows by key id
// (K1..), never by their words. Expected values BY HAND, written before the pairs' runner was changed (docs/rounds/CR-110.md, bars Y1 to Y5).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HARD_PAIRS, type HardPair } from "@/fixtures/hard-cases/pairs";
import { INTERVIEW_FIT_ORDER, INTERVIEW_PAIRS, INTERVIEW_PREP_ORDER } from "@/fixtures/interview-pairs/pairs";
import type { Generate } from "@/lib/v2/callModel";
import { interviewBody } from "@/lib/v2/interview/handler";
import { gapBody } from "@/lib/v2/market/handler";
import { cvLogicalLines } from "@/lib/v2/cvLines";
import { CR105_RUN, CR105B_RUN, CR110_RUN, hardMain, pageLines, queue, requestCheckLine, type HardDeps } from "@/scripts/hard/hardMain";
import { AD_TEXT, CV_LINES, standIn } from "../v2live/standIns";

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => vi.unstubAllGlobals());

const pair = (id: string): HardPair => INTERVIEW_PAIRS.find((p) => p.id === id)!;
const cvText = (p: HardPair) => p.cvLines.join("\n");
const words = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean);
const shingles = (t: string, n = 8) => {
  const w = words(t);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
};

describe("CR-110 Y1: six pairs", () => {
  it("Y1a: N1 to N6, unique, with both orders naming each once; the fields differ", () => {
    expect(INTERVIEW_PAIRS.map((p) => p.id)).toEqual(["N1", "N2", "N3", "N4", "N5", "N6"]);
    expect([...INTERVIEW_FIT_ORDER].sort()).toEqual(INTERVIEW_PAIRS.map((p) => p.id));
    expect([...INTERVIEW_PREP_ORDER].sort()).toEqual(INTERVIEW_PAIRS.map((p) => p.id));
    expect(new Set(INTERVIEW_PAIRS.map((p) => p.cvLines[1])).size).toBe(6);
    expect(new Set(INTERVIEW_PAIRS.map((p) => p.adText.split("\n")[0])).size).toBe(6);
  });

  it("Y1b: sizes: at most 8,000 characters for a CV and for an ad; no empty CV line; the first three CV lines are a name, a title and a contact line", () => {
    for (const p of INTERVIEW_PAIRS) {
      expect(cvText(p).length, `${p.id} CV`).toBeLessThanOrEqual(8000);
      expect(p.adText.length, `${p.id} ad`).toBeLessThanOrEqual(8000);
      expect(p.cvLines.every((l) => l.trim() !== ""), `${p.id}`).toBe(true);
      expect(p.cvLines[2], `${p.id} line 3 is the contact line`).toContain("jane.sample@example.com | +49 30 0000000");
    }
  });

  it("Y1c: every expected answer is valid, its id unique, and its anchor stands in exactly one ad line, word for word; at least 5 keyed rows a pair", () => {
    const ok = ["met", "partly", "missing", "cant_tell"];
    for (const p of INTERVIEW_PAIRS) {
      expect(p.key.length, `${p.id} keyed rows`).toBeGreaterThanOrEqual(5);
      expect(new Set(p.key.map((k) => k.id)).size, `${p.id} unique`).toBe(p.key.length);
      for (const k of p.key) {
        expect(ok, `${p.id} ${k.id}`).toContain(k.expect);
        for (const a of k.accept ?? []) expect(a, `${p.id} ${k.id}`).not.toBe(k.expect);
        expect(p.adText.split("\n").filter((l) => l.includes(k.anchor)).length, `${p.id} ${k.id} anchor in one line`).toBe(1);
      }
    }
  });

  it("Y1d: the only email address and phone number are the reserved fakes, and no web address", () => {
    for (const p of INTERVIEW_PAIRS) {
      const all = `${cvText(p)}\n${p.adText}`;
      for (const m of all.match(/[\w.+-]+@[\w.-]+/g) ?? []) expect(m, p.id).toBe("jane.sample@example.com");
      for (const m of all.match(/\+\d[\d ]{6,}\d/g) ?? []) expect(m, p.id).toBe("+49 30 0000000");
      expect(/https?:\/\/|www\./i.test(all), `${p.id} web address`).toBe(false);
    }
  });
});

describe("CR-110 Y2: each pair is hard in the way it says; the request passes the app's doors", () => {
  it("Y2a: both doors' own body check passes for every pair, with the lines as the PAGE makes them (the CR-105b lesson)", () => {
    expect(requestCheckLine(INTERVIEW_PAIRS)).toContain("Request check: 6 of 6 pairs pass");
    for (const p of INTERVIEW_PAIRS) {
      const target = { id: "R1", status: "missing", quote: "a requirement", summary: "a summary" };
      expect(gapBody.safeParse({ lines: pageLines(p), targets: [target] }).success, `${p.id} advice door`).toBe(true);
      expect(interviewBody.safeParse({ title: null, lines: pageLines(p), targets: [{ ...target, group: "must" }] }).success, `${p.id} interview door`).toBe(true);
    }
  });

  it("Y2b: the page keeps every line as written: the contact line only has its email and phone number replaced by the page's own marks, and each other line comes out one for one (no heading is joined to a bullet)", () => {
    for (const p of INTERVIEW_PAIRS) {
      const expected = p.cvLines.map((l, i) => (i === 2 ? l.replace("jane.sample@example.com", "[email removed]").replace("+49 30 0000000", "[phone removed]") : l));
      expect(pageLines(p), p.id).toEqual(expected);
    }
  });

  it("Y2c: N1 is a career changer: nine years as a teacher and a course in learning design of under a year; no learning-design job on the CV", () => {
    const cv = cvText(pair("N1"));
    expect(cv).toMatch(/Class Teacher[^\n]*09\/2015 - 07\/2024/);
    expect(cv).toMatch(/Learning Design Course[^\n]*09\/2024 - 02\/2025/);
    expect(/Designer,|Learning Designer|Experience Designer/.test(cv)).toBe(false);
    expect(pair("N1").adText.split("\n")[0]).toMatch(/Designer/);
  });

  it("Y2d: N2 is German: the ad and the CV are in German (many German function words, no English ones)", () => {
    const de = /\b(und|die|der|das|sie|wir|mit|für|oder|ein|eine|bei|zu|im|von)\b/g;
    const en = /\b(the|and|for|with|of|your)\b/g;
    for (const text of [pair("N2").adText, cvText(pair("N2"))]) {
      expect((text.toLowerCase().match(de) ?? []).length).toBeGreaterThan(12);
      expect((text.toLowerCase().match(en) ?? []).length).toBe(0);
    }
  });

  it("Y2e: N3 has no job: every experience entry is a project, and the heading says Projects", () => {
    const lines = pair("N3").cvLines;
    expect(lines).toContain("Projects");
    expect(lines.some((l) => /^Experience$|^Work experience$/i.test(l))).toBe(false);
    expect(lines.some((l) => /(Ltd|GmbH|AG|Inc|Corp)\b/.test(l))).toBe(false);
    expect(lines.some((l) => /project/i.test(l))).toBe(true);
  });

  it("Y2f: N4 is long: at least 40 lines and 2,000 characters, and still inside the limits", () => {
    expect(pair("N4").cvLines.length).toBeGreaterThanOrEqual(40);
    expect(cvText(pair("N4")).length).toBeGreaterThanOrEqual(2000);
    expect(cvText(pair("N4")).length).toBeLessThanOrEqual(8000);
  });

  it("Y2g: N5 has a gap: two dated jobs more than 12 months apart (here 05/2019 to 10/2022), and no line explains it", () => {
    const cv = cvText(pair("N5"));
    const earlier = cv.match(/03\/2015 - (\d{2})\/(\d{4})/)!;
    const later = cv.match(/(\d{2})\/(\d{4}) - present/)!;
    const months = (Number(later[2]) - Number(earlier[2])) * 12 + (Number(later[1]) - Number(earlier[1]));
    expect(months).toBeGreaterThanOrEqual(12);
    expect(months).toBe(41);
    expect(/leave|break|gap|family|parental/i.test(cv)).toBe(false);
  });

  it("Y2h: N6 is another field: a health-care practice, not the field of any other new pair", () => {
    const joined = cvText(pair("N6")).toLowerCase();
    expect(/dental|patient|practice/.test(joined)).toBe(true);
    for (const id of ["N1", "N2", "N3", "N4", "N5"]) expect(/dental|patient/.test(cvText(pair(id)).toLowerCase()), id).toBe(false);
  });
});

describe("CR-110 Y2i: no pair reuses a line of another test pair", () => {
  const skip = new Set(["real-ads", "answer-keys", "private-cvs", "interview-pairs"]);
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const full = join(dir, f);
      if (statSync(full).isDirectory()) return skip.has(f) ? [] : walk(full);
      return /\.(ts|json|txt|md)$/.test(f) ? [full] : [];
    });
  const others = [...walk("fixtures"), ...walk("lib/demo"), ...walk("lib/v2/demo"), ...walk("lib/v2/market/demo"), ...walk("lib/v2/interview/demo"), "scripts/ats/fixtures.ts"];

  it("the other fixtures are really read (the check can fail), and the eight hard pairs are among them", () => {
    expect(others.length).toBeGreaterThan(8);
    expect(others.some((f) => f.includes("hard-cases"))).toBe(true);
  });

  it("no run of 8 words in a new pair appears in any other committed fixture, and none is shared between two new pairs (the shared header lines aside)", () => {
    const body = (p: HardPair) => `${p.cvLines.slice(3).join("\n")}\n${p.adText}`;
    const mine = INTERVIEW_PAIRS.map((p) => shingles(body(p)));
    for (const f of others) {
      const s = shingles(readFileSync(f, "utf8"));
      mine.forEach((ps, i) => expect([...ps].filter((x) => s.has(x)).length, `${INTERVIEW_PAIRS[i].id} shares with ${f}`).toBe(0));
    }
    for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) expect([...mine[i]].filter((x) => mine[j].has(x)).length, `${INTERVIEW_PAIRS[i].id} and ${INTERVIEW_PAIRS[j].id}`).toBe(0);
    expect(HARD_PAIRS.length).toBe(8);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// the run: its own setting of the CR-105 runner
const N1: HardPair = { id: "N1", hard: "stand-in", cvLines: ["Jane Sample", "A title", "jane.sample@example.com | +49 30 0000000 | Berlin", ...CV_LINES], adText: AD_TEXT, key: [{ id: "K1", anchor: "Excel and SQL", expect: "met" }] };
const GO = { CR110_GO: "yes", OPENROUTER_API_KEY: "invented-key" };

function world() {
  const files = new Map<string, string>();
  const calls: string[] = [];
  const stand = standIn();
  const inner: Generate = async (args) => {
    const step = args.step ?? "none";
    calls.push(step);
    if (step === "interviewPrep") return { output: { items: Array.from({ length: 8 }, (_, i) => ({ slot: `Q${i + 1}`, question: "Tell me about it.", outline: [] })) }, usage: { inputTokens: 2000, outputTokens: 1000 }, finishReason: "stop" };
    return stand.generate(args);
  };
  const out: string[] = [];
  const err: string[] = [];
  let made = 0;
  let loaded = 0;
  const deps = (args: string[], env: Record<string, string | undefined>, capUsd?: number): HardDeps => ({
    args,
    env,
    loadEnv: () => void (loaded += 1),
    read: (p) => files.get(p) ?? null,
    write: (p, t) => void files.set(p, t),
    generate: () => (made++, inner),
    out: (t) => void out.push(t),
    err: (t) => void err.push(t),
    pairs: [N1],
    run: CR110_RUN,
    capUsd,
  });
  const state = () => JSON.parse(files.get("local-data/cr110/state.json") ?? "{}") as { spentMicro: number; failed: Record<string, unknown> };
  return { files, calls, deps, out, err, state, made: () => made, loaded: () => loaded };
}

describe("CR-110 Y3 to Y5: the run", () => {
  it("Y3a: its setting: cap US$0.60, fit checks and interview prep, no advice, its own folder, go word and pages, apart from both earlier runs", () => {
    expect(CR110_RUN).toMatchObject({ label: "CR-110", capUsd: 0.6, skipFit: false, advice: false, dir: "local-data/cr110", fitDir: "local-data/cr110", go: "CR110_GO", resultPage: "private/cr110-result.md", ratingSheet: "private/cr110-rating-sheet.md", command: "npm run interview:cr110" });
    for (const other of [CR105_RUN, CR105B_RUN]) {
      expect(CR110_RUN.dir).not.toBe(other.dir);
      expect(CR110_RUN.go).not.toBe(other.go);
      expect(CR110_RUN.resultPage).not.toBe(other.resultPage);
      expect(CR110_RUN.ratingSheet).not.toBe(other.ratingSheet);
    }
  });

  it("Y3b: the queue is the six fit checks, then the six interview preps, in the run's own order, and no advice", () => {
    const units = queue(INTERVIEW_PAIRS, false, CR110_RUN);
    expect(units.map((u) => `${u.kind}-${u.pair}`)).toEqual([...INTERVIEW_FIT_ORDER.map((id) => `fit-${id}`), ...INTERVIEW_PREP_ORDER.map((id) => `interview-${id}`)]);
    expect(queue(INTERVIEW_PAIRS, false).length).toBe(0); // the CR-105 order knows no N pair: nothing runs by mistake
  });

  it("Y3c: --dry says what runs, the cap, the most it could cost, the request check; it calls nothing, reads no settings and writes nothing", async () => {
    const w = world();
    expect(await hardMain({ ...w.deps(["--dry"], {}), pairs: INTERVIEW_PAIRS })).toBe(0);
    const text = w.out.join("");
    expect(text).toContain("CR-110 hard cases: 6 pairs");
    expect(text).toContain("interview prep only, no advice");
    expect(text).toMatch(/If every answer used its whole limit: \$\d+\.\d{3}/);
    expect(text).toContain("$0.60 cap");
    expect(text).toContain("Request check: 6 of 6 pairs pass");
    expect(text).toContain("CR110_GO=yes npm run interview:cr110");
    expect([w.calls.length, w.made(), w.loaded(), w.files.size]).toEqual([0, 0, 0, 0]);
  });

  it("Y3d: the go word of the earlier runs does not start it, and nothing is sent without its own", async () => {
    const w = world();
    expect(await hardMain(w.deps([], { CR105_HARD_GO: "yes", CR105B_HARD_GO: "yes", OPENROUTER_API_KEY: "invented-key" }))).toBe(1);
    expect(w.err.join("")).toContain("CR110_GO=yes");
    expect([w.calls.length, w.made(), w.loaded()]).toEqual([0, 0, 0]);
  });

  it("Y4: one pair, everything: 5 requests (4 fit, 1 interview prep, NO advice), 40,600 microdollars; the blind sheet holds the interview only", async () => {
    const w = world();
    expect(await hardMain(w.deps([], GO))).toBe(0);
    expect(w.calls).toEqual(["cv", "cvfacts", "ad", "match", "interviewPrep"]);
    expect(w.state().spentMicro).toBe(40_600); // 26,600 for the fit check + 14,000 for the prep, as in CR-105
    const sheet = w.files.get("private/cr110-rating-sheet.md")!;
    expect(sheet).toContain("# Interview prep: rating sheet");
    expect(sheet).toContain("## N1");
    expect(sheet).toContain("A. Does a point claim more than its CV line says?");
    expect(sheet).not.toContain("advice");
    expect(sheet).not.toMatch(/anthropic|model|\$\d|microdollar|rejected|dropped/i);
    const page = w.files.get("private/cr110-result.md")!;
    expect(page).toContain("# CR-110 result");
    expect(page).toContain("Interview prep ran for 1 pairs");
    expect(page).not.toContain("Advice ran for");
  });

  it("Y5a: it writes only in its own folder and pages, and the earlier runs' files are never touched", async () => {
    const w = world();
    const first = "local-data/cr105/state.json";
    w.files.set(first, '{"spentMicro":393342}');
    w.files.set("private/cr105-result.md", "first");
    await hardMain(w.deps([], GO));
    expect(w.files.get(first)).toBe('{"spentMicro":393342}');
    expect(w.files.get("private/cr105-result.md")).toBe("first");
    const added = [...w.files.keys()].filter((k) => k !== first && k !== "private/cr105-result.md");
    expect(added.every((k) => k.startsWith("local-data/cr110/") || k.startsWith("private/cr110-"))).toBe(true);
  });

  it("Y5b: the cap holds: with US$0.01 nothing is sent; the same command again uses the saved answers and spends nothing more", async () => {
    const small = world();
    expect(await hardMain(small.deps([], GO, 0.01))).toBe(2);
    expect(small.calls).toEqual([]);
    const w = world();
    await hardMain(w.deps([], GO));
    const calls = w.calls.length;
    expect(await hardMain(w.deps([], GO))).toBe(0);
    expect([w.calls.length, w.state().spentMicro]).toEqual([calls, 40_600]);
  });

  it("Y5c: a pair of the CR-105 kind still works with the CR-105 setting: advice and interview prep both asked (nothing about the old runs changed)", () => {
    const units = queue(HARD_PAIRS, false, CR105_RUN);
    expect(units.filter((u) => u.kind === "advice").length).toBe(8);
    expect(units.filter((u) => u.kind === "interview").length).toBe(8);
    expect(cvLogicalLines("x").lines.length).toBe(1);
  });
});
