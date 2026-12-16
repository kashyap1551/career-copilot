import { mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import * as L from "../lib/v2/live/wording";
import * as W from "../lib/v2/market/wording";
import { expect, goodLayout, test } from "./support";
import { LIVE_AD, LIVE_CV, LIVE_LINES, liveReport } from "./v2liveMaterial";

// CR-87: the market view with the switches on. Every /api call is answered here; the CV and the ads are invented.

// CR-102: the first folded part of the page is no longer an ad: each skill folds its ad lines
const adSummary = (page: Page) => page.locator('section[aria-labelledby="market-ads"] summary').first();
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
  await expect(page.getByTestId("market-skill-list").locator(":scope > li")).toHaveCount(15);
  await expect(page.getByTestId("market-skill-list").locator(":scope > li").first()).toContainText("SQL");
  await expect(page.getByTestId("market-skill-list").locator(":scope > li").first()).toContainText("7 of 8");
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

// CR-100: the grouping request holds all the saved ads; the answer names each requirement of each ad (the invented ad's three are Excel, German and People management)
const NAMES: Record<string, string> = { R1: "Excel", R3: "People management" }; // CR-102: R2 is typed a language, the other lines "other"
const KINDS: Record<string, string> = { R1: "skill", R2: "language", R3: "skill" };
const skillsWith = (call: { body: unknown }, problems: { unknown: number; twice: number; left: number; unnamed: number; stray: number }) => {
  const { ads } = call.body as { ads: { id: string; requirements: { id: string }[] }[] };
  return { json: { items: ads.flatMap((a) => a.requirements.map((r) => ({ ad: a.id, id: r.id, kind: KINDS[r.id] ?? "other", skill: NAMES[r.id] ?? null, grouped: true }))), groups: 2, problems } };
};
const skills = (call: { body: unknown }) => skillsWith(call, { unknown: 0, twice: 0, left: 0, unnamed: 0, stray: 0 });
const groupSkills = async (page: Page) => {
  await page.getByRole("button", { name: W.MARKET_GROUP_BUTTON }).click();
  await expect(page.getByTestId("market-skill-list")).toBeVisible();
};

test("MK-3: check an ad, add it, get advice, write 'this is wrong', reload, clear", async ({ page, api }, info) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", skills);
  api.answer("/api/v2/market/gap", (call) => ({
    json: {
      rejected: 0,
      items: (call.body as unknown as { targets: object[] }).targets.map((t) => ({ ...t, answered: true, closest: null, say: ["I have not yet done this."], project: { title: "A small invented project", steps: ["Do one thing."], weeks: "1" }, leftOut: [] })),
    },
  }));
  await checkAndAdd(page);
  // CR-100: adding sends nothing; the skills are grouped, all saved ads at once, when the button of Market view is pressed
  expect(api.of("/api/v2/market/skills")).toEqual([]);
  await picture(page, info.project.name, "92-market-added");

  await page.getByRole("link", { name: W.MARKET_SEE }).click();
  await expect(page.getByText(W.MARKET_GROUP_WAITING(1))).toBeVisible();
  await expect(page.getByTestId("market-skill-list")).toHaveCount(0);
  await groupSkills(page);
  // the grouping sends the requirement lines of every saved ad and not a line of the CV
  const sent = api.of("/api/v2/market/skills")[0].body as unknown as { ads: { id: string; requirements: { id: string }[] }[] };
  expect(Object.keys(sent)).toEqual(["ads"]);
  expect(sent.ads).toHaveLength(1);
  expect(sent.ads[0].requirements.map((r) => r.id)).toEqual(["R1", "R2", "R3", "R4", "R5"]); // CR-102: every must-have and nice-to-have that is not a condition, because the AI types each
  await expect(page.getByText(W.MARKET_GROUP_DONE(1, 2))).toBeVisible();
  await expect(page.getByTestId("market-skill-list").locator(":scope > li")).toHaveCount(2);
  await adSummary(page).click();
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
  await adSummary(page).click();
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
  api.answer("/api/v2/market/skills", skills);
  await checkAndAdd(page);
  expect(await page.evaluate(() => window.localStorage.getItem("career-copilot.market"))).not.toBeNull();
  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem("career-copilot.market"))).toBeNull();
});

test("MK-5: when the server asks for the access code, the box opens at the button that was pressed, on the screen", async ({ page, api, guard }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", skills);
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
  api.answer("/api/v2/market/skills", skills);
  await checkAndAdd(page);
  await page.getByRole("link", { name: W.MARKET_SEE }).click();
  await adSummary(page).click();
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
  api.answer("/api/v2/market/skills", skills);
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
  await adSummary(page).click();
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

test("MK-8 (CR-100): the grouping needs the tick; a second ad is waiting for the next grouping; what failed the checks is said, never hidden", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  let round = 0;
  api.answer("/api/v2/market/skills", (call) => skillsWith(call, ++round === 1 ? { unknown: 2, twice: 1, left: 1, unnamed: 0, stray: 0 } : { unknown: 0, twice: 0, left: 0, unnamed: 0, stray: 0 }));
  await checkAndAdd(page);
  await page.getByRole("link", { name: W.MARKET_SEE }).click();
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).uncheck();
  await page.getByRole("button", { name: W.MARKET_GROUP_BUTTON }).click();
  await expect(page.getByText(L.LIVE_TICK_NEEDED)).toBeVisible();
  expect(api.of("/api/v2/market/skills")).toEqual([]);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await groupSkills(page);
  await expect(page.getByText(W.MARKET_GROUP_LEFT_OUT({ twice: 1, left: 1, unnamed: 0, stray: 0 })!)).toBeVisible();
  await expect(page.getByText(W.MARKET_GROUP_IGNORED(2))).toBeVisible();
  await expect(page.getByRole("button", { name: W.MARKET_GROUP_BUTTON })).toHaveCount(0);

  // another saved ad: the names already given stay, and the new ad waits for the next grouping
  await page.evaluate(() => {
    const data = JSON.parse(window.localStorage.getItem("career-copilot.market")!);
    const second = { ...data.ads[0], id: "job-second", rows: data.ads[0].rows.map((r: { quote: string }) => ({ ...r, quote: `${r.quote} again`, skill: null })) };
    window.localStorage.setItem("career-copilot.market", JSON.stringify({ ...data, ads: [...data.ads, second] }));
  });
  await page.reload();
  await expect(page.getByText(W.MARKET_GROUP_WAITING(1))).toBeVisible();
  await expect(page.getByTestId("market-skill-list").locator(":scope > li")).toHaveCount(2);
  await page.getByRole("button", { name: W.MARKET_GROUP_BUTTON }).click();
  await expect(page.getByText(W.MARKET_GROUP_DONE(2, 2))).toBeVisible();
  await expect(page.getByText(W.MARKET_GROUP_IGNORED(2))).toHaveCount(0); // the second pass passed every check: nothing is left to say
  expect((api.of("/api/v2/market/skills")[1].body as unknown as { ads: unknown[] }).ads).toHaveLength(2); // and it was one request for both ads
  expect(round).toBe(2);
});

test("MK-9 (CR-102): each group shows the ad lines in it; a line can be moved and a group renamed, the counts follow, and it is kept in this browser", async ({ page, api }, info) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", skills);
  await checkAndAdd(page);
  await page.getByRole("link", { name: W.MARKET_SEE }).click();
  await groupSkills(page);
  // the language line is counted on its own, not as a skill
  await expect(page.getByTestId("market-kind-list").locator(":scope > li")).toHaveCount(1);
  await expect(page.getByTestId("market-kind-list").locator(":scope > li").first()).toContainText(W.MARKET_KIND_LANGUAGE);
  await expect(page.getByTestId("market-kind-list").locator(":scope > li").first()).toContainText("1 of 1 ad");
  const list = page.getByTestId("market-skill-list");
  await expect(list.locator(":scope > li")).toHaveCount(2);

  // the lines inside a group are the ad's own words
  const excel = list.locator(":scope > li").filter({ has: page.locator("span.font-medium").getByText("Excel", { exact: true }) });
  await excel.getByText(W.MARKET_LINES_SHOW(1)).click();
  await expect(excel.locator("details li")).toHaveCount(1);

  // move the line of People management into Excel: one group is left, with two lines
  const people = list.locator(":scope > li").filter({ has: page.locator("span.font-medium").getByText("People management", { exact: true }) });
  await people.getByText(W.MARKET_LINES_SHOW(1)).click();
  await people.locator("select").selectOption({ label: "Excel" });
  await expect(list.locator(":scope > li")).toHaveCount(1);
  await expect(list.locator(":scope > li").first()).toContainText("Excel");

  // rename it
  await list.getByRole("button", { name: W.MARKET_RENAME }).click();
  await page.getByLabel(W.MARKET_RENAME_LABEL).fill("see https://x.example");
  await page.getByRole("button", { name: W.MARKET_RENAME_SAVE }).click();
  await expect(page.getByText(W.MARKET_NAME_BAD)).toBeVisible();
  await page.getByLabel(W.MARKET_RENAME_LABEL).fill("Spreadsheet work");
  await page.getByRole("button", { name: W.MARKET_RENAME_SAVE }).click();
  await expect(list.locator(":scope > li").first()).toContainText("Spreadsheet work");
  await expect(list.locator(":scope > li")).toHaveCount(1);
  await noSeriousFindings(page);
  await picture(page, info.project.name, "95-market-edit");

  // kept in this browser, and sent nowhere
  await page.reload();
  await expect(page.getByTestId("market-skill-list").locator(":scope > li").first()).toContainText("Spreadsheet work");
  expect(api.of("/api/v2/market/skills")).toHaveLength(1);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check", "/api/v2/market/skills"]);
});

test("MK-10 (CR-107): the advice names the closest CV line behind a 'From your CV' toggle that opens with Enter and Space, and the page has no serious findings", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/skills", skills);
  api.answer("/api/v2/market/gap", (call) => ({
    json: {
      rejected: 0,
      items: (call.body as unknown as { targets: object[] }).targets.map((t) => ({ ...t, answered: true, closest: { id: "L3", text: LIVE_LINES[2] }, say: ["I have not yet done this."], project: { title: "A small invented project", steps: ["Do one thing."], weeks: "1" }, leftOut: [] })),
    },
  }));
  await checkAndAdd(page);
  await page.getByRole("link", { name: W.MARKET_SEE }).click();
  await groupSkills(page);
  await adSummary(page).click();
  await page.getByRole("button", { name: W.MARKET_GAP_BUTTON }).click();
  await expect(page.getByText(W.MARKET_ADVICE_LABEL)).toBeVisible();
  const details = page.locator("details.from-cv").first();
  const toggle = details.locator("summary");
  await expect(toggle).toHaveText(W.MARKET_FROM_CV);
  await expect(details).not.toHaveAttribute("open", "");
  await expect(details.locator("blockquote")).toBeHidden(); // the line is not shown until asked for
  expect((await toggle.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("open", "");
  await expect(details.locator("blockquote")).toContainText(LIVE_LINES[2]);
  await page.keyboard.press("Space");
  await expect(details).not.toHaveAttribute("open", "");
  await toggle.click();
  await noSeriousFindings(page);
});
