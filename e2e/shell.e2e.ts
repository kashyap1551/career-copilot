import type { Page } from "@playwright/test";
import { CHECK_BUTTON } from "../lib/cv/checkWording";
import { STEP_AD, STEP_CV, STEP_PROFILE, STEP_REPORT, THEME_DARK, THEME_LIGHT, THEME_SYSTEM, TOP_DEMO } from "../lib/shell/wording";
import { adAnswer, cvAnswer } from "./material";
import { adBox, pasteAndReadAd, pasteAndSendCv } from "./steps";
import { expect, test } from "./support";

// ST-8: the page shell, measured. The colours are those of app/globals.css: the light page #f5f4f1 = rgb(245, 244, 241), the dark page
// #151412 = rgb(21, 20, 18). Every test sets the system's colour scheme itself where it matters, so it holds in the light and the dark projects.

const LIGHT = "rgb(245, 244, 241)";
const DARK = "rgb(21, 20, 18)";
const KEY = "career-copilot.theme";
const phone = (page: Page) => page.viewportSize()!.width < 500;
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const kept = (page: Page) => page.evaluate((k) => window.localStorage.getItem(k), KEY);
const names = (page: Page) => page.evaluate(() => Object.keys(window.localStorage));
const choice = (page: Page, word: string) => page.getByRole("button", { name: word, exact: true });
const current = (page: Page) => page.locator(".steps li[aria-current=step]");
const bar = (page: Page) => page.locator(".topbar");

test("S1: a slim bar stays at the top, with the name, the demo, privacy and the three theme buttons", async ({ page }) => {
  await page.goto("/");
  await expect(bar(page).getByText("Career Co-pilot")).toBeVisible();
  await expect(bar(page).getByRole("link", { name: TOP_DEMO, exact: true })).toBeVisible();
  await expect(bar(page).getByRole("link", { name: "Privacy", exact: true })).toBeVisible();
  for (const word of [THEME_LIGHT, THEME_DARK, THEME_SYSTEM]) await expect(choice(page, word)).toHaveAttribute("aria-pressed", String(word === THEME_SYSTEM));
  expect((await bar(page).boundingBox())!.height).toBeLessThanOrEqual(phone(page) ? 104 : 56);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect((await bar(page).boundingBox())!.y).toBe(0);
});

test("S2: the demo button of the hero is the primary one", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const demo = page.locator("main > header").getByRole("link", { name: "Try a demo with invented data" });
  expect(await demo.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(15, 118, 110)");
});

test("S3: with nothing chosen the colours follow the system, and nothing is written", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  expect(await background(page)).toBe(DARK);
  await page.emulateMedia({ colorScheme: "light" });
  expect(await background(page)).toBe(LIGHT);
  expect(await names(page)).toEqual([]);
});

test("S4: Dark and Light are kept over a reload and win over the system; System removes the choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await choice(page, THEME_DARK).click();
  expect([await background(page), await kept(page)]).toEqual([DARK, "dark"]);
  await page.reload();
  await expect(choice(page, THEME_DARK)).toHaveAttribute("aria-pressed", "true");
  expect(await background(page)).toBe(DARK);
  await page.emulateMedia({ colorScheme: "dark" });
  await choice(page, THEME_LIGHT).click();
  expect([await background(page), await kept(page)]).toEqual([LIGHT, "light"]);
  await choice(page, THEME_SYSTEM).click();
  expect([await background(page), await names(page)]).toEqual([DARK, []]);
});

test("S5: 'Yes, delete everything' removes the theme choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await choice(page, THEME_DARK).click();
  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(choice(page, THEME_SYSTEM)).toHaveAttribute("aria-pressed", "true");
  expect([await background(page), await names(page)]).toEqual([LIGHT, []]);
});

test("S6: a browser that refuses to store anything still changes the colours", async ({ page, context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get: () => { throw new Error("blocked"); } });
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await choice(page, THEME_DARK).click();
  expect(await background(page)).toBe(DARK);
  await expect(choice(page, THEME_DARK)).toHaveAttribute("aria-pressed", "true");
});

test("S7: the demo has no top bar and writes nothing; a kept choice is still used there", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
  expect(await names(page)).toEqual([]);
  await page.goto("/");
  await choice(page, THEME_DARK).click();
  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  expect(await background(page)).toBe(DARK);
});

test("S8: the progress strip marks the step the person is on and links to the sections that are there", async ({ page, api }) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  const strip = page.locator(".steps");
  const links = () => strip.getByRole("link").allInnerTexts();
  await expect(current(page)).toHaveText(STEP_CV);
  expect(await links()).toEqual([STEP_CV, STEP_AD]);
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await expect(current(page)).toHaveText(STEP_PROFILE);
  expect(await links()).toEqual([STEP_CV, STEP_PROFILE, STEP_AD]);
  await adBox(page).fill("x");
  await expect(current(page)).toHaveText(STEP_AD);
  await pasteAndReadAd(page);
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  await expect(current(page)).toHaveText(STEP_REPORT);
  expect(await links()).toEqual([STEP_CV, STEP_PROFILE, STEP_AD, STEP_REPORT]);
  await strip.getByRole("link", { name: STEP_REPORT }).click();
  await expect(page).toHaveURL(/#report$/);
  const [under, top] = [(await bar(page).boundingBox())!.height, (await page.locator("#report").boundingBox())!.y];
  expect(top).toBeGreaterThanOrEqual(under);
  expect(top).toBeLessThan(page.viewportSize()!.height / 2);
});

test("S9: on a wide screen the requirements stand left of the notes and the check button; on the phone everything is one column", async ({ page, api }) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page);
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  const row = (await page.locator(".report li", { hasText: "You write SQL queries." }).first().boundingBox())!;
  const check = (await page.getByRole("button", { name: new RegExp(`^${CHECK_BUTTON(1).split(" ")[0]} \\d+ requirement`) }).boundingBox())!;
  if (phone(page)) expect(check.y).toBeGreaterThan(row.y + row.height);
  else expect(check.x).toBeGreaterThan(row.x + row.width);
});
