import { mkdirSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import type { Page, TestInfo } from "@playwright/test";
import { DEMO_BULLETS_LABEL, DEMO_NO_PREPARED_BULLETS, DEMO_PREPARED_WITH_PACKS } from "../lib/demo/messages";
import { DEMO_PACK_NONE, DEMO_PACK_SHOW, PACK_DOWNLOAD, PACK_NO_GAPS, PACK_TITLE } from "../lib/shell/packWording";
import { CV_TICK } from "../lib/privacy/messages";
import { BULLETS_BUTTON_OPEN, BULLETS_COPY, BULLETS_INTRO, BULLETS_NOTHING_TO_WRITE, BULLETS_TITLE, bulletsNotice, REPORT_COPIED, sourceLine, sourceLineOnly } from "../lib/saved/messages";
import { openFullReport } from "./steps";
import { expect, goodLayout, test } from "./support";

// CR-22: the bullets block of the demo, on desktop and phone, light and dark, on a build that holds the small invented fixture e2e/fixtures/demoBullets.json
// in the place of the prepared file (playwright.demo-bullets.config.ts). Worked out by hand BEFORE the run: the invented CV shows SQL on line 3, Tableau on
// line 4 and Excel on line 5; the fixture holds three bullets for the first ad, one good and one planted bad one (a claim word the line does not have) for
// "Revenue Analyst", and nothing for "Records Clerk". Nothing is asked of any server once the demo is open. Review pictures: e2e/screenshots/review-crops/cr22/.

const L3 = "Wrote SQL queries to reconcile order data";
const L4 = "Built monthly dashboards in Tableau";
const L5 = "Kept the weekly sales sheet in Excel";
const FIRST = [
  { text: "Wrote SQL queries", source: sourceLine(3, L3) },
  { text: L4, source: sourceLineOnly(4) },
  { text: L5, source: sourceLineOnly(5) },
];

const block = (page: Page) => page.locator(".bullets-block");
const card = (page: Page) => page.getByRole("region", { name: BULLETS_TITLE, exact: true });
const items = (page: Page) => card(page).getByRole("listitem");
const skill = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name} \\(CV line`) });

async function openDemo(page: Page) {
  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  return asked;
}

async function openAd(page: Page, title: string) {
  await page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Open" }).click();
  await openFullReport(page);
  await expect(page.getByRole("heading", { level: 2, name: new RegExp(`^${title},`) })).toBeVisible();
}

// The layout rules of every screenshot of the other specs, and an accessibility scan that allows nothing serious or critical.
async function looks(page: Page, info: TestInfo, name: string) {
  await page.evaluate(() => window.scrollTo(0, 0)); // or the banner that stays at the top is drawn across the picture
  await goodLayout(page, name);
  const result = await new AxeBuilder({ page }).analyze();
  const bad = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  console.log(`axe | ${info.project.name} | ${name} | ${bad.map((v) => `${v.impact} ${v.id} x${v.nodes.length}`).join(", ") || "0 serious, 0 critical"}`);
  expect(bad.map((v) => v.id), name).toEqual([]);
  const dir = join("e2e", "screenshots", "review-crops", "cr22");
  mkdirSync(dir, { recursive: true });
  const b = (await block(page).boundingBox())!;
  await page.screenshot({ path: join(dir, `${info.project.name}-${name}.png`), fullPage: true, clip: b });
}

test("DP1: the prepared bullets of an ad, under their label, with their CV lines and the copy button; nothing that writes or sends", async ({ page, context, api }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const asked = await openDemo(page);
  await expect(block(page)).toHaveCount(0);
  await openAd(page, "Insight Analyst");
  await expect(card(page).getByRole("heading", { level: 2, name: BULLETS_TITLE })).toBeVisible();
  await expect(card(page).getByText(DEMO_BULLETS_LABEL)).toBeVisible();
  await expect(card(page).getByText(BULLETS_INTRO)).toBeVisible();
  await expect(items(page)).toHaveCount(3);
  for (const [i, b] of FIRST.entries()) {
    await expect(items(page).nth(i).locator("p").first()).toHaveText(b.text);
    await expect(items(page).nth(i).locator("p[data-source]")).toHaveText(b.source);
  }
  await expect(block(page).getByRole("button")).toHaveText([BULLETS_COPY]);
  await expect(page.getByRole("button", { name: BULLETS_BUTTON_OPEN })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: CV_TICK })).toHaveCount(0);
  await expect(block(page).getByRole("checkbox")).toHaveCount(0);
  await expect(block(page).getByRole("link")).toHaveCount(0);
  await expect(page.getByText(bulletsNotice(5))).toHaveCount(0);
  await looks(page, info, "shown");

  await card(page).getByRole("button", { name: BULLETS_COPY }).click();
  await expect(card(page).getByRole("status")).toHaveText(REPORT_COPIED);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`- Wrote SQL queries\n- ${L4}\n- ${L5}`);
  expect([api.calls, asked]).toEqual([[], []]);
});

test("DP2: the block follows the ticks, and says plainly when there is nothing to write from or nothing prepared", async ({ page, api }, info) => {
  const asked = await openDemo(page);
  await openAd(page, "Insight Analyst");
  await expect(items(page)).toHaveCount(3);

  await skill(page, "Tableau").uncheck();
  await expect(items(page)).toHaveCount(2);
  await expect(card(page).getByText(L4)).toHaveCount(0);
  await skill(page, "SQL").uncheck();
  await skill(page, "Excel").uncheck();
  await expect(block(page)).toHaveText(BULLETS_NOTHING_TO_WRITE);
  await expect(card(page)).toHaveCount(0);
  await looks(page, info, "nothing");
  for (const name of ["SQL", "Tableau", "Excel"]) await skill(page, name).check();
  await expect(items(page)).toHaveCount(3);

  await openAd(page, "Records Clerk");
  await expect(block(page)).toHaveText(DEMO_NO_PREPARED_BULLETS);
  await looks(page, info, "none");

  await openAd(page, "Campaign Analyst");
  await expect(block(page)).toHaveText(BULLETS_NOTHING_TO_WRITE);

  // the planted bad bullet is never shown; the good one of the same ad is
  await openAd(page, "Revenue Analyst");
  await expect(items(page)).toHaveCount(1);
  await expect(items(page).locator("p").first()).toHaveText(L3);
  await expect(page.getByText(/Managed the weekly sales sheet/)).toHaveCount(0);
  expect([api.calls, asked]).toEqual([[], []]);
});

// CR-32: the same build holds the invented fixture e2e/fixtures/demoPacks.json in the place of lib/demo/preparedPacks.json: one prepared pack, for
// "Insight Analyst", with one planted bad question (a name that is nowhere) that must never show. By hand: the other question, the employer question and the
// "why me" pass; no must-have of that ad is missing.
test("DP3: the prepared interview pack, under its label, checked again, downloadable; another ad has none; nothing asked", async ({ page, api }, info) => {
  const asked = await openDemo(page);
  await expect(page.getByText(DEMO_PREPARED_WITH_PACKS)).toBeVisible();
  await openAd(page, "Insight Analyst");
  const show = page.getByRole("button", { name: DEMO_PACK_SHOW });
  await expect(show).toHaveAttribute("aria-expanded", "false");
  await show.click();
  const pack = page.getByRole("region", { name: PACK_TITLE, exact: true });
  await expect(pack).toContainText(DEMO_BULLETS_LABEL);
  await expect(pack.locator("ol > li")).toHaveText([`How did you check the order data?Speak about the SQL queries.CV line 3: "Wrote SQL queries"`]);
  await expect(pack).toContainText(PACK_NO_GAPS);
  await expect(page.getByText("Which ETL steps did you run?")).toHaveCount(0);
  const [download] = await Promise.all([page.waitForEvent("download"), pack.getByRole("button", { name: PACK_DOWNLOAD }).click()]);
  expect(download.suggestedFilename()).toBe("interview-pack-insight-analyst-quillon-foods-ltd.txt");
  await page.evaluate(() => window.scrollTo(0, 0));
  await goodLayout(page, "demo interview pack");
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  console.log(`axe | ${info.project.name} | demo-pack | 0 serious, 0 critical`);
  const dir = join("e2e", "screenshots", "review-crops", "cr32");
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${info.project.name}-demo-pack.png`), fullPage: true, clip: (await pack.boundingBox())! });

  await openAd(page, "Records Clerk");
  await expect(page.getByText(DEMO_PACK_NONE)).toBeVisible();
  await expect(pack).toHaveCount(0);
  expect([api.calls, asked.filter((u) => !u.startsWith("blob:"))]).toEqual([[], []]);
});
