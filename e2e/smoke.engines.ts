import { HEADING_DEMO, HEADING_LEAVES } from "../lib/privacy/messages";
import * as L from "../lib/v2/live/wording";
import { LIVE_AD, LIVE_CV, liveReport } from "./v2liveMaterial";
import { expect, goodLayout, test } from "./support";
import { DEMO2_CV, DEMO2_TITLE } from "../lib/v2/demo/wording";

// CR-69 C: the main pages on Safari's engine (WebKit) and on Firefox (playwright.engines.config.ts): "/", the steps up to a result with a fake answer, /privacy and /demo, and on WebKit one phone size.
// Not the whole suite: chromium runs that. Each page must draw with no error in the console and keep the layout rules of the other browser tests. No AI and no network: every /api call is answered here.

test("EN-1: '/' draws: the headline, the CV box, the sections", async ({ page, api }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: L.LIVE_HERO_TITLE, level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete everything saved on this device" })).toBeVisible(); // the browser's database opened
  await expect(page.getByRole("heading", { name: L.LIVE_STAYS_TITLE })).toBeAttached();
  await goodLayout(page, "engines-start");
  expect(api.calls).toEqual([]);
});

test("EN-2: CV, ad, the tick, 'Check my fit', the result", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  // wait until the page's script has taken over: text typed before that is cleared when it does (CR-69 report), and WebKit on GitHub's machine once lost the race
  await expect(page.getByRole("button", { name: "Delete everything saved on this device" })).toBeVisible();
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await goodLayout(page, "engines-ad");
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toHaveText("Long shot");
  await expect(page.locator("li.live-row")).toHaveCount(4);
  await goodLayout(page, "engines-result");
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check"]);
});

test("EN-3: /privacy draws, from the first heading to the last", async ({ page, api }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: HEADING_LEAVES })).toBeVisible();
  await expect(page.getByRole("heading", { name: HEADING_DEMO })).toBeVisible();
  await goodLayout(page, "engines-privacy");
  expect(api.calls).toEqual([]);
});

test("EN-4: /demo draws with its invented CV", async ({ page, api }) => {
  await page.goto("/demo");
  await expect(page.getByRole("heading", { level: 1, name: DEMO2_TITLE })).toBeVisible();
  await expect(page.getByText(DEMO2_CV)).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.locator("button.demo-row").nth(4).click(); // CR-73: a click shows that ad's result, on this engine too
  await expect(page.locator("#verdict-headline")).toBeInViewport({ ratio: 1 });
  await goodLayout(page, "engines-demo");
  expect(api.calls).toEqual([]);
});
