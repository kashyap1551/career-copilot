import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page, TestInfo } from "@playwright/test";
import { skills } from "../fixtures/skills";
import { buildJob } from "../lib/engine/fromAd";
import type { ExtractedAd } from "../lib/schemas/job";
import * as words from "../lib/shell/boardWording";
import { THEME_REMOVED_TOO } from "../lib/shell/wording";
import { DEMO_BOARD_BACK, DEMO_BOARD_NOTE } from "../lib/demo/messages";
import { adAnswer, cvAnswer } from "./material";
import { openFullReport, pasteAndReadAd, pasteAndSendCv, readAd } from "./steps";
import { expect, goodLayout, scan, snap, test, type Answer } from "./support";

// CR-36: the applications board and the LinkedIn link in a real browser, desktop and phone, light and dark, with faked AI answers. Invented material.
// Worked out by hand BEFORE the run: two ads are read and saved, "Boat shed helper" at Imaginary Harbour Ltd first, then "Deck clerk" at
// Müller & Söhne GmbH, so the board (newest first, or ranked by fit once the profile is used) starts with both "To apply" and no fit. The company's
// address on LinkedIn: "ü" is %C3%BC, "ö" is %C3%B6, a space %20, "&" %26. A note that starts with "=" gets an apostrophe in the CSV file.
// Review pictures: e2e/screenshots/review-crops/cr36/ (not committed).

const AD2 = ["Deck clerk at Müller & Söhne GmbH", "You write SQL queries.", "To apply, write to recruiter@example.org."].join("\n");
const EXTRACTION2: ExtractedAd = {
  title: "Deck clerk",
  company: "Müller & Söhne GmbH",
  location: null,
  workMode: null,
  minYears: null,
  startDate: null,
  languages: [],
  otherConditions: [],
  requirements: [{ quote: "You write SQL queries.", importance: "must", skills: [{ name: "SQL" }] }],
};
const second = (): Answer => ({ json: { ...buildJob(EXTRACTION2, AD2, skills, { id: "pasted-ad", source: null }), extraction: EXTRACTION2 } });
const LINKEDIN = "https://www.linkedin.com/search/results/people/?keywords=";
const MUELLER = `${LINKEDIN}M%C3%BCller%20%26%20S%C3%B6hne%20GmbH`;

const board = (page: Page) => page.locator("ul.board > li");
const rowOf = (page: Page, title: string) => board(page).filter({ has: page.getByRole("heading", { level: 2, name: title, exact: true }) });
const filter = (page: Page, label: string) => page.getByRole("group", { name: words.FILTER_LABEL }).getByRole("button", { name: label, exact: true });

async function picture(page: Page, info: TestInfo, name: string, part?: Locator) {
  const dir = join("e2e", "screenshots", "review-crops", "cr36");
  mkdirSync(dir, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  const clip = part ? (await part.boundingBox())! : undefined;
  await page.screenshot({ path: join(dir, `${info.project.name}-${name}.png`), fullPage: true, ...(clip ? { clip } : {}) });
}

async function saveTwoAds(page: Page) {
  await page.goto("/");
  await pasteAndSendCv(page);
  await page.getByRole("button", { name: "Save on this device" }).click();
  await expect(page.getByText("Saved on this device.", { exact: true })).toBeVisible();
  for (const [text, title] of [[null, "Boat shed helper"], [AD2, "Deck clerk"]] as const) {
    await pasteAndReadAd(page, ...(text ? [text] : []));
    await page.getByRole("button", { name: "Save this ad" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Open" })).toBeVisible();
    await expect(readAd(page)).toBeEnabled();
  }
}

test("AP1: the report's LinkedIn link: the company encoded, a new tab, nothing asked before the click", async ({ page, context, api }, info) => {
  const linkedin: { url: string; referer: string | undefined }[] = [];
  context.on("request", (r) => {
    if (r.url().includes("linkedin.com")) linkedin.push({ url: r.url(), referer: r.headers()["referer"] });
  });
  await context.route("https://www.linkedin.com/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>stub</title><link rel='icon' href='data:,'>" }));
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => second());
  await page.goto("/");
  await pasteAndSendCv(page);
  await pasteAndReadAd(page, AD2);
  const link = page.getByRole("link", { name: words.linkedInWords("Müller & Söhne GmbH") });
  await expect(link).toHaveAttribute("href", MUELLER);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.getByText(words.LINKEDIN_SHORT)).toBeVisible();
  await openFullReport(page);
  await page.waitForLoadState("networkidle");
  expect(linkedin).toEqual([]); // not a prefetch, not a preview: nothing before the click
  await goodLayout(page, "report with the LinkedIn link");
  await scan(page, info, "30-report-linkedin");
  await picture(page, info, "report-linkedin", page.locator(".summary-zone"));
  await expect(page.locator(".summary-card").getByRole("link", { name: words.linkedInWords("Müller & Söhne GmbH") })).toBeVisible();
  await picture(page, info, "report-page");

  const [tab] = await Promise.all([context.waitForEvent("page"), link.click()]);
  await tab.waitForLoadState();
  expect(tab.url()).toBe(MUELLER);
  expect(linkedin).toEqual([{ url: MUELLER, referer: undefined }]);
  expect(await tab.evaluate(() => window.opener)).toBeNull();
  await tab.close();
});

test("AP2: the board: status, date and note, filters, the CSV, kept after a reload, delete with its question, and no request on any of it", async ({ page, api }, info) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", (_, n) => (n === 1 ? adAnswer() : second()));
  await saveTwoAds(page);
  await page.getByRole("link", { name: words.LINK_APPLICATIONS, exact: true }).first().click();
  await expect(page).toHaveURL(/\/applications$/);
  await expect(board(page)).toHaveCount(2);
  await expect(rowOf(page, "Deck clerk")).toContainText(words.FIT_NOT_SHOWN);
  await page.getByRole("button", { name: words.BOARD_USE_PROFILE }).click();
  await expect(page.getByText(words.BOARD_PROFILE_USED)).toBeVisible();
  await expect(board(page).getByText(/^Fit: (?!not shown)/)).toHaveCount(2);
  await page.waitForLoadState("networkidle");
  const calls = api.calls.length;
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));

  const row = rowOf(page, "Boat shed helper");
  const save = row.getByRole("button", { name: words.ROW_SAVE, exact: true });
  await expect(save).toBeDisabled();
  await row.getByLabel(words.LABEL_STATUS).selectOption({ label: "Interview" });
  await row.getByLabel(words.LABEL_NEXT_STEP).fill("2026-12-11");
  await row.getByLabel(words.LABEL_NOTE).fill("=1+1 ring them");
  await expect(row.getByText(words.noteCount(14))).toBeVisible();
  await expect(filter(page, "To apply (2)")).toBeVisible(); // not kept before "Save"
  await save.click();
  await expect(row.getByRole("status")).toHaveText("Saved on this device.");
  await expect(save).toBeDisabled();
  await row.getByLabel(words.LABEL_NOTE).fill("x".repeat(300));
  await expect(row.getByLabel(words.LABEL_NOTE)).toHaveValue("x".repeat(280));
  await row.getByLabel(words.LABEL_NOTE).fill("=1+1 ring them");

  await filter(page, "Interview (1)").click();
  await expect(filter(page, "Interview (1)")).toHaveAttribute("aria-pressed", "true");
  await expect(board(page)).toHaveCount(1);
  await filter(page, "Offer (0)").click();
  await expect(page.getByText(words.FILTER_NONE)).toBeVisible();
  await filter(page, "All (2)").click();
  await expect(board(page)).toHaveCount(2);

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: words.DOWNLOAD_CSV }).click()]);
  expect(download.suggestedFilename()).toBe("applications.csv");
  const file = readFileSync(await download.path(), "utf8");
  expect(file.split("\r\n")[0]).toBe('﻿"title","company","fit","saved on","status","next step date","note"');
  const line = file.split("\r\n").find((l) => l.startsWith('"Boat shed helper"'))!;
  expect(line).toContain('"Imaginary Harbour Ltd"');
  expect(line.endsWith(`"Interview","2026-12-11","'=1+1 ring them"`)).toBe(true);
  expect(file).toContain('"Müller & Söhne GmbH"');
  expect(asked.filter((u) => !u.startsWith("blob:"))).toEqual([]);

  await goodLayout(page, "applications board");
  await scan(page, info, "31-board");
  await picture(page, info, "board");
  await page.reload();
  await page.waitForLoadState("networkidle");
  const after = rowOf(page, "Boat shed helper");
  await expect(after.getByLabel(words.LABEL_STATUS)).toHaveValue("interview");
  await expect(after.getByLabel(words.LABEL_NEXT_STEP)).toHaveValue("2026-12-11");
  await expect(after.getByLabel(words.LABEL_NOTE)).toHaveValue("=1+1 ring them");
  await expect(rowOf(page, "Deck clerk").getByRole("link", { name: words.linkedInWords("Müller & Söhne GmbH") })).toHaveAttribute("href", MUELLER);
  asked.length = 0;

  await after.getByRole("button", { name: words.ROW_DELETE, exact: true }).click();
  await expect(after.getByText(words.DELETE_AD_QUESTION)).toBeVisible();
  await after.getByRole("button", { name: words.DELETE_AD_CANCEL }).click();
  await expect(board(page)).toHaveCount(2);
  await after.getByRole("button", { name: words.ROW_DELETE, exact: true }).click();
  await scan(page, info, "32-board-delete-question");
  await after.getByRole("button", { name: words.DELETE_AD_YES }).click();
  await expect(board(page)).toHaveCount(1);
  await expect(page.getByText("The saved ad was deleted.")).toBeVisible();
  expect(asked).toEqual([]);
  expect(api.calls.length).toBe(calls);

  // the first screen: gone from its list too, its "Delete" asks the same question, and "delete everything" names the board and takes it
  await page.getByRole("link", { name: "Back to the app" }).click();
  await expect(page).toHaveURL(/\/$/); // the page left behind stays in the document, hidden
  const list = page.getByRole("listitem").filter({ hasText: "Deck clerk" });
  await expect(list).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Boat shed helper" })).toHaveCount(0);
  await list.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(list.getByText(words.DELETE_AD_QUESTION)).toBeVisible();
  await list.getByRole("button", { name: words.DELETE_AD_CANCEL }).click();
  await expect(list).toBeVisible();
  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await expect(page.getByText(`Delete the saved profile, the saved ads, the applications board and everything else saved on this device? ${THEME_REMOVED_TOO}`)).toBeVisible();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(list).toHaveCount(0);
  await page.getByRole("link", { name: words.LINK_APPLICATIONS, exact: true }).first().click();
  await expect(page).toHaveURL(/\/applications$/);
  await expect(page.getByText(words.BOARD_EMPTY)).toBeVisible();
  await expect(board(page)).toHaveCount(0);
});

test("AP3: an empty board in a new browser", async ({ page }, info) => {
  await page.goto("/applications");
  await expect(page.getByText(words.BOARD_EMPTY)).toBeVisible();
  await expect(page.getByText(words.BOARD_NO_PROFILE)).toBeVisible();
  await snap(page, info, "33-board-empty");
  await scan(page, info, "33-board-empty");
});

test("AP4: the demo: the LinkedIn button is off on the report and on its board, the board is read only, and nothing is asked", async ({ page, context, api }, info) => {
  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByRole("listitem").filter({ hasText: "Dashboard Specialist" }).getByRole("button", { name: "Open" }).click();
  await expect(page.getByRole("button", { name: words.linkedInWords("Corvane Tools Ltd") })).toBeDisabled();
  await expect(page.getByText(words.LINKEDIN_DEMO)).toBeVisible();
  await expect(page.locator('a[href*="linkedin.com"]')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await goodLayout(page, "demo report with LinkedIn off");
  await picture(page, info, "demo-report-linkedin-off", page.locator(".summary-zone"));

  await page.getByRole("link", { name: words.LINK_APPLICATIONS, exact: true }).click();
  await expect(page).toHaveURL(/\/demo\/applications$/);
  await expect(page.getByText(DEMO_BOARD_NOTE)).toBeVisible();
  await expect(board(page)).toHaveCount(10);
  await page.waitForLoadState("networkidle");
  const asked: string[] = [];
  context.on("request", (r) => asked.push(r.url()));
  for (const label of ["All (10)", "To apply (6)", "Applied (1)", "Interview (1)", "Offer (1)", "Closed (1)"]) await expect(filter(page, label)).toBeVisible();
  await expect(rowOf(page, "Dashboard Specialist")).toContainText("Status: Interview");
  await expect(rowOf(page, "Dashboard Specialist")).toContainText("Next step: 2026-12-15");
  await expect(page.locator("select:visible, textarea:visible, input:visible, a[href*='linkedin.com']:visible")).toHaveCount(0); // the demo page left behind is hidden
  await expect(page.getByRole("button", { name: /^(Save|Delete)/ })).toHaveCount(0);
  await expect(board(page).getByRole("button", { name: /on LinkedIn$/ }).first()).toBeDisabled();
  await filter(page, "Offer (1)").click();
  await expect(board(page)).toHaveCount(1);
  await filter(page, "All (10)").click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: words.DOWNLOAD_CSV }).click()]);
  expect(readFileSync(await download.path(), "utf8").trimEnd().split("\r\n")).toHaveLength(11);
  expect([api.calls, asked.filter((u) => !u.startsWith("blob:"))]).toEqual([[], []]);
  await snap(page, info, "34-demo-board");
  await scan(page, info, "34-demo-board");
  await picture(page, info, "demo-board");
  expect(await page.evaluate(async () => ({ local: Object.keys(window.localStorage), databases: (await window.indexedDB.databases()).length }))).toEqual({ local: [], databases: 0 });
  await page.getByRole("link", { name: DEMO_BOARD_BACK }).click();
  await expect(page).toHaveURL(/\/demo$/);
});
