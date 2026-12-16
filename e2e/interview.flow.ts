import { mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import * as W from "../lib/v2/interview/wording";
import * as L from "../lib/v2/live/wording";
import * as M from "../lib/v2/market/wording";
import { expect, goodLayout, test } from "./support";
import { LIVE_AD, LIVE_CV, LIVE_LINES, liveReport } from "./v2liveMaterial";

// CR-90: interview prep with the switches on. Every /api call is answered here; the CV and the ads are invented.

const picture = async (page: Page, project: string, name: string) => {
  mkdirSync(`e2e/screenshots/${project}`, { recursive: true });
  await page.screenshot({ path: `e2e/screenshots/${project}/${name}.png`, fullPage: true });
  await goodLayout(page, name);
};
const noSeriousFindings = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);

test("IV-1: the demo: three invented ads, 8 questions each, every outline with the owner's sentence, and nothing is sent", async ({ page, api }, info) => {
  await page.goto("/v2/interview/demo");
  await expect(page.getByRole("heading", { name: W.INTERVIEW_TITLE, level: 1 })).toBeVisible();
  await expect(page.getByText(W.INTERVIEW_DEMO_NOTE)).toBeVisible();
  await expect(page.getByTestId("interview-questions")).toHaveCount(3);
  await page.getByText("Operations Analyst, Quillon Foods Ltd", { exact: true }).click();
  const first = page.getByTestId("interview-questions").first();
  await expect(first.locator(":scope > li")).toHaveCount(8);
  await expect(page.getByText(W.INTERVIEW_OWN_WORDS)).toHaveCount(3); // CR-107: once above each list, not under each question
  await expect(first.getByText(W.INTERVIEW_OWN_WORDS)).toHaveCount(0);
  // CR-107: the CV line sits behind a "From your CV" toggle; it opens and closes with Enter and Space
  const toggle = first.locator("summary", { hasText: W.INTERVIEW_FROM_CV }).first();
  await expect(toggle).toBeVisible();
  const box = await toggle.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  const details = first.locator("details.from-cv").first();
  await expect(details).not.toHaveAttribute("open", "");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("open", "");
  await page.keyboard.press("Space");
  await expect(details).not.toHaveAttribute("open", "");
  for (const summary of await first.locator("summary").all()) await summary.click();
  await expect(first).toContainText("CV line 3: “Wrote SQL queries to reconcile order data across three warehouses”");
  await picture(page, info.project.name, "95-interview-demo");
  await noSeriousFindings(page);
  expect(api.calls).toEqual([]);
});

async function checkAddAndOpen(page: Page) {
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  await page.getByRole("button", { name: M.MARKET_ADD }).click();
  await page.getByRole("link", { name: M.MARKET_SEE }).click();
  await page.locator("summary").first().click();
}

type Sent = { title: string | null; lines: string[]; targets: { id: string; status: string; quote: string }[] };

test("IV-2: from a saved ad: press once, get the questions, note one as wrong, reload, remove the ad", async ({ page, api }, info) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/interview", (call) => {
    const { targets } = call.body as unknown as Sent;
    return {
      json: {
        asked: 8,
        dropped: 7,
        rejected: 0,
        items: [{ id: "Q1", requirement: targets[0].id, kind: "strength", status: "met", quote: targets[0].quote, summary: "invented", question: "How would you describe this work?", outline: [{ id: "L1", text: LIVE_LINES[0], say: "Say what it was for" }] }],
      },
    };
  });
  await checkAddAndOpen(page);
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).press("Enter");
  await expect(page.getByText(W.INTERVIEW_LABEL)).toBeVisible();
  await expect(page.getByRole("heading", { name: W.INTERVIEW_TITLE })).toBeFocused();
  await expect(page.getByText(W.INTERVIEW_DROPPED(7, 8))).toBeVisible();
  await expect(page.getByText(W.INTERVIEW_OWN_WORDS)).toBeVisible();

  const sent = api.of("/api/v2/interview")[0].body as unknown as Sent;
  expect(Object.keys(sent).sort()).toEqual(["lines", "targets", "title"]);
  expect(sent.lines).toEqual(LIVE_LINES);
  expect(sent.targets.length).toBeGreaterThan(0);
  expect(sent.targets.every((t) => ["met", "partly", "missing"].includes(t.status))).toBe(true);

  const questions = page.getByTestId("interview-questions");
  await questions.getByRole("button", { name: M.MARKET_WRONG }).click();
  await page.getByLabel(M.MARKET_WRONG_LABEL).fill("An invented note.");
  await page.getByRole("button", { name: M.MARKET_WRONG_SAVE }).click();
  await picture(page, info.project.name, "96-interview-questions");
  await noSeriousFindings(page);

  await page.reload();
  await page.locator("summary").first().click();
  await expect(page.getByTestId("interview-questions").getByText(`${M.MARKET_NOTE}: An invented note.`)).toBeVisible();
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check", "/api/v2/interview"]); // CR-100: adding an ad sends nothing
  await page.getByRole("button", { name: M.MARKET_CLEAR }).click();
  await expect(page.getByText(W.INTERVIEW_CLEAR_ASK)).toBeVisible();
  await page.getByRole("button", { name: M.MARKET_CLEAR_NO }).click();
  await page.getByRole("button", { name: M.MARKET_REMOVE }).click();
  expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem("career-copilot.market")!).interviews)).toEqual({});
});

test("IV-3: without the tick nothing is sent, and a refusal is said where the button is", async ({ page, api, guard }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/interview", () => ({ status: 429, json: { error: W.INTERVIEW_DAILY_CAP_REACHED } }));
  guard.expectStatus(429);
  await checkAddAndOpen(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).uncheck();
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).click();
  await expect(page.getByText(L.LIVE_TICK_NEEDED)).toBeVisible();
  expect(api.of("/api/v2/interview")).toEqual([]);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).click();
  await expect(page.getByText(W.INTERVIEW_DAILY_CAP_REACHED)).toBeVisible();
});

test("IV-4: the access code box and a failure appear at the button that was pressed, also under 8 questions", async ({ page, api, guard }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/interview", () => ({ status: 401, json: { error: "access" } }));
  api.answer("/api/v2/market/gap", () => ({ status: 401, json: { error: "access" } }));
  guard.expectStatus(401, 2);
  await checkAddAndOpen(page);
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).click();
  await expect(page.getByLabel("Access code")).toBeInViewport();
  await expect(page.getByLabel("Access code")).toHaveCount(1);
  // eight long questions saved: the box of the button above them must not open below them
  await page.evaluate(() => {
    const data = JSON.parse(window.localStorage.getItem("career-copilot.market")!);
    const items = Array.from({ length: 8 }, (_, i) => ({ id: `Q${i + 1}`, requirement: "R1", kind: "strength", status: "met", quote: "Excel", summary: "Excel", question: `How would you describe invented work number ${i + 1}?`, outline: [] }));
    data.interviews = { [data.ads[0].id]: { asked: 8, dropped: 0, rejected: 0, items } };
    window.localStorage.setItem("career-copilot.market", JSON.stringify(data));
  });
  await page.reload();
  await page.locator("summary").first().click();
  await page.getByRole("button", { name: M.MARKET_GAP_BUTTON }).click();
  await expect(page.getByLabel("Access code")).toBeInViewport();
});

test("IV-5: when no question passes the check, it is said, and the button stays", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/interview", () => ({ json: { asked: 8, dropped: 8, rejected: 0, items: [] } }));
  await checkAddAndOpen(page);
  const button = page.getByRole("button", { name: W.INTERVIEW_BUTTON });
  await button.press("Enter");
  await expect(page.getByText(W.INTERVIEW_NONE)).toBeVisible();
  await expect(button).toBeFocused();
  expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem("career-copilot.market")!).interviews)).toBeUndefined();
});
