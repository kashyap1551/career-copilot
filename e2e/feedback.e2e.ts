import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { FEEDBACK_HREF, LINK_FEEDBACK } from "../lib/shell/feedback";
import { expect, scan, snap, test } from "./support";

// CR-42 (docs/rounds/CR-42.md part B): the "Send feedback" link in the footer of every page, on the home page, the demo and /privacy. In every project: the phone (390 px) and the desktop,
// light and dark. The link is shown, is a plain email link (nothing is fetched, no new tab), is reached with the Tab key alone, and the accessibility scan passes
// (its stored count may only go down). The pictures of the footer go to screenshots/cr-42/, which is not committed.

const link = (page: Page) => page.getByRole("link", { name: LINK_FEEDBACK, exact: true });

async function tabToIt(page: Page) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.href?.startsWith("mailto:") ?? false)) return i + 1;
  }
  throw new Error("the Tab key never reached the feedback link");
}

const pages = [
  { path: "/", state: "40-feedback-home", picture: "home" },
  { path: "/demo", state: "41-feedback-demo", picture: "demo" },
  { path: "/privacy", state: "42-feedback-privacy", picture: "privacy" },
];

for (const p of pages) {
  test(`FB-${p.picture}: the footer's "Send feedback" link is shown, is an email link, is reached by keyboard, and passes the accessibility scan`, async ({ page, api }, info) => {
    await page.goto(p.path);
    await page.waitForLoadState("networkidle");
    const feedback = link(page);
    await expect(feedback).toHaveCount(1);
    await expect(page.locator("footer", { has: feedback })).toBeVisible();
    await expect(feedback).toHaveAttribute("href", FEEDBACK_HREF);
    await expect(feedback).not.toHaveAttribute("target", /.+/);
    await feedback.scrollIntoViewIfNeeded();
    await expect(feedback).toBeVisible();

    const view = page.viewportSize()!;
    const box = (await feedback.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(view.width);
    expect(box.height).toBeGreaterThanOrEqual(24);

    await page.evaluate(() => window.scrollTo(0, 0));
    await tabToIt(page);
    await expect(feedback).toBeFocused();
    expect(await feedback.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
    const focused = (await feedback.boundingBox())!;
    expect(focused.y).toBeGreaterThanOrEqual(0);
    expect(focused.y + focused.height).toBeLessThanOrEqual(view.height + 1); // a pixel of rounding: the footer is the last thing on the page, so the key brings it to the very edge

    const dir = join("screenshots", "cr-42");
    mkdirSync(dir, { recursive: true });
    await page.locator("footer", { has: feedback }).screenshot({ path: join(dir, `${info.project.name}-${p.picture}.png`) });
    await snap(page, info, p.state);
    await scan(page, info, p.state);
    expect(api.calls).toEqual([]);
  });
}
