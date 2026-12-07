import * as L from "../lib/v2/live/wording";
import { LINK_READ_BUTTON, LINK_READ_PRIVACY, LINK_TEXT_READ } from "../lib/joblink/messages";
import { CREDITS_USED_UP } from "../lib/v2/live/config";
import { LIVE_AD, LIVE_CV, LIVE_LINES, liveReport } from "./v2liveMaterial";
import { expect, scan, snap, test } from "./support";

// CR-54 part C: version 2 in the app with the switch on (V2_ENABLED=true; playwright.v2live.config.ts builds and starts the server that way). The front page "/" shows the v2 flow, "Check my fit" makes ONE
// request to /api/v2/check, and the page shows the verdict, each requirement with its status, its reason and its cited CV lines, and the qualities apart with their hints. The AI service is a stand-in
// (the report is made by the real pipeline from invented answers); nothing reaches a network. Every project: desktop and phone, light and dark.

async function fill(page: import("@playwright/test").Page) {
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
}

test("V2L-1: with the switch on, the front page is the v2 flow and nothing is sent by looking", async ({ page, api }, info) => {
  await page.goto("/");
  expect(new URL(page.url()).pathname).toBe("/");
  await expect(page.getByRole("heading", { name: L.LIVE_TITLE, level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: L.LIVE_NEXT_AD })).toBeDisabled();
  await snap(page, info, "60-v2live-start");
  await scan(page, info, "60-v2live-start");
  expect(api.calls).toEqual([]);
});

test("V2L-2: paste a CV and an ad, tick, 'Check my fit': one request, then the verdict, the statuses, the reasons, the cited lines and the qualities apart", async ({ page, api }, info) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  await fill(page);
  await expect(page.getByText(L.LIVE_INFO)).toBeVisible();
  await snap(page, info, "61-v2live-ad");
  await scan(page, info, "61-v2live-ad");

  // no tick: nothing is sent
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByText(L.LIVE_TICK_NEEDED)).toBeVisible();
  expect(api.calls).toEqual([]);

  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toHaveText("Long shot");
  expect(api.of("/api/v2/check")).toHaveLength(1);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check"]);
  expect(api.of("/api/v2/check")[0].body).toEqual({ lines: LIVE_LINES, adText: LIVE_AD });

  // the counts, by hand: 4 must-haves, 2 met, 1 partly, 1 missing, none unjudged
  await expect(page.getByText(L.LIVE_VERDICT_LINE({ mustMet: 2, mustPartly: 1, mustJudged: 4, mustTotal: 4 }))).toBeVisible();
  await expect(page.getByText(L.LIVE_BLOCKER)).toBeVisible();
  await expect(page.getByText(L.LIVE_DROPPED(1))).toBeVisible();

  // each requirement: status, the ad's words, the reason, the cited CV lines
  const rows = page.locator("li.live-row");
  await expect(rows).toHaveCount(4);
  const excel = rows.filter({ hasText: "Excel and SQL" });
  await expect(excel).toHaveAttribute("data-status", "met");
  await expect(excel).toContainText(L.LIVE_STATUS.met);
  await expect(excel).toContainText("Excel and SQL are used for the weekly reports.");
  await expect(excel.getByText(L.LIVE_BY_AI, { exact: true })).toHaveCount(1); // CR-55 C: the model's reason is labelled
  await expect(excel).toContainText("L3: Built weekly sales reports in Excel and SQL");
  const german = rows.filter({ hasText: "Fluent German (C1)" });
  await expect(german).toHaveAttribute("data-status", "missing");
  await expect(german).toContainText("Your CV gives a lower level than the ad asks.");
  await expect(german.getByText(L.LIVE_BY_RULE, { exact: true })).toHaveCount(1); // CR-55 C: code's reason is labelled "Checked by code"
  await expect(german.getByText(L.LIVE_BY_AI, { exact: true })).toHaveCount(0);
  await expect(german.getByText(L.LIVE_CITED)).toHaveCount(0);
  const lead = rows.filter({ hasText: "Experience leading a team of ten" });
  await expect(lead).toHaveAttribute("data-status", "partly");
  await expect(lead).toContainText("L2: 2021-2024 Data analyst, Sample Foods GmbH");
  const hours = rows.filter({ hasText: "20 hours a week" });
  await expect(hours).toHaveAttribute("data-status", "met");
  await expect(hours).toContainText("L5: Based in Berlin, available 10 to 40 hours a week");

  // the quality is apart, never in the list of requirements, with the line that may hint at it
  const qualities = page.locator("#qualities");
  await expect(qualities.getByRole("heading", { name: L.LIVE_QUALITIES_TITLE })).toBeVisible();
  await expect(qualities).toContainText("A team player");
  await expect(qualities).toContainText(L.LIVE_HINTS);
  await expect(qualities).toContainText("L3: Built weekly sales reports in Excel and SQL");
  await expect(rows.filter({ hasText: "A team player" })).toHaveCount(0);
  await snap(page, info, "62-v2live-report");
  await scan(page, info, "62-v2live-report");
});

test("V2L-3: the credits stop and the daily cap are shown in the owner's words, and the page stays usable", async ({ page, api, guard }) => {
  guard.expectStatus(503, 1);
  guard.expectStatus(429, 1);
  api.answer("/api/v2/check", (_call, n) => (n === 1 ? { status: 503, json: { error: CREDITS_USED_UP } } : { status: 429, json: { error: L.DAILY_CAP_REACHED } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByRole("alert").filter({ hasText: CREDITS_USED_UP })).toBeVisible();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByRole("alert").filter({ hasText: L.DAILY_CAP_REACHED })).toBeVisible();
  await expect(page.getByRole("button", { name: L.LIVE_CHECK })).toBeEnabled();
});

// CR-56 B10: the same ad box takes a job link. Worked out by hand: a link alone shows the privacy sentence and "Read this link", and "Check my fit" is off; "Read this link" makes ONE request (/api/link) and puts the text in the box;
// no tick is asked for it; nothing goes to /api/v2/check until the visitor, having seen the text, ticks and presses "Check my fit", and then the body holds the TEXT, not the link.
test("V2L-4: a link in the ad box is read into text first; 'Check my fit' sends the text the visitor saw", async ({ page, api }) => {
  const report = await liveReport();
  const link = "https://careers.example.org/jobs/line-cook";
  api.answer("/api/link", () => ({ json: { text: LIVE_AD, via: "page" } }));
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(link);
  await expect(page.getByText(LINK_READ_PRIVACY)).toBeVisible();
  await expect(page.getByRole("button", { name: L.LIVE_CHECK })).toBeDisabled();
  expect(api.calls).toEqual([]);

  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(page.getByLabel(L.LIVE_AD_LABEL)).toHaveValue(LIVE_AD);
  await expect(page.getByText(LINK_TEXT_READ)).toBeVisible();
  expect(api.calls.map((c) => c.path)).toEqual(["/api/link"]);
  expect(api.of("/api/link")[0].body).toEqual({ url: link });

  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toHaveText("Long shot");
  expect(api.of("/api/v2/check")).toHaveLength(1);
  expect(api.of("/api/v2/check")[0].body).toEqual({ lines: LIVE_LINES, adText: LIVE_AD });
});
