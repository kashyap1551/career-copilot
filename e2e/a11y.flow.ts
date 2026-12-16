import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { SWITCHES } from "../playwright.a11y.config";
import * as L from "../lib/v2/live/wording";
import * as M from "../lib/v2/market/wording";
import * as I from "../lib/v2/interview/wording";
import * as A from "../lib/v2/ats/wording";
import { expect, test } from "./support";
import { LIVE_AD, LIVE_CV, LIVE_LINES, liveReport } from "./v2liveMaterial";

// CR-98: every page, and the states a visitor reaches on it, has no critical, serious or moderate accessibility finding. Run once for each set of switches (playwright.a11y.config.ts). The CV, the ads
// and the answers are invented; every /api call is answered here.

const SET = process.env.A11Y_SET ?? "off";
const on = (name: string) => name in SWITCHES[SET];

// every page of the app, whatever the switches: one that is switched off shows "not found", and that is scanned too
const PAGES = ["/", "/privacy", "/demo", "/demo/applications", "/applications", "/plans", "/v2", "/v2/market", "/v2/market/demo", "/v2/interview/demo", "/v2/ats", "/no-such-page"];

async function clean(page: Page, state: string) {
  await page.evaluate(() => {
    for (const d of document.querySelectorAll("details")) d.open = true; // what is folded away is scanned too
  });
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect!.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "critical" || v.impact === "serious" || v.impact === "moderate").map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  expect.soft(bad, `${SET}: ${state}`).toEqual([]);
  // CR-112: with A11Y_LIST_MINOR=1 the findings of the lowest weight are only listed (they never fail a run), one line each, for the round's report
  if (process.env.A11Y_LIST_MINOR) console.log(`axe-scanned | ${SET} | ${state} | ${test.info().project.name} | findings of any weight: ${violations.length}`);
  if (process.env.A11Y_LIST_MINOR) for (const v of violations.filter((x) => x.impact === "minor")) console.log(`axe-minor | ${SET} | ${state} | ${v.id} | ${v.nodes.length} node(s) | ${test.info().project.name}`);
}

for (const path of PAGES) {
  test(`A-page ${path}`, async ({ page, guard }) => {
    const status = (await page.request.get(path)).status();
    if (status === 404) guard.expectStatus(404);
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("h1").first()).toBeVisible();
    await clean(page, path);
  });
}

async function check(page: Page) {
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
}

// CR-100: the grouping request holds all the saved ads; its answer names each requirement
const NAMES: Record<string, string> = { R1: "Excel", R3: "People management" }; // CR-102: R2 is typed a language, the other lines "other"
const KINDS: Record<string, string> = { R1: "skill", R2: "language", R3: "skill" };

test("A-check: the ad step, a refusal without the tick, the result", async ({ page, api }) => {
  test.skip(!on("V2_ENABLED"), "version 2 is off");
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/gap", (call) => ({
    json: { rejected: 0, items: (call.body as unknown as { targets: object[] }).targets.map((t) => ({ ...t, answered: true, closest: null, say: ["I have not yet done this."], project: { title: "A small invented project", steps: ["Do one thing."], weeks: "1" }, leftOut: [] })) },
  }));
  api.answer("/api/v2/interview", (call) => {
    const { targets } = call.body as unknown as { targets: { id: string; quote: string }[] };
    return { json: { asked: 8, dropped: 7, rejected: 0, items: [{ id: "Q1", requirement: targets[0].id, kind: "strength", status: "met", quote: targets[0].quote, summary: "invented", question: "How would you describe this work?", outline: [{ id: "L1", text: LIVE_LINES[0], say: "Say what it was for" }] }] } };
  });
  await check(page);
  await clean(page, "the ad step");
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByText(L.LIVE_TICK_NEEDED)).toBeVisible();
  await clean(page, "no tick");
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  await clean(page, "the result");
  // CR-101: under the result, without the Market view: the advice, the questions and the link to the file check
  if (!on("MARKET_ENABLED") && (on("GAPS_ENABLED") || on("INTERVIEW_ENABLED"))) {
    await clean(page, "under the result, before the buttons");
    if (on("GAPS_ENABLED")) {
      await page.getByRole("button", { name: M.MARKET_GAP_BUTTON }).click();
      await expect(page.getByText(M.MARKET_ADVICE_LABEL)).toBeVisible();
    }
    if (on("INTERVIEW_ENABLED")) {
      await page.getByRole("button", { name: I.INTERVIEW_BUTTON }).click();
      await expect(page.getByText(I.INTERVIEW_LABEL)).toBeVisible();
    }
    await clean(page, "under the result, after the buttons");
  }
});

test("A-market: an ad added, the view, advice, a note, the question before clearing", async ({ page, api }) => {
  test.skip(!on("MARKET_ENABLED"), "the Market view is off");
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", (call) => {
    const { ads } = call.body as unknown as { ads: { id: string; requirements: { id: string }[] }[] };
    return { json: { items: ads.flatMap((a) => a.requirements.map((r) => ({ ad: a.id, id: r.id, kind: KINDS[r.id] ?? "other", skill: NAMES[r.id] ?? null, grouped: true }))), groups: 2, problems: { unknown: 1, twice: 0, left: 1, unnamed: 0, stray: 0 } } };
  });
  api.answer("/api/v2/market/gap", (call) => ({
    json: {
      rejected: 1,
      items: (call.body as unknown as { targets: object[] }).targets.map((t) => ({ ...t, answered: true, closest: null, say: ["I have not yet done this."], project: { title: "A small invented project", steps: ["Do one thing."], weeks: "1" }, leftOut: [] })),
    },
  }));
  api.answer("/api/v2/interview", (call) => {
    const { targets } = call.body as unknown as { targets: { id: string; status: string; quote: string }[] };
    const t = targets[0];
    return { json: { asked: 8, dropped: 7, rejected: 1, items: [{ id: "Q1", requirement: t.id, kind: t.status === "met" ? "strength" : "gap", status: t.status, quote: t.quote, summary: t.quote, question: "How would you describe this work?", outline: [{ id: "L3", text: "Built weekly sales reports in Excel and SQL", say: "Describe the weekly sales reports in Excel and SQL" }] }] } };
  });
  await check(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await page.getByRole("button", { name: M.MARKET_ADD }).click();
  await expect(page.getByText(M.MARKET_ADDED)).toBeVisible();
  await clean(page, "the result, after adding");
  await page.getByRole("link", { name: M.MARKET_SEE }).click();
  await expect(page.getByText(M.MARKET_GROUP_WAITING(1))).toBeVisible();
  await clean(page, "Market view before the grouping");
  await page.getByRole("button", { name: M.MARKET_GROUP_BUTTON }).click();
  await expect(page.getByTestId("market-skill-list")).toBeVisible();
  await page.locator("details").first().evaluate((d) => ((d as HTMLDetailsElement).open = true)); // the scan above may have opened it already: open, never toggle
  await page.getByRole("button", { name: M.MARKET_GAP_BUTTON }).click();
  await expect(page.getByText(M.MARKET_ADVICE_LABEL)).toBeVisible();
  if (on("INTERVIEW_ENABLED")) {
    await page.getByRole("button", { name: I.INTERVIEW_BUTTON }).click();
    await expect(page.getByTestId("interview-questions")).toBeVisible();
  }
  await page.getByRole("button", { name: M.MARKET_WRONG }).last().click();
  await clean(page, "Market view with advice and an open note");
  await page.getByRole("button", { name: M.MARKET_CLEAR }).click();
  await clean(page, "the question before clearing");
});

test("A-ats: a good file, then one with a fault", async ({ page }) => {
  test.skip(!on("ATS_ENABLED"), "the CV file check is off");
  await page.goto("/v2/ats");
  await page.getByLabel(A.ATS_CHOOSE).setInputFiles("fixtures/ats/good.pdf");
  await expect(page.getByTestId("ats-checks")).toBeVisible();
  await clean(page, "the CV file check, all passed");
  await page.getByLabel(A.ATS_CHOOSE).setInputFiles("fixtures/ats/two-columns.pdf");
  await expect(page.getByTestId("ats-checks").locator('li[data-status="look"], li[data-status="problem"]').first()).toBeVisible();
  await clean(page, "the CV file check, a fault");
});
