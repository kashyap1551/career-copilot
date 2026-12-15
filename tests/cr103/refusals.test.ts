import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Generate } from "@/lib/v2/callModel";
import { handleInterview } from "@/lib/v2/interview/handler";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { handleGap, handleSkills, type MarketDeps } from "@/lib/v2/market/handler";
import { MARKET_DAILY_CAP_REACHED, MARKET_INVALID } from "@/lib/v2/market/wording";

// CR-103 (the reviewer's answer, 2026-12-15): three refusals that show under a result, without the Market view, say their own words. The sentences are copied from the reviewer's message, not from the code.
// The Market view's own refusals keep their old words (still DRAFT). No network; invented words only.

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => vi.unstubAllGlobals());

const S24 = "The daily limit of advice requests for this site is reached. Try again tomorrow.";
const S25 = "Advice for the gaps could not read that request.";
const S26 = "This ad has too many requirements to send.";

const ONLY_GAPS = { V2_ENABLED: "true", GAPS_ENABLED: "true", OPENROUTER_API_KEY: "invented" };
const ONLY_INTERVIEW = { V2_ENABLED: "true", INTERVIEW_ENABLED: "true", OPENROUTER_API_KEY: "invented" };
const MARKET_ON = { V2_ENABLED: "true", MARKET_ENABLED: "true", OPENROUTER_API_KEY: "invented" };
const GAP = { lines: ["Reporting Analyst, Imaginary Logistics Ltd", "Built monthly dashboards in Tableau"], targets: [{ id: "R2", status: "missing", quote: "You have built reports in Power BI", summary: "Power BI reports" }] };
const GAP_ANSWER = { items: [{ requirement: "R2", heading: "Power BI reports", closest: null, project: { title: "A small report", steps: ["Build one report."], weeks: "1" }, notYet: "built a report in Power BI", plan: "learn Power BI by building a small report" }] };
const REQ = { id: "R1", type: "tool", quote: "SQL is needed", summary: "SQL" };

function setup(env: Record<string, string>, output: unknown = GAP_ANSWER) {
  const asked: unknown[] = [];
  const deps: MarketDeps = {
    env,
    generate: (async (args: unknown) => {
      asked.push(args);
      return { output, usage: { inputTokens: 1000, outputTokens: 100 } };
    }) as Generate,
    cap: new DailyCap(),
    access: () => null,
    log: () => undefined,
    clock: () => 0,
  };
  return { deps, asked };
}
const post = (body: unknown) => new Request("http://local/api", { method: "POST", body: JSON.stringify(body) });

describe("CR-103: the refusals under a result", () => {
  it("X1: advice asked with GAPS_ENABLED alone: the daily limit says advice, not Market view", async () => {
    const { deps, asked } = setup({ ...ONLY_GAPS, MARKET_DAILY_CAP: "1" });
    expect((await handleGap(post(GAP), deps)).status).toBe(200);
    const second = await handleGap(post(GAP), deps);
    expect([second.status, await second.json()]).toEqual([429, { error: S24 }]);
    expect(asked).toHaveLength(1);
  });
  it("X2: an advice request the server cannot read says Advice for the gaps", async () => {
    const { deps, asked } = setup(ONLY_GAPS);
    const refused = await handleGap(post({ ...GAP, targets: [] }), deps);
    expect([refused.status, await refused.json()]).toEqual([400, { error: S25 }]);
    expect(asked).toEqual([]);
  });
  it("X3: interview prep with too many requirement words says so in the new sentence", async () => {
    // 8 requirements of 1,000 + 1,000 characters is 16,000, over the 12,000 an ad may bring
    const targets = Array.from({ length: 8 }, (_, i) => ({ id: `R${i + 1}`, group: "must", status: "met", quote: "x".repeat(1000), summary: "y".repeat(1000) }));
    const { deps, asked } = setup(ONLY_INTERVIEW, { items: [] });
    const refused = await handleInterview(post({ title: "Reporting Analyst", lines: ["Wrote SQL queries"], targets }), deps);
    expect([refused.status, await refused.json()]).toEqual([413, { error: S26 }]);
    expect(asked).toEqual([]);
  });
  it("X4: the Market view's own refusals keep their old words, and still say Market view", async () => {
    expect(MARKET_DAILY_CAP_REACHED).toBe("The daily limit of Market view requests for this site is reached. Try again tomorrow.");
    expect(MARKET_INVALID).toBe("Market view could not read that request.");
    const { deps } = setup({ ...MARKET_ON, MARKET_DAILY_CAP: "1" }, { types: { skill: ["1"], years: [], degree: [], language: [], trait: [], other: [] }, groups: [{ skill: "SQL", numbers: ["1"] }] });
    const body = { ads: [{ id: "a", requirements: [REQ] }] };
    expect((await handleSkills(post(body), deps)).status).toBe(200);
    expect(await (await handleSkills(post(body), deps)).json()).toEqual({ error: MARKET_DAILY_CAP_REACHED });
    const bad = await handleSkills(post({ ads: [] }), deps);
    expect([bad.status, await bad.json()]).toEqual([400, { error: MARKET_INVALID }]);
  });
});
