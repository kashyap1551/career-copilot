import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Locator, Page, TestInfo } from "@playwright/test";
import { darkBlocks, tokensOf } from "../scripts/contrast";
import { adAnswer, cvAnswer } from "./material";
import { openFullReport, pasteAndReadAd, pasteAndSendCv } from "./steps";
import { expect, test } from "./support";

// ST-6a: pictures to look at, at REAL size (nothing shrunk), written to e2e/screenshots/review-crops/<desktop|phone>/ (git-ignored). Not a test of
// the page: AI answers are faked as in the browser tests.
// ST-7b: the four pictures to send are written to review-crops/send/ as well: desktop-top, desktop-confirm, desktop-report and phone-all (the
// three phone pictures side by side).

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
async function between(page: Page, from: Locator, to: Locator, limit: number): Promise<Buffer> {
  await top(page);
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  const x = Math.max(0, Math.min(a.x, b.x) - EDGE);
  const width = Math.min(page.viewportSize()!.width - x, Math.max(a.x + a.width, b.x + b.width) + EDGE - x);
  const y = Math.max(0, a.y - EDGE);
  return page.screenshot({ fullPage: true, clip: { x, y, width, height: Math.min(b.y + b.height + EDGE - y, limit) } });
}

const send = (name: string) => {
  const path = join("e2e", "screenshots", "review-crops", "send", `${name}.png`);
  console.log(resolve(path));
  return path;
};

// Three phone pictures side by side, at their real 390px, 24px apart, on the page's own background colour.
async function sideBySide(browser: Browser, pictures: Buffer[], path: string) {
  const css = readFileSync("app/globals.css", "utf8");
  const background = (process.env.E2E_SCHEME === "dark" ? darkBlocks(css).chosen : tokensOf(css)).bg; // ST-8: the dark pictures on the dark page colour
  const context = await browser.newContext({ viewport: { width: 3 * 390 + 2 * 24, height: 844 } });
  const page = await context.newPage();
  const images = pictures.map((p) => `<img src="data:image/png;base64,${p.toString("base64")}" alt="">`).join("");
  await page.setContent(`<!doctype html><style>body{margin:0;background:${background};display:flex;gap:24px;align-items:flex-start}img{display:block;width:390px;height:auto}</style>${images}`, { waitUntil: "load" });
  await page.screenshot({ path, fullPage: true });
  await context.close();
}

const card = (page: Page, heading: string) => page.locator("section", { has: page.getByRole("heading", { name: heading, exact: true }) }).last();

test("the review pictures", async ({ page, api, browser }, info) => {
  const desktop = info.project.name === "desktop";
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your CV" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete everything saved on this device" })).toBeVisible();
  const start = await page.screenshot({ path: file(info, "01-start-top"), clip: { x: 0, y: 0, width: page.viewportSize()!.width, height: desktop ? 900 : 844 } });

  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  const confirm = await between(page, card(page, "Your CV"), card(page, "Confirm your profile"), desktop ? 1800 : 1400);

  await pasteAndReadAd(page);
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  await openFullReport(page);
  const report = card(page, "Boat shed helper, Imaginary Harbour Ltd");
  const reportPicture = await between(page, report, report, desktop ? 100_000 : 1600);
  writeFileSync(file(info, "08-report"), reportPicture);

  if (desktop) {
    writeFileSync(file(info, "03-confirm-top"), confirm);
    writeFileSync(send("desktop-top"), start);
    writeFileSync(send("desktop-confirm"), confirm);
    writeFileSync(send("desktop-report"), reportPicture);
  } else {
    await sideBySide(browser, [start, confirm, reportPicture], send("phone-all"));
  }
});
