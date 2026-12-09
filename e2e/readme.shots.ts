import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import * as L from "../lib/v2/live/wording";
import { conditionReport, LIVE_AD, LIVE_CV } from "./v2liveMaterial";
import { expect, test, type FakeApi } from "./support";

// CR-71: the pictures of the README, all from the built site with version 2 on: invented person, CV and ad. The AI service is a stand-in (the report is made by the real pipeline from invented answers,
// e2e/v2liveMaterial.ts); a call to /api that has no stand-in fails the run (e2e/support.ts). Run with `npm run readme:shots`; look at the pictures before committing them.

const DIR = join("docs", "img");

// One screen as a visitor has it: from the top, nothing focused, no pointer over it.
async function picture(page: Page, name: string) {
  mkdirSync(DIR, { recursive: true });
  await page.mouse.move(0, 0);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: join(DIR, `${name}.png`) });
}

async function check(page: Page, api: FakeApi) {
  const report = await conditionReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(`${LIVE_AD} Remote, from anywhere.`);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
}

test("the first screen", async ({ page, api }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: L.LIVE_HERO_TITLE, level: 1 })).toBeVisible();
  await picture(page, "v2-first-screen");
  expect(api.calls).toEqual([]);
});

test("a result with met, partly, missing and a condition of the job", async ({ page, api }) => {
  await page.setViewportSize({ width: 1280, height: 1230 }); // tall enough for the whole result
  await check(page, api);
  for (const words of [L.LIVE_STATUS.met, L.LIVE_STATUS.partly, L.LIVE_STATUS.missing, L.LIVE_CONDITIONS_TITLE]) await expect(page.getByText(words, { exact: true }).first()).toBeVisible();
  await picture(page, "v2-result");
});

test("the result on a phone", async ({ page, api }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await check(page, api);
  await picture(page, "v2-phone");
});

// CR-77: the one picture of the README: the demo (ten invented ads, already checked) at 1280 by 1150, the first ad open. A JPEG, so that it stays well under 300 KB. Nothing is typed and nothing is sent.
test("the demo, its first ad open", async ({ page, api }) => {
  await page.setViewportSize({ width: 1280, height: 1150 }); // tall enough for the counts and the first requirements with their CV lines
  await page.goto("/demo");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("button.demo-row")).toHaveCount(10);
  await page.locator("button.demo-row").first().click();
  await expect(page.locator("#verdict-headline")).toBeInViewport({ ratio: 1 });
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  mkdirSync(DIR, { recursive: true });
  await page.screenshot({ path: join(DIR, "demo.jpg"), type: "jpeg", quality: 82 });
  expect(api.calls).toEqual([]);
});

// CR-79: the picture a chat shows when the link is pasted (public/share.jpg, 1200 by 630): the demo with its first ad open, from the built site, invented data. Run once, look, commit.
test("the sharing picture", async ({ page, api }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto("/demo");
  await page.waitForLoadState("networkidle");
  await page.locator("button.demo-row").first().click();
  await expect(page.locator("#verdict-headline")).toBeInViewport({ ratio: 1 });
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.screenshot({ path: join("public", "share.jpg"), type: "jpeg", quality: 80 });
  expect(api.calls).toEqual([]);
});
