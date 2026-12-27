import type { Locator, Page } from "@playwright/test";
import { DELETE_ALL_DONE, TAB_ONLY_CONFIRM, TAB_ONLY_DONE } from "../app/deleteAll";
import { STEP_AD, STEP_CV, STEP_PROFILE, STEP_REPORT, THEME_DARK, THEME_LIGHT, THEME_NAME, THEME_REMOVED_TOO, THEME_SYSTEM, TOP_DEMO } from "../lib/shell/wording";
import { adAnswer, cvAnswer, MANY_AD, MANY_LINES, manyAdAnswer } from "./material";
import { adBox, openFullReport, pasteAndReadAd, pasteAndSendCv } from "./steps";
import { expect, goodLayout, test } from "./support";

// ST-8: the page shell, measured. The colours are those of app/globals.css (CR-65: the family's canvas): the light page #f3f4f6 = rgb(243, 244, 246), the dark page
// #0a0b0d = rgb(10, 11, 13). Every test sets the system's colour scheme itself where it matters, so it holds in the light and the dark projects.

const LIGHT = "rgb(243, 244, 246)";
const DARK = "rgb(10, 11, 13)";
const KEY = "career-copilot.theme";
const phone = (page: Page) => page.viewportSize()!.width < 500;
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const kept = (page: Page) => page.evaluate((k) => window.localStorage.getItem(k), KEY);
const names = (page: Page) => page.evaluate(() => Object.keys(window.localStorage));
const choice = (page: Page, word: string) => page.getByRole("button", { name: word, exact: true });
// ST-8b (hand-updated with the owner's approval): below 480px the three buttons are one control, a native choice list named "Colour theme".
const picker = (page: Page) => page.getByRole("combobox", { name: THEME_NAME });
async function pick(page: Page, word: string) {
  if (phone(page)) await picker(page).selectOption({ label: word });
  else await choice(page, word).click();
}
async function shows(page: Page, word: string) {
  if (phone(page)) await expect(picker(page)).toHaveValue(word.toLowerCase());
  else await expect(choice(page, word)).toHaveAttribute("aria-pressed", "true");
}
const current = (page: Page) => page.locator(".steps li[aria-current=step]");
const bar = (page: Page) => page.locator(".topbar");

async function checkIsBelow(page: Page, firstQuote: string, lastQuote: string) {
  const report = page.locator(".report");
  const box = async (l: Locator) => (await l.boundingBox())!;
  const row = await box(report.locator("li", { hasText: firstQuote }).first());
  const last = await box(report.locator("li", { hasText: lastQuote }).first());
  const note = await box(report.getByText(/^Evidence for each skill/));
  const skillList = await box(report.getByText(/not in our skill list yet, so we could not judge/).first());
  const notice = await box(report.locator(".check-box .notice")); // CR-31: the short line, Details and the link
  const check = await box(report.getByRole("button", { name: /against my CV lines$/ }));
  const notJudged = await box(report.getByText("Not judged:", { exact: true }));
  if (phone(page)) {
    expect(note.y + note.height).toBeLessThan(row.y);
    expect(notice.y).toBeGreaterThan(last.y + last.height);
    expect(check.y).toBeGreaterThan(notice.y + notice.height);
  } else {
    for (const side of [note, skillList]) expect(side.x).toBeGreaterThan(row.x + row.width);
    expect(notice.y).toBeGreaterThan(last.y + last.height);
    expect(Math.abs(notice.x - row.x)).toBeLessThanOrEqual(1);
    expect(check.y).toBeGreaterThan(last.y + last.height);
    expect(check.x).toBeGreaterThan(notice.x + notice.width);
  }
  expect(notJudged.y).toBeGreaterThan(check.y + check.height);
  expect(Math.abs(notJudged.x - row.x)).toBeLessThanOrEqual(1);
}

test("S1: a slim bar of one row stays at the top, with the name, the demo, privacy and the theme choice (three buttons, or one control on a phone)", async ({ page }) => {
  await page.goto("/");
  await expect(bar(page).getByText("Career Co-pilot")).toBeVisible();
  await expect(bar(page).getByRole("link", { name: TOP_DEMO, exact: true })).toBeVisible();
  await expect(bar(page).getByRole("link", { name: "Privacy", exact: true })).toBeVisible();
  const words = [THEME_LIGHT, THEME_DARK, THEME_SYSTEM];
  if (phone(page)) {
    await shows(page, THEME_SYSTEM);
    expect(await picker(page).locator("option").allTextContents()).toEqual(words);
    for (const word of words) await expect(choice(page, word)).toHaveCount(0);
  } else {
    await expect(picker(page)).toHaveCount(0);
    for (const word of words) await expect(choice(page, word)).toHaveAttribute("aria-pressed", String(word === THEME_SYSTEM));
  }
  expect((await bar(page).boundingBox())!.height).toBeLessThanOrEqual(56);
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
  await pick(page, THEME_DARK);
  expect([await background(page), await kept(page)]).toEqual([DARK, "dark"]);
  await page.reload();
  await shows(page, THEME_DARK);
  expect(await background(page)).toBe(DARK);
  await page.emulateMedia({ colorScheme: "dark" });
  await pick(page, THEME_LIGHT);
  expect([await background(page), await kept(page)]).toEqual([LIGHT, "light"]);
  await pick(page, THEME_SYSTEM);
  expect([await background(page), await names(page)]).toEqual([DARK, []]);
});

test("S5: 'Yes, delete everything' removes the theme choice", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await pick(page, THEME_DARK);
  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await shows(page, THEME_SYSTEM);
  expect([await background(page), await names(page)]).toEqual([LIGHT, []]);
});

test("S6: a browser that refuses to store anything still changes the colours", async ({ page, context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get: () => { throw new Error("blocked"); } });
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await pick(page, THEME_DARK);
  expect(await background(page)).toBe(DARK);
  await shows(page, THEME_DARK);
});

test("S7: the demo has no top bar and writes nothing; a kept choice is still used there", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
  expect(await names(page)).toEqual([]);
  await page.goto("/");
  await pick(page, THEME_DARK);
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

// ST-8b (hand-updated with the owner's approval): the check's notice and button left the right column for a block below both columns.
test("S9: on a wide screen only the evidence note and the skill-list box stand right of the requirements; the check is below both; on the phone everything is one column", async ({ page, api }) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page);
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  await openFullReport(page);
  await checkIsBelow(page, "You write SQL queries.", "You can care for wounds.");
});

// ST-8b: no flash on reload. Every script FILE is answered empty, so the page's own code never runs: what is seen at the first check after load can
// only come from the small script in the page head.
test("S10: a kept choice that differs from the system is there before the page's own code runs", async ({ page, context }) => {
  await context.route("**/_next/static/**/*.js", (route) => route.fulfill({ contentType: "application/javascript", body: "" }));
  await context.addInitScript((k) => window.localStorage.setItem(k, "light"), KEY);
  await page.emulateMedia({ colorScheme: "dark" });
  const response = await page.goto("/");
  expect(await background(page)).toBe(LIGHT);
  expect(response!.headers()["content-security-policy"]).toContain("script-src 'self' 'unsafe-inline'"); // CR-132 (finding F34, the night plan's security bar): there is a policy now, and it lets this script run
});

test("S12: with nothing kept, an unknown value or blocked storage, the head script leaves the system's colours", async ({ page, context }) => {
  await context.route("**/_next/static/**/*.js", (route) => route.fulfill({ contentType: "application/javascript", body: "" }));
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  expect(await background(page)).toBe(DARK);
  await page.evaluate((k) => window.localStorage.setItem(k, "purple"), KEY);
  await page.reload();
  expect(await background(page)).toBe(DARK);
  await context.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get: () => { throw new Error("blocked"); } });
  });
  await page.reload();
  expect(await background(page)).toBe(DARK);
});

// ST-8b: the same places with a long report (made-up lines): many rows on the left, then the check, "Not judged" and "Check this yourself" below.
test("S11: a long report keeps the same places, and nothing stands under the requirements on the right only", async ({ page, api }, info) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => manyAdAnswer());
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await adBox(page).fill(MANY_AD);
  await page.getByRole("button", { name: "Read this ad" }).click();
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  await openFullReport(page);
  await checkIsBelow(page, MANY_LINES[0], MANY_LINES[MANY_LINES.length - 1]);
  await goodLayout(page, `long report ${info.project.name}`);
});

test("S13: on a narrow phone the top bar is one row, and the theme control is at least 44px, named, and shows the focus", async ({ page }) => {
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const whole = (await bar(page).boundingBox())!;
    expect(whole.height, `${width}px`).toBeLessThanOrEqual(56);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    // the two links are never cut; only the name may end in "…" when a wide font leaves no room
    expect(await bar(page).locator(".topbar-link").evaluateAll((links) => links.every((l) => l.scrollWidth <= l.clientWidth)), `${width}px`).toBe(true);
    const control = (await picker(page).boundingBox())!;
    expect(Math.min(control.width, control.height), `${width}px`).toBeGreaterThanOrEqual(44);
    expect(control.x + control.width, `${width}px`).toBeLessThanOrEqual(width);
    const name = (await bar(page).getByText("Career Co-pilot").boundingBox())!;
    expect(Math.abs(name.y + name.height / 2 - (control.y + control.height / 2)), `${width}px`).toBeLessThanOrEqual(2);
  }
  await bar(page).getByRole("link", { name: "Privacy", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(picker(page)).toBeFocused();
  expect(await page.locator(".theme-compact").evaluate((el) => [getComputedStyle(el).outlineStyle, getComputedStyle(el).outlineWidth])).toEqual(["solid", "2px"]);
});

test("S14: the 'delete everything' question and its answer also say that the Light or Dark choice goes", async ({ page }) => {
  await page.goto("/");
  const said = page.getByText(THEME_REMOVED_TOO);
  await expect(said).toHaveCount(0);
  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await expect(page.getByText(`Delete the saved profile, the saved ads, the applications board and everything else saved on this device? ${THEME_REMOVED_TOO}`)).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(said).toHaveCount(0);
  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(page.getByRole("status").filter({ hasText: `${DELETE_ALL_DONE} ${THEME_REMOVED_TOO}` })).toBeVisible();
  await expect(said).toHaveCount(1);
});

test("S15: the same where saving is not available and only the tab is forgotten", async ({ page, context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", { get: () => undefined });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await expect(page.getByText(`${TAB_ONLY_CONFIRM} ${THEME_REMOVED_TOO}`)).toBeVisible();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(page.getByRole("status").filter({ hasText: `${TAB_ONLY_DONE} ${THEME_REMOVED_TOO}` })).toBeVisible();
});
