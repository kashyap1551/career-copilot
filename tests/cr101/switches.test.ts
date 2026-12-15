import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { atsEnabled } from "@/lib/v2/ats/config";
import { interviewEnabled } from "@/lib/v2/interview/config";
import { handleInterview } from "@/lib/v2/interview/handler";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { NOT_AVAILABLE } from "@/lib/v2/live/wording";
import { gapsEnabled, gapsOpen, marketEnabled } from "@/lib/v2/market/config";
import { handleGap, handleSkills, type MarketDeps } from "@/lib/v2/market/handler";
import { switchesOf } from "@/lib/v2/switches";

// CR-101: interview prep and the gap plans have their own switches; neither needs the Market view. No network: the AI is a stand-in. Invented words only.
// By hand: each of the four switches (market, gaps, interview, ats) is on only when V2_ENABLED is on and its own word is "true"; the Market view is needed by no other one.

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => vi.unstubAllGlobals());

const V2 = { V2_ENABLED: "true", OPENROUTER_API_KEY: "invented" };
const NAMES = ["MARKET_ENABLED", "GAPS_ENABLED", "INTERVIEW_ENABLED", "ATS_ENABLED"] as const;
const envOf = (...on: (typeof NAMES)[number][]) => ({ ...V2, ...Object.fromEntries(on.map((n) => [n, "true"])) });

const GAP = { lines: ["Reporting Analyst, Imaginary Logistics Ltd", "Built monthly dashboards in Tableau"], targets: [{ id: "R2", status: "missing", quote: "You have built reports in Power BI", summary: "Power BI reports" }] };
const GAP_ANSWER = { items: [{ requirement: "R2", heading: "Power BI reports", closest: { line: "L2", quote: "dashboards in Tableau" }, project: { title: "A small sales report", steps: ["Build one report."], weeks: "1" }, notYet: "built a report in Power BI", plan: "continue" }] };
const INTERVIEW = { title: "Reporting Analyst", lines: ["INVENTEDLINE wrote SQL queries"], targets: [{ id: "R1", group: "must", status: "met", quote: "Good SQL INVENTEDAD", summary: "SQL" }] };
const INTERVIEW_ANSWER = { items: [{ slot: "Q1", question: "How do you check an SQL query?", outline: [{ line: "L1", quote: "SQL queries", say: "Describe the SQL queries" }] }] };
const SKILLS = { ads: [{ id: "a", requirements: [{ id: "R1", type: "tool", quote: "SQL is needed", summary: "SQL" }] }] };

function setup(env: Record<string, string>, answer: unknown) {
  const asked: unknown[] = [];
  const deps: MarketDeps = {
    env,
    generate: async (args) => {
      asked.push(args);
      return { output: answer, usage: { inputTokens: 1000, outputTokens: 100 } };
    },
    cap: new DailyCap(),
    access: () => null,
    log: () => {},
    clock: () => 0,
  };
  return { deps, asked };
}
const post = (body: unknown) => new Request("http://local/api", { method: "POST", body: JSON.stringify(body) });

describe("CR-101 W: the four switches, each alone and together", () => {
  it("W1: each is on with V2_ENABLED and its own word, and no other word is needed", () => {
    expect(marketEnabled(envOf("MARKET_ENABLED"))).toBe(true);
    expect(gapsEnabled(envOf("GAPS_ENABLED"))).toBe(true);
    expect(interviewEnabled(envOf("INTERVIEW_ENABLED"))).toBe(true);
    expect(atsEnabled(envOf("ATS_ENABLED"))).toBe(true);
  });
  it("W2: none is on without V2_ENABLED, and none without its own word", () => {
    for (const name of NAMES) {
      const lone = { [name]: "true" };
      expect([marketEnabled(lone), gapsEnabled(lone), interviewEnabled(lone), atsEnabled(lone)]).toEqual([false, false, false, false]);
    }
    expect([marketEnabled(V2), gapsEnabled(V2), interviewEnabled(V2), atsEnabled(V2)]).toEqual([false, false, false, false]);
    expect(gapsEnabled({ ...V2, GAPS_ENABLED: "yes" })).toBe(false);
  });
  it("W3: all 16 combinations: a switch reads only its own word", () => {
    for (let bits = 0; bits < 16; bits++) {
      const on = NAMES.filter((_, i) => bits & (1 << i));
      const s = switchesOf(envOf(...on));
      expect(s).toEqual({ market: on.includes("MARKET_ENABLED"), gaps: on.includes("GAPS_ENABLED"), interview: on.includes("INTERVIEW_ENABLED"), ats: on.includes("ATS_ENABLED") });
    }
  });
  it("W4: everything is off when V2_ENABLED is off, whatever the other words say", () => {
    const all = Object.fromEntries(NAMES.map((n) => [n, "true"]));
    expect(switchesOf(all)).toEqual({ market: false, gaps: false, interview: false, ats: false });
    expect(switchesOf({})).toEqual({ market: false, gaps: false, interview: false, ats: false });
  });
  it("W5: the gap request is open with its own switch or with the Market view, and for nothing else", () => {
    expect(gapsOpen(envOf("GAPS_ENABLED"))).toBe(true);
    expect(gapsOpen(envOf("MARKET_ENABLED"))).toBe(true);
    expect(gapsOpen(envOf("INTERVIEW_ENABLED", "ATS_ENABLED"))).toBe(false);
    expect(gapsOpen(V2)).toBe(false);
  });
});

describe("CR-101 H: the requests", () => {
  it("H1: interview prep answers with its own switch alone, one call", async () => {
    const w = setup(envOf("INTERVIEW_ENABLED"), INTERVIEW_ANSWER);
    expect((await handleInterview(post(INTERVIEW), w.deps)).status).toBe(200);
    expect(w.asked).toHaveLength(1);
  });
  it("H2: interview prep is closed without its switch, even with the Market view and the gap plans on", async () => {
    const w = setup(envOf("MARKET_ENABLED", "GAPS_ENABLED", "ATS_ENABLED"), INTERVIEW_ANSWER);
    const res = await handleInterview(post(INTERVIEW), w.deps);
    expect([res.status, (await res.json()).error]).toEqual([404, NOT_AVAILABLE]);
    expect(w.asked).toHaveLength(0);
  });
  it("H3: the gap plan answers with its own switch alone, one call", async () => {
    const w = setup(envOf("GAPS_ENABLED"), GAP_ANSWER);
    const res = await handleGap(post(GAP), w.deps);
    expect(res.status).toBe(200);
    expect(w.asked).toHaveLength(1);
  });
  it("H4: the gap plan still answers with the Market view alone, as before", async () => {
    const w = setup(envOf("MARKET_ENABLED"), GAP_ANSWER);
    expect((await handleGap(post(GAP), w.deps)).status).toBe(200);
  });
  it("H5: the gap plan is closed with neither, even with interview prep and the file check on", async () => {
    const w = setup(envOf("INTERVIEW_ENABLED", "ATS_ENABLED"), GAP_ANSWER);
    const res = await handleGap(post(GAP), w.deps);
    expect([res.status, (await res.json()).error]).toEqual([404, NOT_AVAILABLE]);
    expect(w.asked).toHaveLength(0);
  });
  it("H6: the grouping of skills still needs the Market view: the gap switch does not open it", async () => {
    const w = setup(envOf("GAPS_ENABLED", "INTERVIEW_ENABLED"), { groups: [] });
    const res = await handleSkills(post(SKILLS), w.deps);
    expect(res.status).toBe(404);
    expect(w.asked).toHaveLength(0);
  });
  it("H7: both new switches on together, without the Market view: each request answers", async () => {
    const env = envOf("GAPS_ENABLED", "INTERVIEW_ENABLED");
    expect((await handleGap(post(GAP), setup(env, GAP_ANSWER).deps)).status).toBe(200);
    expect((await handleInterview(post(INTERVIEW), setup(env, INTERVIEW_ANSWER).deps)).status).toBe(200);
  });
});
