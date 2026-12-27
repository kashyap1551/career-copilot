import { mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import * as W from "../lib/v2/ats/wording";
import { expect, goodLayout, storageNames, test } from "./support";
import { COMPARED, HERO_FILE_LINE, REPAIR_APP_TITLE, REPAIR_FIRST } from "../lib/v2/ats/repairWording";

// CR-89: the CV file check with the switches on. The files are invented (fixtures/ats/). Every run also checks that no request but the page's own reading of its own files leaves the browser.

const file = (name: string) => `fixtures/ats/${name}.pdf`;
const picture = async (page: Page, project: string, name: string) => {
  mkdirSync(`e2e/screenshots/${project}`, { recursive: true });
  await page.screenshot({ path: `e2e/screenshots/${project}/${name}.png`, fullPage: true });
  await goodLayout(page, name);
};
const noSeriousFindings = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
const statuses = (page: Page) => page.getByTestId("ats-checks").locator("li[data-check]").evaluateAll((rows) => rows.map((r) => `${r.getAttribute("data-check")}:${r.getAttribute("data-status")}`));
const ALL = ["text", "name", "headings", "contact", "order", "fonts", "links"];

// CR-112: the page answers before React has taken over its elements. A file chosen, or a focus set, before that is lost when React does (AT-2: the file's change was never heard, 2 runs in 160; AT-3: the focus
// was gone, 1 run in 100, on the Mac). So the tests wait until React holds the file input, which is the page being ready for a person.
async function open(page: Page) {
  await page.goto("/v2/ats");
  await page.waitForFunction(() => Object.keys(document.querySelector("#ats-file") ?? {}).some((k) => k.startsWith("__reactFiber$")));
}

// every request that could carry anything away: not a plain GET of this site's own pages and scripts
function sentFrom(page: Page) {
  const sent: string[] = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (r.method() !== "GET" || (url.protocol !== "blob:" && url.hostname !== "127.0.0.1")) sent.push(`${r.method()} ${r.url()}`);
  });
  return sent;
}

test("AT-1: a good file: seven passes and what the software sees; nothing is sent and nothing is kept", async ({ page, context, api }, info) => {
  const sent = sentFrom(page);
  await open(page);
  await expect(page.getByRole("heading", { name: W.ATS_TITLE, level: 1 })).toBeVisible();
  await expect(page.getByText(W.ATS_PRIVATE)).toBeVisible();
  await picture(page, info.project.name, "95-ats-empty");
  await page.getByLabel(W.ATS_CHOOSE).setInputFiles(file("good"));
  await expect(page.getByText(W.ATS_COUNTS(7, 0, 0))).toBeVisible();
  expect(await statuses(page)).toEqual(ALL.map((id) => `${id}:pass`));
  await expect(page.getByTestId("ats-text")).toContainText("Wrote SQL queries to pull order data for the finance team");
  await picture(page, info.project.name, "96-ats-good");
  await noSeriousFindings(page);
  expect(api.calls).toEqual([]);
  expect(sent).toEqual([]);
  expect(await storageNames(page, context)).toEqual({ localStorage: [], sessionStorage: [], indexedDB: [], cookies: [] });
  await page.reload();
  await expect(page.getByText(W.ATS_NO_FILE)).toBeVisible();
  await expect(page.getByTestId("ats-checks")).toHaveCount(0);
});

test("AT-2: files with faults: each says so with a fix, and the next file replaces the last result", async ({ page }, info) => {
  await open(page);
  const choose = page.getByLabel(W.ATS_CHOOSE);
  await choose.setInputFiles(file("two-columns"));
  await expect(page.locator('li[data-check="order"]')).toContainText(W.ORDER_COLUMNS_MIXED);
  await expect(page.locator('li[data-check="order"]')).toContainText(W.ORDER_FIX);
  await expect(page.getByTestId("ats-text")).toContainText("Experience Skills");
  await picture(page, info.project.name, "97-ats-columns");
  await noSeriousFindings(page);

  await choose.setInputFiles(file("picture-only"));
  await expect(page.getByText(W.TEXT_NONE)).toBeVisible();
  await expect(page.getByText(W.ATS_SEES_NOTHING, { exact: true })).toBeVisible();
  expect(await statuses(page)).toEqual(ALL.map((id) => `${id}:${id === "text" ? "problem" : "skipped"}`));
  await picture(page, info.project.name, "98-ats-picture");

  await choose.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("invented") });
  await expect(page.getByRole("alert").filter({ hasText: W.NOT_A_PDF })).toBeVisible();
  await expect(page.getByTestId("ats-checks")).toHaveCount(0);

  await choose.setInputFiles({ name: "damaged.pdf", mimeType: "application/pdf", buffer: Buffer.from("this is not a real file") });
  await expect(page.getByRole("alert").filter({ hasText: W.FILE_UNREADABLE })).toBeVisible();

  await choose.setInputFiles(file("type3-font"));
  await expect(page.locator('li[data-check="fonts"]')).toContainText("Type3");
  await expect(page.getByText(W.ATS_COUNTS(6, 1, 0))).toBeVisible();
});

test("AT-3: the file input is reached with the keyboard and shows where the focus is", async ({ page }) => {
  await open(page);
  const input = page.locator("#ats-file");
  await input.focus();
  await expect(input).toBeFocused();
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Enter");
  await (await chooser).setFiles(file("link-not-clickable"));
  await expect(page.locator('li[data-check="links"]')).toContainText(W.LINKS_NOT_CLICKABLE);
});

// CR-132 and CR-133 (the walks of 27 Dec 2026): here because this set has the CV file check switched on
test("NT-1: a PDF whose columns come out mixed is warned about on the CV step, before anything is sent (F3)", async ({ page, api }) => {
  await page.goto("/");
  await page.locator("#cv-file").setInputFiles("fixtures/ats/two-columns.pdf");
  await expect(page.getByText(W.ORDER_COLUMNS_MIXED).first()).toBeVisible();
  await expect(page.locator('a[href="/v2/ats"]').filter({ visible: true }).first()).toBeVisible();
  expect(api.calls).toEqual([]);
});

test("NT-6: the CV file check has a door on the front page and in the menu, sends nothing, and says what got better on the next file (CR-133)", async ({ page, api }) => {
  await page.goto("/");
  await expect(page.getByText(HERO_FILE_LINE)).toBeVisible();
  await expect(page.locator(".topbar a[href='/v2/ats']")).toBeVisible();
  await page.locator(".v2-hero a[href='/v2/ats']").click();
  await expect(page.locator("#ats-file")).toBeAttached();
  await page.waitForLoadState("networkidle");
  const sent: string[] = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    // the file's reader is part of the page's own code and is fetched without anything in it
    if (r.method() !== "GET" || r.postData() !== null || url.hostname !== "127.0.0.1" || url.search !== "" || !url.pathname.startsWith("/_next/static/")) sent.push(`${r.method()} ${r.url()}`);
  });
  await page.locator("#ats-file").setInputFiles("fixtures/ats/two-columns.pdf");
  await expect(page.getByRole("heading", { name: REPAIR_FIRST })).toBeVisible();
  await page.getByText(REPAIR_APP_TITLE).click();
  await page.locator("#ats-file").setInputFiles("fixtures/ats/good.pdf");
  await expect(page.getByTestId("ats-compared")).toContainText(COMPARED("two-columns.pdf"));
  await expect(page.getByTestId("ats-compared")).toContainText("Better now:");
  expect(sent).toEqual([]);
  expect(api.calls).toEqual([]);
});

// CR-135 (second walk): the app keeps the page left behind in the document, and its dark-header styles made the header of this page invisible
test("NT-7: opened from the front page, the CV file check has the ordinary header, not the front page's dark one", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "CV file check" }).click();
  await expect(page).toHaveURL(/\/v2\/ats$/);
  await expect.poll(() => page.locator(".topbar").evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
  if (!info.project.name.endsWith("-dark")) await expect.poll(() => page.locator(".topbar").evaluate((el) => getComputedStyle(el).colorScheme)).not.toBe("dark"); // in the dark theme every header is dark
});

