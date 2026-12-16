import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { LABEL_BACK_TO_APP } from "../lib/privacy/messages";
import { AFTER_GAPS_TITLE } from "../lib/v2/afterCheckWording";
import * as A from "../lib/v2/ats/wording";
import * as L from "../lib/v2/live/wording";
import * as M from "../lib/v2/market/wording";
import { expect, test } from "./support";
import { LIVE_AD, LIVE_CV, liveReport } from "./v2liveMaterial";

// CR-108: the fixes the walk (e2e/walk.flow.ts) led to, one test each, run with the three switches on and the Market view off. Every /api call is answered here; the CV and the ad are invented.

const noSeriousFindings = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
const CV_LABEL = "Your CV text (what was read from the file, or paste it here)";

async function toResult(page: Page, tick = true) {
  await page.goto("/v2");
  await page.getByLabel(CV_LABEL).fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  if (tick) await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  if (tick) await expect(page.getByTestId("verdict-level")).toBeVisible();
}

test("R1 (F1, issue 1): the link to the CV file check opens a new tab and says so; the result stays; the check page leads back to the app", async ({ page, context, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await toResult(page);
  const link = page.getByRole("link", { name: `${A.ATS_TITLE} ${L.LIVE_ATS_NEW_TAB}` });
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  const opened = context.waitForEvent("page");
  await link.click();
  const tab = await opened;
  await tab.waitForLoadState();
  expect(new URL(tab.url()).pathname).toBe("/v2/ats");
  await expect(tab.getByRole("heading", { name: A.ATS_TITLE, level: 1 })).toBeVisible();
  const back = tab.getByRole("link", { name: LABEL_BACK_TO_APP });
  await expect(back).toHaveAttribute("href", "/v2");
  expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await noSeriousFindings(tab);
  await tab.close();
  // the first tab still holds the result and the advice section
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  await expect(page.getByRole("heading", { name: AFTER_GAPS_TITLE, level: 2 })).toBeVisible();
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check"]);
});

test("R2 (F2, issue 2): an empty CV box and an empty ad box say why the button waits; the words go when something is typed", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  const next = page.getByRole("button", { name: L.LIVE_NEXT_AD });
  await expect(next).toBeDisabled();
  const cvWhy = page.getByText(L.LIVE_CV_EMPTY, { exact: true });
  await expect(cvWhy).toBeVisible();
  const cvWhyId = await cvWhy.getAttribute("id");
  expect(cvWhyId).toBeTruthy();
  await expect(next).toHaveAttribute("aria-describedby", cvWhyId!);
  await page.getByLabel(CV_LABEL).fill(LIVE_CV);
  await expect(cvWhy).toHaveCount(0);
  await expect(next).toBeEnabled();
  await next.click();

  const check = page.getByRole("button", { name: L.LIVE_CHECK });
  await expect(check).toBeDisabled();
  const adWhy = page.getByText(L.LIVE_AD_PROBLEM, { exact: true });
  await expect(adWhy).toBeVisible();
  const adWhyId = await adWhy.getAttribute("id");
  expect(adWhyId).toBeTruthy();
  await expect(check).toHaveAttribute("aria-describedby", adWhyId!);
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await expect(adWhy).toHaveCount(0);
  await expect(check).toBeEnabled();
  await noSeriousFindings(page);
  expect(api.calls).toEqual([]);
});

test("R3 (F3, issue 3): a missing tick marks the box, ties the message to it and takes the focus to it, on the ad step and under a result", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/gap", () => ({ json: { rejected: 0, items: [] } }));
  const tick = page.getByRole("checkbox", { name: L.LIVE_TICK });
  const marked = async (box: ReturnType<Page["getByRole"]>) => {
    await expect(box).toBeFocused();
    await expect(box).toHaveAttribute("aria-invalid", "true");
    const ids = (await box.getAttribute("aria-describedby"))!.split(" ");
    const said = await page.locator(ids.map((i) => `#${i}`).join(", ")).allTextContents();
    expect(said.join(" ")).toContain(L.LIVE_TICK_NEEDED);
  };
  // the ad step
  await toResult(page, false); // without the tick the check is not sent: the result does not come
  await expect(page.getByTestId("verdict-level")).toHaveCount(0);
  await marked(tick);
  await tick.check();
  await expect(tick).not.toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  // under the result: the same box, unticked, then the advice button
  await tick.uncheck();
  await page.getByRole("button", { name: M.MARKET_GAP_BUTTON }).click();
  await marked(tick);
  expect(api.of("/api/v2/market/gap")).toEqual([]);
  await tick.check();
  await expect(tick).not.toHaveAttribute("aria-invalid", "true");
  await noSeriousFindings(page);
});

test("R4 (F4, issue 4): on a phone the three counts sit in one row, so the first requirement is reached within about one screen; wide screens are as before", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await toResult(page);
  const box = async (sel: string) => (await page.locator(sel).first().boundingBox())!;
  const tops = await Promise.all(["met", "partly", "missing"].map(async (k) => (await box(`.figure-card[data-card="${k}"]`)).y));
  const first = await page.locator("li.live-row").first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const narrow = (page.viewportSize()?.width ?? 0) < 600;
  if (narrow) {
    expect(new Set(tops.map(Math.round)).size, `the three cards share one row: ${tops}`).toBe(1);
    expect(first, `the first requirement starts at ${Math.round(first)} px, the screen is ${page.viewportSize()!.height} px high`).toBeLessThanOrEqual(page.viewportSize()!.height); // "within one screen": the bar first written as 800 px was a guess; the screen's own height is the bar the issue names
    for (const k of ["met", "partly", "missing"]) expect((await box(`.figure-card[data-card="${k}"]`)).width).toBeGreaterThanOrEqual(90); // a count and its words are not squeezed
  } else {
    expect(first).toBeLessThanOrEqual(520); // computer: the cards are one row of four, as before
  }
  await noSeriousFindings(page);
});

test("R5 (F5, issue 5): under a result the agreement box says what it covers, in a group that carries those words as its name", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await toResult(page);
  const leadIn = page.getByText(L.LIVE_AFTER_TICK_LEADIN, { exact: true });
  await expect(leadIn).toBeVisible();
  const group = page.getByRole("group", { name: L.LIVE_AFTER_TICK_LEADIN });
  await expect(group.getByRole("checkbox", { name: L.LIVE_TICK })).toBeVisible();
  // the words come before the box, and before the two buttons they speak of
  const y = async (loc: ReturnType<Page["locator"]>) => (await loc.boundingBox())!.y;
  expect(await y(leadIn)).toBeLessThan(await y(group.getByRole("checkbox", { name: L.LIVE_TICK })));
  expect(await y(group.getByRole("checkbox", { name: L.LIVE_TICK }))).toBeLessThan(await y(page.getByRole("button", { name: M.MARKET_GAP_BUTTON })));
  await noSeriousFindings(page);
});
