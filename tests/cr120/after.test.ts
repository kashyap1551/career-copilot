import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DemoSplit from "@/app/v2/DemoSplit";
import { DEMO_CV_LINES } from "@/lib/demo/data";
import type { Generate } from "@/lib/v2/callModel";
import { afterFor, checkPrepared, DEMO_AFTER_TITLES, type PreparedAfter } from "@/lib/v2/demo/after";
import preparedFile from "@/lib/v2/demo/preparedAfter.json";
import { DEMO_V2_ADS } from "@/lib/v2/demo/data";
import { buildDemoChecks } from "@/lib/v2/demo/results";
import { buildPrepared, DEMO_AFTER_PAIRS, DEMO_AFTER_RUN, demoAfterMain } from "@/scripts/demo/afterRun";
import type { HardDeps } from "@/scripts/hard/hardMain";
import { standIn } from "../v2live/standIns";

// CR-120 part 2, prepared advice and interview prep for 2 of the 10 demo ads (docs/rounds/CR-120.md, bars P1 to P4). Stand-ins for the AI; no network, no settings file.
// HAND-WORKED: the stand-in's advice is 1,000 in + 500 out = 7,000 microdollars and its interview prep 2,000 in + 1,000 out = 14,000 (as in tests/hard/prep.test.ts), so one ad is 21,000 and two are 42,000.
// The two ads are the pair the reviewer named: BI Engineer (pair D4) and Management Reporting Lead (pair D8).

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => vi.unstubAllGlobals());

function world() {
  const files = new Map<string, string>();
  const calls: string[] = [];
  const stand = standIn();
  const inner: Generate = async (args) => {
    const step = args.step ?? "none";
    calls.push(step);
    if (step === "gapPlan") return { output: { items: [] }, usage: { inputTokens: 1000, outputTokens: 500 }, finishReason: "stop" };
    if (step === "interviewPrep") return { output: { items: Array.from({ length: 8 }, (_, i) => ({ slot: `Q${i + 1}`, question: "Tell me about it.", outline: [] })) }, usage: { inputTokens: 2000, outputTokens: 1000 }, finishReason: "stop" };
    return stand.generate(args);
  };
  const out: string[] = [];
  const err: string[] = [];
  let made = 0;
  let loaded = 0;
  const deps = (args: string[], env: Record<string, string | undefined>): HardDeps => ({
    args,
    env,
    loadEnv: () => void (loaded += 1),
    read: (p) => files.get(p) ?? null,
    write: (p, t) => void files.set(p, t),
    generate: () => (made++, inner),
    out: (t) => void out.push(t),
    err: (t) => void err.push(t),
  });
  return { files, calls, deps, out, err, made: () => made, loaded: () => loaded };
}
const GO = { DEMO_AFTER_GO: "yes", OPENROUTER_API_KEY: "invented-key" };

describe("CR-120 P1: the dry run and the go word", () => {
  it("the run is the two ads, cap US$0.30, its own go word and folder, and asks no fit check", () => {
    expect(DEMO_AFTER_PAIRS.map((p) => p.id)).toEqual(["D4", "D8"]);
    expect(DEMO_AFTER_PAIRS.map((p) => DEMO_V2_ADS.find((a) => a.text === p.adText)?.title)).toEqual(["BI Engineer", "Management Reporting Lead"]);
    expect(DEMO_AFTER_PAIRS.every((p) => p.cvLines.join("\n") === DEMO_CV_LINES.join("\n"))).toBe(true);
    expect(DEMO_AFTER_RUN).toMatchObject({ capUsd: 0.3, skipFit: true, go: "DEMO_AFTER_GO", dir: "local-data/demo-after", fitDir: "local-data/demo-after", command: "npm run demo:after" });
    expect(DEMO_AFTER_RUN.resultPage.startsWith("private/")).toBe(true);
    expect(DEMO_AFTER_RUN.ratingSheet.startsWith("private/")).toBe(true);
  });

  it("--dry names the two pairs, the cap and the go word; no AI client, no settings file, no call, no network", async () => {
    const w = world();
    expect(await demoAfterMain(w.deps(["--dry"], {}))).toBe(0);
    const text = w.out.join("");
    expect(text).toContain("D4, D8");
    expect(text).toContain("$0.30 cap");
    expect(text).toContain("$0.230"); // the most it could cost, worked out by the runner from the longest answers allowed: under the cap, and the sentence says so
    expect(text).toContain("That is within the $0.30 cap");
    expect(text).toContain("DEMO_AFTER_GO=yes npm run demo:after");
    expect(text).toContain("Request check: 2 of 2 pairs pass");
    expect(text).toContain("Dry run: no AI call");
    expect([w.calls.length, w.made(), w.loaded()]).toEqual([0, 0, 0]);
  });

  it("without the go word a real run stops: exit 1, nothing sent, no AI client, no settings file", async () => {
    const w = world();
    expect(await demoAfterMain(w.deps([], { OPENROUTER_API_KEY: "invented-key" }))).toBe(1);
    expect(w.err.join("")).toContain("DEMO_AFTER_GO=yes");
    expect([w.calls.length, w.made(), w.loaded()]).toEqual([0, 0, 0]);
  });
});

describe("CR-120 P2: what the run asks", () => {
  it("only advice and interview prep, two ads, from the demo's own prepared fit results; 42,000 microdollars; under the cap", async () => {
    const w = world();
    expect(await demoAfterMain(w.deps([], GO))).toBe(0);
    expect(w.calls).toEqual(["gapPlan", "interviewPrep", "gapPlan", "interviewPrep"]);
    const fit = JSON.parse(w.files.get("local-data/demo-after/fit-D4.json")!) as { report: { title: string }; usage: { inputTokens: number } };
    expect([fit.report.title, fit.usage.inputTokens]).toEqual(["BI Engineer", 0]);
    expect((JSON.parse(w.files.get("local-data/demo-after/fit-D8.json")!) as { report: { title: string } }).report.title).toBe("Management Reporting Lead");
    expect(JSON.parse(w.files.get("local-data/demo-after/state.json")!)).toMatchObject({ spentMicro: 42_000, failed: {} });
    for (const f of ["advice-D4", "interview-D4", "advice-D8", "interview-D8"]) expect(w.files.has(`local-data/demo-after/${f}.json`), f).toBe(true);
  });

  it("the whole queue's most it could cost is shown, and a cap too small stops before a request is sent", async () => {
    const w = world();
    const d = w.deps([], GO);
    d.capUsd = 0.01;
    expect(await demoAfterMain(d)).toBe(2);
    expect(w.calls).toEqual([]);
  });

  it("the app's own request check passes for both ads, both doors (the lines are the demo CV's lines)", async () => {
    const w = world();
    await demoAfterMain(w.deps(["--dry"], {}));
    expect(w.out.join("")).not.toContain("would be refused");
  });
});

describe("CR-120 P3 and P4: the page and the file", () => {
  it("P4a: the committed file is valid for the ten demo checks (an empty file is valid: the owner's run fills it)", async () => {
    const checks = await buildDemoChecks();
    expect(checkPrepared(preparedFile as PreparedAfter, checks, DEMO_CV_LINES)).toEqual([]);
    for (const a of (preparedFile as PreparedAfter).ads) expect(DEMO_AFTER_TITLES).toContain(a.title);
  });

  it("P4b: the build step turns the saved answers into the file, and the file passes its own check", async () => {
    const w = world();
    await demoAfterMain(w.deps([], GO));
    const checks = await buildDemoChecks();
    const built = buildPrepared((p) => w.files.get(p) ?? null);
    expect(built.ads.map((a) => a.title)).toEqual(["BI Engineer", "Management Reporting Lead"]);
    expect(built.ads[0].plan).toEqual(JSON.parse(w.files.get("local-data/demo-after/advice-D4.json")!));
    expect(built.ads[1].prep).toEqual(JSON.parse(w.files.get("local-data/demo-after/interview-D8.json")!));
    expect(checkPrepared(built, checks, DEMO_CV_LINES)).toEqual([]);
  });

  it("P4c: the check refuses a CV line that is not in the demo CV, a requirement not in the ad, and an ad that is not one of the ten", async () => {
    const checks = await buildDemoChecks();
    const real = { plan: { items: [], rejected: 0 }, prep: { items: [], asked: 0, dropped: 0, rejected: 0 } };
    expect(checkPrepared({ ads: [{ title: "No Such Ad", ...real }] }, checks, DEMO_CV_LINES)).toHaveLength(1);
    const item = { id: "R3", status: "missing", quote: "q", summary: "s", answered: true, closest: { id: "L3", text: "A line that is not in the CV" }, say: [], project: null, leftOut: [] };
    const bad = { ads: [{ title: "BI Engineer", plan: { items: [item], rejected: 0 }, prep: real.prep }] } as unknown as PreparedAfter;
    expect(checkPrepared(bad, checks, DEMO_CV_LINES).join(" ")).toContain("CV line");
    const nowhere = { ads: [{ title: "BI Engineer", plan: { items: [{ ...item, id: "R99", closest: null }], rejected: 0 }, prep: real.prep }] } as unknown as PreparedAfter;
    expect(checkPrepared(nowhere, checks, DEMO_CV_LINES).join(" ")).toContain("R99");
  });

  it("P3a: an ad with prepared advice and questions shows both, through the live views, under its result; an ad without shows nothing", async () => {
    const checks = await buildDemoChecks();
    const plan = {
      rejected: 0,
      items: [{ id: "R3", status: "missing", quote: "q", summary: "Python for scheduled jobs", answered: true, closest: { id: "L3", text: DEMO_CV_LINES[2] }, say: ["I have not yet used it."], project: { title: "A small scheduled script", weeks: "2", steps: ["Write it."] }, leftOut: [] }],
    };
    const prep = { asked: 1, dropped: 0, rejected: 0, items: [{ id: "Q1", requirement: "R3", kind: "gap", status: "missing", quote: "q", summary: "s", question: "How would you start with a scheduled job?", outline: [{ id: "L3", text: DEMO_CV_LINES[2], say: "Start from your SQL work." }] }] };
    const after = checks.map((_, i) => (i === 0 ? { title: checks[0].title ?? "", plan, prep } : null)) as never;
    const html = renderToStaticMarkup(createElement(DemoSplit, { checks, cv: DEMO_CV_LINES, ats: null, after }));
    expect(html.match(/data-testid="demo-after"/g)).toHaveLength(1);
    expect(html).toContain("Python for scheduled jobs");
    expect(html).toContain("How would you start with a scheduled job?");
    const none = renderToStaticMarkup(createElement(DemoSplit, { checks, cv: DEMO_CV_LINES, ats: null, after: checks.map(() => null) }));
    expect(none).not.toContain("demo-after");
  });

  it("P3b: afterFor puts each prepared ad at the place of its check, by title", async () => {
    const checks = await buildDemoChecks();
    const one = { title: "Management Reporting Lead", plan: { items: [], rejected: 0 }, prep: { items: [], asked: 0, dropped: 0, rejected: 0 } };
    const placed = afterFor(checks, { ads: [one] });
    expect(placed.map((p, i) => (p ? checks[i].title : null)).filter(Boolean)).toEqual(["Management Reporting Lead"]);
    expect(placed).toHaveLength(10);
  });

  it("the page code asks nothing of the network", () => {
    const source = readFileSync("app/v2/DemoSplit.tsx", "utf8");
    for (const w of ["fetch(", "askMarket", "XMLHttpRequest", "sendBeacon"]) expect(source.includes(w), w).toBe(false);
  });
});
