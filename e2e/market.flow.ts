import { mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import * as L from "../lib/v2/live/wording";
import * as W from "../lib/v2/market/wording";
import { expect, goodLayout, test } from "./support";
import { LIVE_AD, LIVE_CV, LIVE_LINES, liveReport } from "./v2liveMaterial";

// CR-87: the market view with the switches on. Every /api call is answered here; the CV and the ads are invented.

const picture = async (page: Page, project: string, name: string) => {
  mkdirSync(`e2e/screenshots/${project}`, { recursive: true });
  await page.screenshot({ path: `e2e/screenshots/${project}/${name}.png`, fullPage: true });
  await goodLayout(page, name);
};
const noSeriousFindings = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);

test("MK-1: the demo: invented data, the figures counted by code, advice labelled, and nothing is sent", async ({ page, api }, info) => {
  await page.goto("/v2/market/demo");
  await expect(page.getByRole("heading", { name: W.MARKET_TITLE, level: 1 })).toBeVisible();
  await expect(page.getByText(W.MARKET_DEMO_NOTE)).toBeVisible();
  await expect(page.getByTestId("market-skill-list").locator("li")).toHaveCount(15);
  await expect(page.getByTestId("market-skill-list").locator("li").first()).toContainText("SQL");
  await expect(page.getByTestId("market-skill-list").locator("li").first()).toContainText("7 of 8");
  await expect(page.getByTestId("market-fit-list").locator("li")).toHaveCount(8);
  await expect(page.getByTestId("market-opener-list").locator("li")).toHaveCount(3);
  await expect(page.getByTestId("market-opener-list").locator("li").first()).toContainText("Power BI would make 2 more ads a good fit");
  await page.getByText("Reporting Analyst, Tarnbridge Mills Ltd", { exact: true }).last().click();
  await expect(page.getByText(W.MARKET_ADVICE_DEMO).locator("visible=true")).toHaveCount(1);
  await picture(page, info.project.name, "90-market-demo");
  await noSeriousFindings(page);
  expect(api.calls).toEqual([]);
});

test("MK-2: with nothing saved the page says so, and sends nothing", async ({ page, api }, info) => {
  await page.goto("/v2/market");
  await expect(page.getByText(W.MARKET_PRIVATE)).toBeVisible();
  await expect(page.getByText(W.MARKET_EMPTY)).toBeVisible();
  await picture(page, info.project.name, "91-market-empty");
  expect(api.calls).toEqual([]);
});

async function checkAndAdd(page: Page) {
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  await page.getByRole("button", { name: W.MARKET_ADD }).click();
  await expect(page.getByText(W.MARKET_ADDED)).toBeVisible();
}

const SKILLS = { items: [{ id: "R1", skill: "Excel" }, { id: "R2", skill: "German" }, { id: "R3", skill: "People management" }] };

test("MK-3: check an ad, add it, get advice, write 'this is wrong', reload, clear", async ({ page, api }, info) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", () => ({ json: SKILLS }));
  api.answer("/api/v2/market/gap", (call) => ({
    json: {
      rejected: 0,
      items: (call.body as unknown as { targets: object[] }).targets.map((t) => ({ ...t, answered: true, closest: null, say: ["I have not yet done this."], project: { title: "A small invented project", steps: ["Do one thing."], weeks: "1" }, leftOut: [] })),
    },
  }));
  await checkAndAdd(page);
  // naming the skills sends the requirement lines and not a line of the CV
  const sent = api.of("/api/v2/market/skills")[0].body as unknown as { requirements: { id: string }[] };
  expect(Object.keys(sent)).toEqual(["requirements"]);
  expect(sent.requirements.map((r) => r.id)).toEqual(["R1", "R2", "R3"]);
  await picture(page, info.project.name, "92-market-added");

  await page.getByRole("link", { name: W.MARKET_SEE }).click();
  await expect(page.getByTestId("market-skill-list").locator("li")).toHaveCount(3);
  await page.locator("summary").first().click();
  await page.getByRole("button", { name: W.MARKET_GAP_BUTTON }).click();
  await expect(page.getByText(W.MARKET_ADVICE_LABEL)).toBeVisible();
  expect((api.of("/api/v2/market/gap")[0].body as { lines: string[] }).lines).toEqual(LIVE_LINES);

  await page.getByRole("button", { name: W.MARKET_WRONG }).last().click();
  await page.getByLabel(W.MARKET_WRONG_LABEL).fill("This ad does not ask for German.");
  await page.getByRole("button", { name: W.MARKET_WRONG_SAVE }).click();
  await expect(page.getByText(`${W.MARKET_NOTE}: This ad does not ask for German.`)).toBeVisible();
  await picture(page, info.project.name, "93-market-advice");
  await noSeriousFindings(page);

  await page.reload();
  await page.locator("summary").first().click();
  await expect(page.getByText(`${W.MARKET_NOTE}: This ad does not ask for German.`)).toBeVisible();
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check", "/api/v2/market/skills", "/api/v2/market/gap"]);

  await page.getByRole("button", { name: W.MARKET_CLEAR }).click();
  await page.getByRole("button", { name: W.MARKET_CLEAR_YES }).click();
  await expect(page.getByText(W.MARKET_EMPTY)).toBeVisible();
  expect(await page.evaluate(() => window.localStorage.getItem("career-copilot.market"))).toBeNull();
});

test("MK-4: 'Delete everything saved on this device' deletes the market view too", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", () => ({ json: SKILLS }));
  await checkAndAdd(page);
  expect(await page.evaluate(() => window.localStorage.getItem("career-copilot.market"))).not.toBeNull();
  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem("career-copilot.market"))).toBeNull();
});

test("MK-5: when the server asks for the access code, the box opens at the button that was pressed, on the screen", async ({ page, api, guard }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", () => ({ json: SKILLS }));
  api.answer("/api/v2/market/gap", () => ({ status: 401, json: { error: "access" } }));
  guard.expectStatus(401);
  await checkAndAdd(page);
  await page.getByRole("link", { name: W.MARKET_SEE }).click();
  const ad = page.locator("details").first();
  await ad.locator("summary").click();
  await ad.getByRole("button", { name: W.MARKET_GAP_BUTTON }).click();
  await expect(ad.getByLabel("Access code")).toBeInViewport();
});

test("MK-6: a note the browser will not save is said so, and the words stay in the box", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", () => ({ json: SKILLS }));
  await checkAndAdd(page);
  await page.getByRole("link", { name: W.MARKET_SEE }).click();
  await page.locator("summary").first().click();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("full");
    };
  });
  await page.getByRole("button", { name: W.MARKET_WRONG }).click();
  await page.getByLabel(W.MARKET_WRONG_LABEL).fill("An invented note.");
  await page.getByRole("button", { name: W.MARKET_WRONG_SAVE }).click();
  await expect(page.getByText(W.MARKET_NOT_SAVED)).toBeVisible();
  await expect(page.getByLabel(W.MARKET_WRONG_LABEL)).toHaveValue("An invented note.");
});

test("MK-7 (CR-88): with the keyboard, the focus is not lost after 'Add to Market view' or 'This is wrong', and the top bar leads to the market view", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", () => ({ json: SKILLS }));
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  await page.getByRole("button", { name: W.MARKET_ADD }).press("Enter");
  await expect(page.getByRole("link", { name: W.MARKET_SEE })).toBeFocused();

  await page.getByRole("link", { name: W.MARKET_SEE }).press("Enter");
  await page.locator("summary").first().click();
  const wrong = page.getByRole("button", { name: W.MARKET_WRONG });
  await wrong.press("Enter");
  await expect(page.getByLabel(W.MARKET_WRONG_LABEL)).toBeFocused();
  await page.keyboard.type("An invented note.");
  await page.getByRole("button", { name: W.MARKET_WRONG_SAVE }).press("Enter");
  await expect(wrong).toBeFocused();

  // the bar has room for it on a wide screen only, as for "Applications"
  const bar = page.locator(".topbar");
  if ((page.viewportSize()?.width ?? 0) > 720) {
    await expect(bar.locator('[aria-current="page"]')).toHaveText(W.MARKET_TITLE);
    await page.goto("/privacy");
    await bar.getByRole("link", { name: W.MARKET_TITLE }).click();
    await expect(page.getByRole("heading", { name: W.MARKET_TITLE, level: 1 })).toBeVisible();
    await goodLayout(page, "94-market-topbar");
  } else {
    await expect(bar.getByText(W.MARKET_TITLE)).toBeHidden();
  }
});
