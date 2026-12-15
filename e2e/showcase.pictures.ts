import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./support";

// SHOWCASE-1: the three showcase pictures (docs/pictures/showcase/), from the built site with invented demo data. Nothing is typed, no access code, no AI and no request to /api (a call with no
// stand-in fails the run, e2e/support.ts). Run with `npm run showcase:pictures`; look at the pictures before committing them.
//   desktop-hero, phone   the demo with its first ad open, the switches as they are live (version 2 only)
//   desktop-new           the Market view's demo, which needs MARKET_ENABLED (the second run of the command)

const DIR = join("docs", "pictures", "showcase");
const WITH_MARKET = process.env.SHOWCASE_MARKET === "yes";

async function picture(page: Page, name: string) {
  mkdirSync(DIR, { recursive: true });
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.screenshot({ path: join(DIR, `${name}.png`) });
}

// A picture ends at the bottom of a whole row, not through the middle of one: scroll down by what is left of that row, plus a little air.
async function endAfter(page: Page, row: Locator, air = 12) {
  const height = page.viewportSize()!.height;
  const box = (await row.boundingBox())!;
  const by = Math.round(box.y + box.height + air - height);
  if (by <= 0) return;
  // whatever scrolls: the page itself, or the panel the row sits in (the demo on a phone)
  await row.evaluate((el, y) => {
    let box: Element | null = el.parentElement;
    while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
    (box ?? document.scrollingElement!).scrollBy({ top: y, behavior: "instant" });
  }, by);
}

async function demoFirstAd(page: Page) {
  await page.goto("/demo");
  await page.waitForLoadState("networkidle");
  await page.locator("button.demo-row").first().click();
  await expect(page.locator("#verdict-headline")).toBeInViewport({ ratio: 1 });
}

test.describe("the main screen on a computer", () => {
  test.skip(WITH_MARKET);
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  test("desktop-hero", async ({ page, api }) => {
    await demoFirstAd(page);
    await picture(page, "desktop-hero");
    expect(api.calls).toEqual([]);
  });
});

test.describe("the main screen on a phone", () => {
  test.skip(WITH_MARKET);
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  test("phone", async ({ page, api }) => {
    await demoFirstAd(page);
    await endAfter(page, page.locator("li.live-row:visible").first(), 1); // the first requirement with its CV line; with more air the headline at the top would be sliced
    await picture(page, "phone");
    expect(api.calls).toEqual([]);
  });
});

test.describe("the Market view's demo", () => {
  test.skip(!WITH_MARKET);
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  test("desktop-new", async ({ page, api }) => {
    await page.goto("/v2/market/demo");
    await expect(page.getByTestId("market-skill-list")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await endAfter(page, page.getByTestId("market-skill-list").locator("li").nth(5));
    await picture(page, "desktop-new");
    expect(api.calls).toEqual([]);
  });
});
