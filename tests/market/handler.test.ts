import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANTHROPIC_KEY_MISSING } from "@/lib/v2/ai/providerWording";
import { APICallError } from "ai";
import type { Generate } from "@/lib/v2/callModel";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { MISSING_SETTINGS } from "@/lib/v2/live/wording";
import { marketEnabled } from "@/lib/v2/market/config";
import { handleGap, handleSkills, type MarketDeps } from "@/lib/v2/market/handler";
import { MARKET_DAILY_CAP_REACHED } from "@/lib/v2/market/wording";

// CR-87: the two requests of the market view, with a stand-in where the AI would be. No network. Invented CV and ad.

beforeEach(() => vi.stubGlobal("fetch", () => Promise.reject(new Error("a test tried to use the network"))));
afterEach(() => vi.unstubAllGlobals());

const ON = { V2_ENABLED: "true", MARKET_ENABLED: "true", OPENROUTER_API_KEY: "invented" };
const DIRECT = { V2_ENABLED: "true", MARKET_ENABLED: "true", AI_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "invented" };
// CR-100: one request holds every saved ad (an ad's id, and its skill requirements)
const REQ = { id: "R1", type: "tool", quote: "SQL is needed", summary: "SQL" };
const SKILLS = { ads: [{ id: "a", requirements: [REQ, { ...REQ, id: "R2", quote: "Good French", summary: "French" }] }] };
const GAP = { lines: ["Reporting Analyst, Imaginary Logistics Ltd", "Built monthly dashboards in Tableau"], targets: [{ id: "R2", status: "missing", quote: "You have built reports in Power BI", summary: "Power BI reports" }] };
// CR-102: the answer types every requirement, then groups the skills. By hand: number 1 is a skill in group "SQL", number 2 is a language, 99 is not a requirement.
const SKILL_ANSWER = { types: { skill: ["1"], years: [], degree: [], language: ["2", "99"], trait: [], other: [] }, groups: [{ skill: "  SQL ", numbers: ["1"] }] };
const GAP_ANSWER = {
  items: [
    {
      requirement: "R2",
      heading: "Power BI reports", // CR-88
      closest: { line: "L2", quote: "dashboards in Tableau" },
      project: { title: "A small sales report", steps: ["Build one report in Power BI."], weeks: "1" },
      notYet: "built a report in Power BI",
      plan: "continue with Power BI",
    },
  ],
};

function setup(env: Record<string, string>, answer: unknown, over: Partial<MarketDeps> = {}) {
  const asked: Parameters<Generate>[0][] = [];
  const logged: string[] = [];
  const deps: MarketDeps = {
    env,
    generate: async (args) => {
      asked.push(args);
      if (answer instanceof Error) throw answer;
      return { output: answer, usage: { inputTokens: 1000, outputTokens: 100 } };
    },
    cap: new DailyCap(),
    access: () => null,
    log: (line) => logged.push(line),
    clock: () => 0,
    ...over,
  };
  return { deps, asked, logged };
}
const post = (body: unknown) => new Request("http://local/api/v2/market", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });

describe("CR-87 R: the doors", () => {
  it("R1: the market view needs both switches", async () => {
    expect(marketEnabled({})).toBe(false);
    expect(marketEnabled({ MARKET_ENABLED: "true" })).toBe(false);
    expect(marketEnabled({ V2_ENABLED: "true" })).toBe(false);
    expect(marketEnabled(ON)).toBe(true);
    for (const env of [{ V2_ENABLED: "true", OPENROUTER_API_KEY: "invented" }, { MARKET_ENABLED: "true", OPENROUTER_API_KEY: "invented" }] as Record<string, string>[]) {
      const { deps, asked } = setup(env, SKILL_ANSWER);
      expect((await handleSkills(post(SKILLS), deps)).status).toBe(404);
      expect((await handleGap(post(GAP), deps)).status).toBe(404);
      expect(asked).toEqual([]);
    }
  });
  it("R2: the access code's refusal is passed on, and nothing is asked", async () => {
    const { deps, asked } = setup(ON, SKILL_ANSWER, { access: () => new Response("no", { status: 401 }) });
    expect((await handleSkills(post(SKILLS), deps)).status).toBe(401);
    expect(asked).toEqual([]);
  });
  it("R3: no key for the chosen service: refused in plain words, nothing asked", async () => {
    const direct = setup({ ...DIRECT, ANTHROPIC_API_KEY: "" }, SKILL_ANSWER);
    const a = await handleSkills(post(SKILLS), direct.deps);
    expect([a.status, await a.json()]).toEqual([500, { error: ANTHROPIC_KEY_MISSING }]);
    const router = setup({ ...ON, OPENROUTER_API_KEY: "" }, GAP_ANSWER);
    const b = await handleGap(post(GAP), router.deps);
    expect([b.status, await b.json()]).toEqual([500, { error: MISSING_SETTINGS }]);
    expect([...direct.asked, ...router.asked]).toEqual([]);
  });
  it("R4: the input is looked at before anything is spent: nothing to ask, too much, or not what was expected", async () => {
    const { deps, asked } = setup(ON, SKILL_ANSWER);
    const some = (n: number, over: object = {}) => Array.from({ length: n }, (_, i) => ({ ...REQ, id: `R${i}`, ...over }));
    const ad = (id: string, requirements: object[]) => ({ id, requirements });
    const thirtyOne = Array.from({ length: 31 }, (_, i) => ad(`a${i}`, some(1)));
    const eleven = Array.from({ length: 11 }, (_, i) => ad(`a${i}`, some(60))); // 660 requirements: more than one request takes
    const hugeTogether = Array.from({ length: 10 }, (_, i) => ad(`a${i}`, some(14, { quote: "a".repeat(790) }))); // each ad is within its limit; together they are over 100,000 characters
    for (const [body, status] of [
      ["not json", 400],
      [{ ads: [] }, 400],
      [{ ads: [ad("a", [])] }, 400],
      [{ ads: thirtyOne }, 400],
      [{ ads: [ad("a", some(61))] }, 400],
      [{ ads: [ad("a", some(20, { quote: "a".repeat(700) }))] }, 413],
      [{ ads: eleven }, 413],
      [{ ads: hugeTogether }, 413],
      [{ ads: [ad("a", some(1)), ad("a", some(1))] }, 400],
      [{ ads: [ad("a", [REQ, REQ])] }, 400],
      [{ ...SKILLS, cv: "x" }, 400],
      [{ requirements: [REQ] }, 400],
    ] as const) {
      expect((await handleSkills(post(body), deps)).status, JSON.stringify(body).slice(0, 60)).toBe(status);
    }
    for (const [body, status] of [[{ ...GAP, targets: [] }, 400], [{ ...GAP, targets: Array.from({ length: 9 }, () => GAP.targets[0]) }, 400], [{ ...GAP, lines: [] }, 400], [{ ...GAP, lines: Array.from({ length: 30 }, () => "a".repeat(300)) }, 413]] as const) {
      expect((await handleGap(post(body), deps)).status).toBe(status);
    }
    expect(asked).toEqual([]);
  });
  it("R5: a CV with an email address in it is refused, as the check refuses it", async () => {
    const { deps, asked } = setup(ON, GAP_ANSWER);
    expect((await handleGap(post({ ...GAP, lines: ["jane.sample@example.com"] }), deps)).status).toBe(400);
    expect(asked).toEqual([]);
  });
  it("R6: a daily cap", async () => {
    const { deps, asked } = setup({ ...ON, MARKET_DAILY_CAP: "1" }, SKILL_ANSWER);
    expect((await handleSkills(post(SKILLS), deps)).status).toBe(200);
    const second = await handleSkills(post(SKILLS), deps);
    expect([second.status, await second.json()]).toEqual([429, { error: MARKET_DAILY_CAP_REACHED }]);
    expect(asked).toHaveLength(1);
  });
});

describe("CR-87 R: skill names", () => {
  it("R7: one call for all the ads; the groups come back checked by code: the names as the AI wrote them, and what failed counted", async () => {
    const { deps, asked, logged } = setup(ON, SKILL_ANSWER);
    const res = await handleSkills(post(SKILLS), deps);
    expect([res.status, res.headers.get("cache-control")]).toEqual([200, "no-store"]);
    expect(await res.json()).toEqual({ items: [{ ad: "a", id: "R1", kind: "skill", skill: "SQL", grouped: true }, { ad: "a", id: "R2", kind: "language", skill: null, grouped: true }], groups: 1, problems: { unknown: 1, twice: 0, left: 0, unnamed: 0, stray: 0 } }); // CR-102
    expect(asked.map((a) => [a.step, a.model.id, a.maxOutputTokens])).toEqual([["skillGroup", "anthropic/claude-sonnet-5.5", 8000]]);
    expect(logged).toHaveLength(1);
    const line = JSON.parse(logged[0]);
    expect(line).toMatchObject({ event: "ai-call", step: "skillGroup", ok: true, inputTokens: 1000, outputTokens: 100, costUsd: 0.003 });
    expect(line.promptVersion).toMatch(/^[0-9a-f]{10}$/);
  });
  it("R8: through Anthropic the grouping is Sonnet's, not Haiku's (CR-100)", async () => {
    const { deps, asked, logged } = setup(DIRECT, SKILL_ANSWER);
    await handleSkills(post(SKILLS), deps);
    expect(asked[0].model.id).toBe("claude-sonnet-5-5");
    expect(JSON.parse(logged[0]).costUsd).toBe(0.003);
  });
});

describe("CR-87 R: the gap plan", () => {
  it("R9: what comes back has been checked: the claim is not in the answer at all", async () => {
    const { deps, asked } = setup(DIRECT, GAP_ANSWER);
    const res = await handleGap(post(GAP), deps);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.rejected).toBe(1);
    expect(body.items[0]).toMatchObject({ id: "R2", closest: { id: "L2", text: "Built monthly dashboards in Tableau" }, leftOut: ["plan"] });
    expect(JSON.stringify(body)).not.toContain("continue");
    expect(asked.map((a) => [a.step, a.model.id, a.maxOutputTokens])).toEqual([["gapPlan", "claude-sonnet-5-5", 4000]]);
  });
  it("R10: no word of the CV, the ad or the answer is logged", async () => {
    const ok = setup(ON, GAP_ANSWER);
    await handleGap(post(GAP), ok.deps);
    const failed = setup(ON, new Error("Tableau jane.sample@example.com"));
    await handleGap(post(GAP), failed.deps);
    expect([...ok.logged, ...failed.logged].join("\n")).not.toMatch(/Tableau|Power BI|Imaginary|jane|Analyst|sales/i);
  });
  it("R11: a busy service and a wrong answer say so, with one line for the call", async () => {
    const busy = setup(ON, new APICallError({ message: "x", url: "x", requestBodyValues: {}, statusCode: 429 }));
    expect((await handleGap(post(GAP), busy.deps)).status).toBe(429);
    expect(busy.logged.filter((l) => l.startsWith("{")).map((l) => [JSON.parse(l).ok, JSON.parse(l).status])).toEqual([[false, 429]]);
    const wrong = setup(ON, { items: "no" });
    expect((await handleGap(post(GAP), wrong.deps)).status).toBe(502);
  });
});
