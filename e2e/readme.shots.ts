import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { openFullReport } from "./steps";
import { expect, test } from "./support";

// The pictures of the README, all from the demo: invented person, CV and ads, no AI call (a call to /api would fail the run, e2e/support.ts).
// Run with `npm run readme:shots`; look at the pictures before committing them.

const DIR = join("docs", "img");
const AD = "Dashboard Specialist";
const ABOVE = 8; // less above than below: the button that opened the block stands close over it
const BELOW = 24;

// The whole width of the screen, from just above the block to just below it.
async function picture(page: Page, block: Locator, name: string) {
  mkdirSync(DIR, { recursive: true });
  await page.mouse.move(0, 0);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0); // or the bar that stays at the top is drawn across the picture
  });
  const b = (await block.boundingBox())!;
  await page.screenshot({ path: join(DIR, `${name}.png`), fullPage: true, clip: { x: 0, y: b.y - ABOVE, width: 1280, height: b.height + ABOVE + BELOW } });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
});

test("the fit report of one demo ad", async ({ page, api }) => {
  await page.getByRole("listitem").filter({ hasText: AD }).getByRole("button", { name: "Open" }).click();
  await openFullReport(page);
  const report = page.locator("main:visible .report");
  await expect(report).toContainText(AD);
  await picture(page, report, "fit-report");
  expect(api.calls).toEqual([]);
});

test("the roadmap report", async ({ page, api }) => {
  await page.getByRole("button", { name: "Make my roadmap report" }).click();
  await picture(page, page.getByRole("region", { name: "Your roadmap report", exact: true }), "roadmap-report");
  expect(api.calls).toEqual([]);
});

test("the analytics", async ({ page, api }) => {
  await page.getByRole("button", { name: "Show my analytics" }).click();
  await picture(page, page.getByRole("region", { name: "Your analytics", exact: true }), "analytics");
  expect(api.calls).toEqual([]);
});
