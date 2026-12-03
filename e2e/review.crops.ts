import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Locator, Page, TestInfo } from "@playwright/test";
import { adAnswer, cvAnswer } from "./material";
import { pasteAndReadAd, pasteAndSendCv } from "./steps";
import { expect, test } from "./support";

// ST-6a: pictures to look at, at REAL size (nothing shrunk), written to e2e/screenshots/review-crops/<desktop|phone>/ (git-ignored). Not a test of
// the page: AI answers are faked as in the browser tests.

const EDGE = 16; // a little of the page around a card
const top = (page: Page) => page.evaluate(() => window.scrollTo(0, 0));

function file(info: TestInfo, name: string) {
  const dir = join("e2e", "screenshots", "review-crops", info.project.name);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${name}.png`);
  console.log(resolve(path));
  return path;
}

// From the top edge of `from` to the bottom edge of `to` (both cards), at most `limit` pixels.
async function between(page: Page, info: TestInfo, name: string, from: Locator, to: Locator, limit: number) {
  await top(page);
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  const x = Math.max(0, Math.min(a.x, b.x) - EDGE);
  const width = Math.min(page.viewportSize()!.width - x, Math.max(a.x + a.width, b.x + b.width) + EDGE - x);
  const y = Math.max(0, a.y - EDGE);
  await page.screenshot({ path: file(info, name), fullPage: true, clip: { x, y, width, height: Math.min(b.y + b.height + EDGE - y, limit) } });
}

const card = (page: Page, heading: string) => page.locator("section", { has: page.getByRole("heading", { name: heading, exact: true }) }).last();

test("the review pictures", async ({ page, api }, info) => {
  const desktop = info.project.name === "desktop";
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your CV" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete everything saved on this device" })).toBeVisible();
  await page.screenshot({ path: file(info, "01-start-top"), clip: { x: 0, y: 0, width: page.viewportSize()!.width, height: desktop ? 900 : 844 } });

  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  if (desktop) await between(page, info, "03-confirm-top", card(page, "Your CV"), card(page, "Confirm your profile"), 1800);

  await pasteAndReadAd(page);
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  const report = card(page, "Boat shed helper, Imaginary Harbour Ltd");
  await between(page, info, "08-report", report, report, desktop ? 100_000 : 1600);
});
