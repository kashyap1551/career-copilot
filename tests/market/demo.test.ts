import { describe, expect, it } from "vitest";
import { adVerdict, bestRoles, opensMost, skillTable } from "@/lib/v2/market/count";
import { buildDemoMarket } from "@/lib/v2/market/demo/build";
import { DEMO_MARKET_ADS, DEMO_MARKET_CV } from "@/lib/v2/market/demo/data";

// CR-87: the market view's demo: an invented CV and 8 invented ads, run through the check's own code. Bar B1 (docs/market/CR-87-PLAN.md): every figure below was counted by hand from the invented CV
// and the written counting rules, before the data was built.
// The CV: SQL, Tableau dashboards, an Excel capacity forecast, a weekly review meeting, customer questions, a degree, Python in a course project, English and German B2. No Power BI, no dbt, no A/B tests, no team led.

const M = "met";
const P = "partly";
const X = "missing";
//                       the ads in order, each: its verdict and its rows
const BY_HAND: [string, string[]][] = [
  ["Strong", [M, M, M, X]], //              1: 6 of 6 half points
  ["Good", [M, X, M, P]], //                2: 4 of 6
  ["Stretch", [X, M, P, M]], //             3: 3 of 6
  ["Stretch", [M, P, X, M]], //             4: 3 of 6
  ["Long shot", [M, M, X, M]], //           5: German C1 asked, B2 given: a must-have language is missing
  ["Stretch", [X, P, P, M, X]], //          6: 4 of 8
  ["Stretch", [M, X, P, M]], //             7: 3 of 6
  ["Long shot", [X, M, X, P]], //           8: 2 of 6
];

const line = (skill: string, asMust: number, asNice: number, met: number, partly: number, missing: number) => ({ skill, asked: asMust + asNice, asMust, asNice, met, partly, missing, cantTell: 0 });

describe("CR-87 D: the demo of the market view", () => {
  it("D1: an invented CV with no contact details, and 8 ads that each say they are invented", () => {
    expect(DEMO_MARKET_ADS).toHaveLength(8);
    for (const ad of DEMO_MARKET_ADS) expect(ad.text).toContain("invented");
    expect(DEMO_MARKET_CV.join("\n")).not.toMatch(/@|\+\d|\d{5,}/);
  });
  it("D2: each ad's rows and verdict, as counted by hand", async () => {
    const { ads } = await buildDemoMarket();
    expect(ads.map((a) => [adVerdict(a).level, a.rows.map((r) => r.status)])).toEqual(BY_HAND);
  });
  it("D3: the skills across the 8 ads", async () => {
    const { ads } = await buildDemoMarket();
    expect(skillTable(ads)).toEqual([
      line("SQL", 6, 1, 7, 0, 0),
      line("Python", 3, 2, 0, 5, 0),
      line("Power BI", 3, 1, 0, 0, 4),
      line("Excel", 2, 2, 4, 0, 0),
      line("A/B testing", 2, 0, 0, 0, 2),
      line("Forecasting", 2, 0, 2, 0, 0),
      line("Customer service", 1, 0, 1, 0, 0),
      line("Data analysis", 1, 0, 0, 1, 0),
      line("Data visualisation", 1, 0, 1, 0, 0),
      line("German", 1, 0, 0, 0, 1),
      line("People management", 1, 0, 0, 0, 1),
      line("Stakeholder management", 1, 0, 0, 1, 0),
      line("dbt", 1, 0, 0, 0, 1),
      line("Jira", 0, 1, 0, 0, 1),
      line("Tableau", 0, 1, 1, 0, 0),
    ]);
  });
  it("D4: the best fits, and the three skills that would open the most ads", async () => {
    const { ads } = await buildDemoMarket();
    // the four Stretch ads all meet half of their must-haves with one met, so they go by title
    expect(bestRoles(ads).map((r) => r.ad.id)).toEqual(["demo-1", "demo-2", "demo-7", "demo-4", "demo-6", "demo-3", "demo-5", "demo-8"]);
    // open now: 1 and 2. Power BI opens 3 and 8; Python opens 3 and 4; A/B testing opens 4 and 6. Power BI before Python: both a must in 3, so by name
    expect(opensMost(ads)).toEqual([
      { skill: "Power BI", adIds: ["demo-3", "demo-8"] },
      { skill: "Python", adIds: ["demo-3", "demo-4"] },
      { skill: "A/B testing", adIds: ["demo-4", "demo-6"] },
    ]);
  });
  it("D5: built again, and with the ads in another order, the figures are the same", async () => {
    const one = (await buildDemoMarket()).ads;
    const two = (await buildDemoMarket()).ads.reverse();
    expect(skillTable(two)).toEqual(skillTable(one));
    expect(opensMost(two)).toEqual(opensMost(one));
    expect(bestRoles(two).map((r) => r.ad.id)).toEqual(bestRoles(one).map((r) => r.ad.id));
  });
  it("D6: a gap plan for each ad with a must-have not fully met, and the checker leaves nothing of it out", async () => {
    const { plans } = await buildDemoMarket();
    expect(Object.fromEntries(Object.entries(plans).map(([id, p]) => [id, p.items.length]))).toEqual({ "demo-2": 1, "demo-3": 2, "demo-4": 2, "demo-5": 1, "demo-6": 3, "demo-7": 2, "demo-8": 2 });
    for (const plan of Object.values(plans)) {
      expect(plan.rejected).toBe(0);
      for (const item of plan.items) expect(item.answered && item.project !== null && item.say.length >= 2).toBe(true);
    }
  });
});
