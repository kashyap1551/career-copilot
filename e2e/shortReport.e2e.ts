import { mkdirSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page, TestInfo } from "@playwright/test";
import { AD_INFO_LINE, CV_INFO_LINE } from "../lib/privacy/messages";
import * as words from "../lib/shell/launchWording";
import { adAnswer, cvAnswer } from "./material";
import { openFullReport, pasteAndReadAd, pasteAndSendCv, seeFull } from "./steps";
import { expect, goodLayout, scan, snap, storageNames, test } from "./support";

// CR-31: the short report, the short notices, the bundle button and the plans page, on desktop and phone, light and dark, with every /api call answered
// here (no AI). Invented material. Worked out by hand BEFORE the run:
//  - the page's ad (e2e/material.ts) asks for SQL (written in CV line 4, kept) and wound care (not in our skill list, from the wording, not ticked):
//    1 of 1 must-have met, nothing shown as missing, 1 must-have could not be judged.
//  - the demo's person has SQL (CV line 3), Tableau (4) and Excel (5). "Dashboard Specialist" asks Power BI and Tableau (musts) and SQL (nice):
//    1 of 2 must-haves met; met: Tableau (line 4), then SQL (line 3); missing: Power BI.
// Review pictures: e2e/screenshots/review-crops/cr31/ (not committed).

const card = (page: Page) => page.getByRole("region", { name: words.SUMMARY_TITLE, exact: true });
const bundle = (page: Page) => page.getByRole("button", { name: words.BUNDLE_BUTTON, exact: true });
const picks = (page: Page) => card(page).getByRole("listitem");
const details = (page: Page, text: string) => page.locator(".notice", { hasText: text }).getByText(words.DETAILS, { exact: true });

async function picture(page: Page, info: TestInfo, name: string, part?: Locator) {
  const dir = join("e2e", "screenshots", "review-crops", "cr31");
  mkdirSync(dir, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  const clip = part ? (await part.boundingBox())! : undefined;
  await page.screenshot({ path: join(dir, `${info.project.name}-${name}.png`), fullPage: true, ...(clip ? { clip } : {}) });
}

// Not a stored count: nothing serious or critical is allowed.
async function noSerious(page: Page, info: TestInfo, name: string) {
  const result = await new AxeBuilder({ page }).analyze();
  const bad = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  console.log(`axe | ${info.project.name} | ${name} | ${bad.map((v) => `${v.impact} ${v.id} x${v.nodes.length}`).join(", ") || "0 serious, 0 critical"}`);
  expect(bad.map((v) => v.id), name).toEqual([]);
}

async function requestsFromNow(page: Page) {
  await page.waitForLoadState("networkidle");
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  return asked;
}

test("SH31-1: the short report first, then the full one by the keyboard; the bundle button sends nothing and keeps nothing", async ({ page, context, api }, info) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await picture(page, info, "main-start");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page);

  await expect(card(page).getByRole("heading", { level: 2, name: words.SUMMARY_TITLE })).toBeVisible();
  await expect(card(page)).toContainText("Boat shed helper, Imaginary Harbour Ltd");
  await expect(card(page)).toContainText("1 of 1 must-have met");
  await expect(card(page)).toContainText("Could not judge: 1 must-have, 0 nice-to-haves.");
  await expect(picks(page)).toHaveText(["“You write SQL queries.”CV line 4"]);
  await expect(card(page)).toContainText(words.SUMMARY_NONE_MISSING);
  await expect(page.getByRole("heading", { name: "Must-haves" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "What the AI read" })).toHaveCount(0);
  const shown = (await card(page).locator(".chip").textContent())!;
  await snap(page, info, "22-short-report");
  await scan(page, info, "22-short-report");
  await noSerious(page, info, "short-report");
  await picture(page, info, "main-with-short-report");
  await picture(page, info, "summary-card", page.locator(".summary-zone"));

  // the bundle: a click shows a note and nothing else happens
  const asked = await requestsFromNow(page);
  const kept = await storageNames(page, context);
  const calls = api.calls.length;
  await expect(bundle(page)).toHaveAttribute("aria-expanded", "false");
  await bundle(page).click();
  await expect(bundle(page)).toHaveAttribute("aria-expanded", "true");
  const note = page.getByRole("status").filter({ hasText: words.BUNDLE_NOTE });
  await expect(note).toBeVisible();
  const link = note.getByRole("link", { name: words.BUNDLE_LINK });
  await expect(link).toHaveAttribute("href", "/plans");
  await link.hover();
  await page.waitForTimeout(500);
  expect([asked, api.calls.length]).toEqual([[], calls]);
  expect(await storageNames(page, context)).toEqual(kept);
  expect(context.pages()).toHaveLength(1);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await snap(page, info, "23-bundle-note");
  await scan(page, info, "23-bundle-note");
  await noSerious(page, info, "bundle-note");
  await picture(page, info, "bundle-note", page.locator(".summary-zone"));

  // the full report: opened and closed with the keyboard, the same fit label as the short one
  await seeFull(page).focus();
  await page.keyboard.press("Enter");
  const hide = page.getByRole("button", { name: words.HIDE_FULL_REPORT });
  await expect(hide).toBeFocused();
  await expect(hide).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("heading", { name: "Boat shed helper, Imaginary Harbour Ltd" })).toBeVisible();
  await expect(page.locator(".report .report-band .chip")).toHaveText(shown);
  await expect(page.getByRole("heading", { name: "What the AI read" })).toBeVisible();
  await goodLayout(page, "opened full report");
  await noSerious(page, info, "full-report");
  await picture(page, info, "full-report", page.locator(".report-full"));
  await page.keyboard.press("Enter");
  await expect(seeFull(page)).toBeFocused();
  await expect(page.getByRole("heading", { name: "Must-haves" })).toBeHidden();
  expect(api.calls.length).toBe(calls);

  // reading the ad again starts with the short report
  await openFullReport(page);
  await pasteAndReadAd(page);
  await expect(seeFull(page)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Must-haves" })).toHaveCount(0);
});

test("SH31-2: the demo: the short report of an opened ad, the bundle button sends nothing, another ad starts short again", async ({ page, api }, info) => {
  await page.goto("/demo");
  const open = (title: string) => page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Open" }).click();
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  const asked = await requestsFromNow(page);
  await expect(card(page)).toHaveCount(0);

  await open("Dashboard Specialist");
  await expect(card(page)).toContainText("Dashboard Specialist, Corvane Tools Ltd");
  await expect(card(page)).toContainText("1 of 2 must-haves met");
  await expect(picks(page)).toHaveText(["“Tableau is required.”CV line 4", "“SQL is a plus.”CV line 3", "“Power BI is required.”"]);
  await expect(page.getByRole("heading", { name: "Must-haves" })).toHaveCount(0);
  await bundle(page).click();
  await expect(page.getByText(words.BUNDLE_NOTE)).toBeVisible();
  await page.waitForTimeout(500);
  await goodLayout(page, "demo short report");
  await noSerious(page, info, "demo-short-report");
  await picture(page, info, "demo-short-report", page.locator(".summary-zone"));

  await openFullReport(page);
  await expect(page.getByRole("heading", { level: 2, name: "Dashboard Specialist, Corvane Tools Ltd" })).toBeVisible();
  await open("Records Clerk");
  await expect(card(page)).toContainText("Records Clerk, Marrowby Freight Ltd");
  await expect(seeFull(page)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Must-haves" })).toHaveCount(0);
  await expect(page.getByText(words.BUNDLE_NOTE)).toHaveCount(0);
  expect([api.calls, asked]).toEqual([[], []]);
});

test("SH31-3: the plans page, from the footer: two plans, side by side on a wide screen, and nothing to buy", async ({ page, api }, info) => {
  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: words.LINK_PLANS, exact: true }).click();
  await expect(page).toHaveURL(/\/plans$/);
  await expect(page.getByRole("heading", { level: 1, name: words.PLANS_TITLE })).toBeVisible();
  await expect(page.getByText(words.PLANS_TOP)).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([words.PLAN_FREE, words.PLAN_BUNDLE]);
  const plans = page.locator("main:visible .plans > section");
  await expect(plans.nth(0).getByRole("listitem")).toHaveText(words.PLAN_FREE_ITEMS);
  await expect(plans.nth(1).getByRole("listitem")).toHaveText(words.PLAN_BUNDLE_ITEMS);
  await expect(plans.nth(1)).toContainText(words.PLAN_BUNDLE_PRICE);
  const [free, paid] = [(await plans.nth(0).boundingBox())!, (await plans.nth(1).boundingBox())!];
  if (page.viewportSize()!.width < 500) expect(paid.y).toBeGreaterThan(free.y + free.height);
  else expect([paid.y, paid.x > free.x + free.width]).toEqual([free.y, true]);
  await expect(page.locator("main:visible").getByRole("button")).toHaveCount(0);
  await snap(page, info, "24-plans");
  await scan(page, info, "24-plans");
  await noSerious(page, info, "plans");
  await picture(page, info, "plans");
  expect(api.calls).toEqual([]);
});

test("SH31-4: each notice is one short line; 'Details' opens the full text with the keyboard, and the tick and the link stay in view", async ({ page, api }, info) => {
  await page.goto("/");
  for (const [short, full] of [[words.CV_SHORT, CV_INFO_LINE], [words.AD_SHORT, AD_INFO_LINE]]) {
    await expect(page.getByText(short)).toBeVisible();
    await expect(page.getByText(full)).toBeHidden();
    const summary = details(page, short);
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(full)).toBeVisible();
  }
  await goodLayout(page, "notices open");
  await noSerious(page, info, "notices-open");
  await picture(page, info, "main-notices-open");
  expect(api.calls).toEqual([]);
});
