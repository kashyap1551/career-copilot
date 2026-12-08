import { mkdirSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page, TestInfo } from "@playwright/test";
import { DEMO_BULLETS_LABEL, DEMO_NO_PREPARED_BULLETS } from "../lib/demo/messages";
import { BULLETS_TICK_NEEDED, LINK_PRIVACY_NOTICE } from "../lib/privacy/messages";
import { BULLETS_BUTTON_CLOSE, BULLETS_BUTTON_OPEN, BULLETS_COPY, BULLETS_INTRO, BULLETS_TITLE, bulletsNotice, REPORT_COPIED, sourceLine, sourceLineOnly } from "../lib/saved/messages";
import { bulletsShort } from "../lib/shell/launchWording";
import { adAnswer, cvAnswer } from "./material";
import { openFullReport, pasteAndReadAd, pasteAndSendCv, tick } from "./steps";
import { expect, goodLayout, scan, snap, test } from "./support";

// CR-12: the CV bullets block on the whole page, on desktop and phone, light and dark, with every /api call answered here (no AI). Invented material
// (e2e/material.ts). Worked out by hand BEFORE the run: the person keeps SQL (written in CV line 4, ticked at the start); "Wound care" comes from the wording and
// stays unticked; the ad asks for both. So exactly ONE pair is sent: the ad's "You write SQL queries." with CV line 4. The faked bullet "Wrote SQL queries" is
// the start of that line, in its order, so the page's own checks keep it and show the whole line under it.
// Review pictures: e2e/screenshots/review-crops/cr12/ (not committed).

const LINE = "Wrote SQL queries for the weekly report";
const BULLET = "Wrote SQL queries";
const BUSY = "The AI service is busy right now. Please try again in a minute.";
const written = { json: { bullets: [{ pair: 1, text: BULLET }], asked: 1, dropped: [] } };
const SENT = { pairs: [{ id: 1, requirement: "You write SQL queries.", line: LINE }] };

const schemeOf = (info: TestInfo) => (info.project.name.endsWith("-dark") ? "dark" : "light");
const CARD = { light: "rgb(255, 255, 255)", dark: "rgb(23, 24, 29)" }; // CR-65: --surface-raised, dark #17181d
const ACCENT = { light: "rgb(15, 118, 110)", dark: "rgb(92, 203, 189)" }; // CR-65: the family's Career accent, dark #5ccbbd
const background = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);

const block = (page: Page) => page.locator(".bullets-block");
const writeButton = (page: Page) => page.getByRole("button", { name: BULLETS_BUTTON_OPEN });
const card = (page: Page) => page.getByRole("region", { name: BULLETS_TITLE, exact: true });

async function picture(page: Page, info: TestInfo, name: string) {
  const dir = join("e2e", "screenshots", "review-crops", "cr12");
  mkdirSync(dir, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  const b = (await block(page).boundingBox())!;
  await page.screenshot({ path: join(dir, `${info.project.name}-${name}.png`), fullPage: true, clip: b });
}

// Not a stored count: the demo's bullets block allows nothing serious or critical.
async function noSerious(page: Page, info: TestInfo, name: string) {
  const result = await new AxeBuilder({ page }).analyze();
  const bad = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  console.log(`axe | ${info.project.name} | ${name} | ${bad.map((v) => `${v.impact} ${v.id} x${v.nodes.length}`).join(", ") || "0 serious, 0 critical"}`);
  expect(bad.map((v) => v.id), name).toEqual([]);
}

async function demoPicture(page: Page, info: TestInfo, name: string) {
  const dir = join("e2e", "screenshots", "review-crops", "cr23");
  mkdirSync(dir, { recursive: true });
  const b = (await block(page).boundingBox())!;
  await page.screenshot({ path: join(dir, `${info.project.name}-${name}.png`), fullPage: true, clip: b });
}

async function toReport(page: Page) {
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page);
  await expect(page.getByText(/^Fit: /)).toBeVisible();
  await openFullReport(page);
}

test("BB1: closed, tick needed, written, copied, hidden, and an error answer", async ({ page, context, api, guard }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  guard.expectStatus(429);
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  api.answer("/api/bullets", (_, n) => (n === 1 ? written : { status: 429, json: { error: BUSY } }));
  await toReport(page);

  // closed: the notice, its link and a primary button; nothing sent
  await expect(writeButton(page)).toHaveAttribute("aria-expanded", "false");
  await expect(block(page).getByText(bulletsShort(5))).toBeVisible(); // CR-31: the full notice is under Details
  await expect(block(page).getByText(bulletsNotice(5))).toBeHidden();
  const link = block(page).getByRole("link", { name: LINK_PRIVACY_NOTICE });
  await expect(link).toHaveAttribute("href", "/privacy");
  await expect(link).toHaveAttribute("target", "_blank");
  expect(await background(writeButton(page))).toBe(ACCENT[schemeOf(info)]);
  await expect(card(page)).toHaveCount(0);
  await snap(page, info, "16-bullets-closed");
  await scan(page, info, "16-bullets-closed");
  await picture(page, info, "closed");

  // the tick: without it the press sends nothing and says what to do
  await tick(page).uncheck();
  await writeButton(page).click();
  await expect(page.getByText(BULLETS_TICK_NEEDED)).toBeVisible();
  expect(api.of("/api/bullets")).toHaveLength(0);
  await snap(page, info, "17-bullets-tick");
  await scan(page, info, "17-bullets-tick");
  await picture(page, info, "tick");

  // with the tick: one call, and the bullet with the CV line it came from
  await tick(page).check();
  await writeButton(page).click();
  await expect(card(page).getByRole("heading", { level: 2, name: BULLETS_TITLE })).toBeVisible();
  await expect(card(page).getByText(BULLETS_INTRO)).toBeVisible();
  await expect(card(page).getByRole("listitem")).toHaveText([`${BULLET}${sourceLine(4, LINE)}`]);
  await expect(page.getByText(BULLETS_TICK_NEEDED)).toHaveCount(0);
  expect(api.of("/api/bullets").map((c) => c.body)).toEqual([SENT]);
  const hide = page.getByRole("button", { name: BULLETS_BUTTON_CLOSE });
  await expect(hide).toHaveAttribute("aria-expanded", "true");
  expect(await background(card(page))).toBe(CARD[schemeOf(info)]);
  await snap(page, info, "18-bullets-shown");
  await scan(page, info, "18-bullets-shown");
  await picture(page, info, "shown");

  await card(page).getByRole("button", { name: BULLETS_COPY }).click();
  await expect(card(page).getByRole("status")).toHaveText(REPORT_COPIED);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`- ${BULLET}`);
  await goodLayout(page, "bullets copied");

  // hide: closed again, and nothing is sent by it
  await hide.click();
  await expect(card(page)).toHaveCount(0);
  await expect(writeButton(page)).toHaveAttribute("aria-expanded", "false");
  expect(api.of("/api/bullets")).toHaveLength(1);

  // an error answer: the server's own sentence, the block stays usable, and nothing is tried again by itself
  await writeButton(page).click();
  await expect(page.getByText(BUSY)).toBeVisible();
  await expect(writeButton(page)).toBeEnabled();
  await expect(card(page)).toHaveCount(0);
  expect(api.of("/api/bullets")).toHaveLength(2);
  await snap(page, info, "19-bullets-error");
  await scan(page, info, "19-bullets-error");
  await picture(page, info, "error");
});

test("BB2: 'Yes, delete everything' takes the bullets off the screen and the tick with them", async ({ page, api }) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  api.answer("/api/bullets", () => written);
  await toReport(page);
  await writeButton(page).click();
  await expect(card(page)).toBeVisible();
  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(card(page)).toHaveCount(0);
  await expect(tick(page)).not.toBeChecked();
  await writeButton(page).click();
  await expect(page.getByText(BULLETS_TICK_NEEDED)).toBeVisible();
  expect(api.of("/api/bullets")).toHaveLength(1);
});

// CR-23: by hand from the owner's run of 2026-12-05 (lib/demo/preparedBullets.json) less its three fragments: the first ad has three bullets, each equal to
// the start of or the whole of its CV line (3, 4, 5); "Revenue Analyst" lost both of its bullets.
const DEMO_FIRST = [`Wrote SQL queries${sourceLine(3, "Wrote SQL queries to reconcile order data")}`, `Built monthly dashboards in Tableau${sourceLineOnly(4)}`, `Kept the weekly sales sheet in Excel${sourceLineOnly(5)}`];

async function openDemoAd(page: Page, title: string) {
  await page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Open" }).click();
  await openFullReport(page);
  await expect(page.getByRole("heading", { level: 2, name: new RegExp(`^${title},`) })).toBeVisible();
}

test("BB3: the demo shows only prepared bullets, with no button that writes", async ({ page, api }, info) => {
  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));

  await openDemoAd(page, "Insight Analyst");
  await expect(card(page).getByText(DEMO_BULLETS_LABEL)).toBeVisible();
  await expect(card(page).getByRole("listitem")).toHaveText(DEMO_FIRST);
  await expect(writeButton(page)).toHaveCount(0);
  await expect(block(page).getByRole("button")).toHaveText([BULLETS_COPY]);
  await expect(block(page).getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByText(bulletsNotice(5))).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await goodLayout(page, "demo bullets");
  await noSerious(page, info, "demo-bullets-shown");
  await demoPicture(page, info, "insight-analyst");

  await openDemoAd(page, "Revenue Analyst");
  await expect(block(page)).toHaveText(DEMO_NO_PREPARED_BULLETS);
  await expect(block(page).getByRole("button")).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await goodLayout(page, "demo no prepared bullets");
  await noSerious(page, info, "demo-bullets-none");
  await demoPicture(page, info, "revenue-analyst");

  expect([api.calls, asked]).toEqual([[], []]);
});
