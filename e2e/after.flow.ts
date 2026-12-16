import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { build, SETS } from "../playwright.after.config";
import { AFTER_GAPS_TITLE, AFTER_NOT_SAVED, GAP_INVALID } from "../lib/v2/afterCheckWording";
import { ATS_TITLE } from "../lib/v2/ats/wording";
import { interviewBody } from "../lib/v2/interview/handler";
import * as W from "../lib/v2/interview/wording";
import * as L from "../lib/v2/live/wording";
import { gapBody } from "../lib/v2/market/handler";
import * as M from "../lib/v2/market/wording";
import { expect, test } from "./support";
import { LIVE_AD, LIVE_CV, LIVE_LINES, liveReport } from "./v2liveMaterial";

// CR-101: under one checked ad's result: advice for the gaps, interview prep and the link to the CV file check, each with its own switch. Every /api call is answered here; the CV and the ad are invented.

const noSeriousFindings = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);

async function check(page: Page, set: keyof typeof SETS) {
  test.skip(build === "market" && set !== "four", "this build has only the set with the Market view");
  await page.goto(`http://127.0.0.1:${SETS[set].port}/v2`);
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
}

type Sent = { title?: string | null; lines: string[]; targets: { id: string; status: string; quote: string }[] };

function answers(api: { answer: (path: string, give: (call: { body: object }) => { json: unknown }) => void }, report: unknown) {
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/gap", (call) => ({
    json: { rejected: 0, items: (call.body as unknown as Sent).targets.map((t) => ({ ...t, answered: true, closest: null, say: ["I have not yet done this."], project: { title: "A small invented project", steps: ["Do one thing."], weeks: "1" }, leftOut: [] })) },
  }));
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
}

const seen = {
  gapSection: (page: Page) => page.getByRole("heading", { name: AFTER_GAPS_TITLE, level: 2 }),
  interviewSection: (page: Page) => page.getByRole("heading", { name: W.INTERVIEW_TITLE, level: 2 }),
  atsLink: (page: Page) => page.getByRole("link", { name: ATS_TITLE }),
  addToMarket: (page: Page) => page.getByRole("button", { name: M.MARKET_ADD }),
};

test("AF-1: nothing extra under a result when only the version 2 switch is on", async ({ page, api }) => {
  answers(api, await liveReport());
  await check(page, "none");
  await expect(seen.gapSection(page)).toHaveCount(0);
  await expect(seen.interviewSection(page)).toHaveCount(0);
  await expect(seen.atsLink(page)).toHaveCount(0);
  await expect(seen.addToMarket(page)).toHaveCount(0);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check"]);
});

test("AF-2: GAPS_ENABLED alone: the advice comes under the result, with no Market view, nothing saved, no interview, no link", async ({ page, api }) => {
  answers(api, await liveReport());
  await check(page, "gaps");
  await expect(seen.interviewSection(page)).toHaveCount(0);
  await expect(seen.atsLink(page)).toHaveCount(0);
  await expect(seen.addToMarket(page)).toHaveCount(0);
  await expect(page.getByText(AFTER_NOT_SAVED)).toBeVisible();
  await page.getByRole("button", { name: M.MARKET_GAP_BUTTON }).press("Enter");
  await expect(page.getByText(M.MARKET_ADVICE_LABEL)).toBeVisible();
  await expect(seen.gapSection(page)).toBeFocused();
  const sent = api.of("/api/v2/market/gap")[0].body as unknown as Sent;
  expect(Object.keys(sent).sort()).toEqual(["lines", "targets"]);
  expect(sent.lines).toEqual(LIVE_LINES);
  expect(sent.targets.length).toBeGreaterThan(0);
  expect(sent.targets.every((t) => ["missing", "partly"].includes(t.status))).toBe(true);
  expect(await page.evaluate(() => window.localStorage.getItem("career-copilot.market"))).toBeNull();
  await noSeriousFindings(page);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check", "/api/v2/market/gap"]);
});

test("AF-3: INTERVIEW_ENABLED alone: the questions come under the result as h3 headings, with no Market view and nothing saved", async ({ page, api }) => {
  answers(api, await liveReport());
  await check(page, "interview");
  await expect(seen.gapSection(page)).toHaveCount(0);
  await expect(seen.addToMarket(page)).toHaveCount(0);
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).press("Enter");
  await expect(page.getByText(W.INTERVIEW_LABEL)).toBeVisible();
  await expect(seen.interviewSection(page)).toBeFocused();
  await expect(page.getByRole("heading", { name: "How would you describe this work?", level: 3 })).toBeVisible();
  const sent = api.of("/api/v2/interview")[0].body as unknown as Sent;
  expect(Object.keys(sent).sort()).toEqual(["lines", "targets", "title"]);
  expect(await page.evaluate(() => window.localStorage.getItem("career-copilot.market"))).toBeNull();
  await noSeriousFindings(page);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check", "/api/v2/interview"]);
});

test("AF-4: ATS_ENABLED alone: the link to the CV file check, and nothing else", async ({ page, api }) => {
  answers(api, await liveReport());
  await check(page, "ats");
  await expect(seen.gapSection(page)).toHaveCount(0);
  await expect(seen.interviewSection(page)).toHaveCount(0);
  const opened = page.context().waitForEvent("page"); // CR-108: the link opens a new tab, so that the result stays
  await seen.atsLink(page).click();
  const tab = await opened;
  await expect(tab).toHaveURL(/\/v2\/ats$/);
  await expect(tab.getByRole("heading", { name: ATS_TITLE, level: 1 })).toBeVisible();
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check"]);
});

test("AF-5: the three together, without the Market view: both requests, each once, and the link", async ({ page, api }) => {
  answers(api, await liveReport());
  await check(page, "three");
  await expect(seen.addToMarket(page)).toHaveCount(0);
  await expect(seen.atsLink(page)).toBeVisible();
  await page.getByRole("button", { name: M.MARKET_GAP_BUTTON }).click();
  await expect(page.getByText(M.MARKET_ADVICE_LABEL)).toBeVisible();
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).click();
  await expect(page.getByText(W.INTERVIEW_LABEL)).toBeVisible();
  await expect(page.getByRole("button", { name: M.MARKET_GAP_BUTTON })).toHaveCount(0);
  await noSeriousFindings(page);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check", "/api/v2/market/gap", "/api/v2/interview"]);
});

test("AF-6: all four: with the Market view on, advice and questions are asked in it, so only its button and the link stand under the result", async ({ page, api }) => {
  test.skip(build !== "market", "runs with the build that has the Market view on");
  answers(api, await liveReport());
  await check(page, "four");
  await expect(seen.addToMarket(page)).toBeVisible();
  await expect(seen.gapSection(page)).toHaveCount(0);
  await expect(seen.interviewSection(page)).toHaveCount(0);
  await expect(seen.atsLink(page)).toBeVisible();
  await noSeriousFindings(page);
});

test("AF-7: without the tick nothing is sent, and a refusal is said where the button is", async ({ page, api, guard }) => {
  test.skip(build === "market", "this build has only the set with the Market view");
  answers(api, await liveReport());
  api.answer("/api/v2/interview", () => ({ status: 429, json: { error: W.INTERVIEW_DAILY_CAP_REACHED } }));
  guard.expectStatus(429);
  await check(page, "three");
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).uncheck();
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).click();
  await expect(page.getByText(L.LIVE_TICK_NEEDED)).toBeVisible();
  expect(api.of("/api/v2/interview")).toEqual([]);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).click();
  await expect(page.getByText(W.INTERVIEW_DAILY_CAP_REACHED)).toBeVisible();
  await expect(page.getByRole("button", { name: W.INTERVIEW_BUTTON })).toBeVisible();
});

test("AF-8: the access code box opens under the button that was pressed", async ({ page, api, guard }) => {
  test.skip(build === "market", "this build has only the set with the Market view");
  answers(api, await liveReport());
  api.answer("/api/v2/market/gap", () => ({ status: 401, json: { error: "access" } }));
  guard.expectStatus(401);
  await check(page, "gaps");
  await page.getByRole("button", { name: M.MARKET_GAP_BUTTON }).click();
  await expect(page.getByLabel("Access code")).toBeInViewport();
});

// CR-105b: the stand-in applies the ROUTE'S OWN body check (the schemas the two handlers use) to what the real page sends, from a CV that has a contact line, and answers 400 with the route's sentence when the
// check refuses. So a change of the page's request, or of the route's check, that stops them fitting together fails here, not on the owner's run.
test("AF-9: the requests the real page sends for advice and for interview prep pass the route's own check", async ({ page, api }) => {
  test.skip(build === "market", "this build has only the set with the Market view");
  const report = await liveReport();
  answers(api, report);
  api.answer("/api/v2/market/gap", (call) => {
    if (!gapBody.safeParse(call.body).success) return { status: 400, json: { error: GAP_INVALID } };
    return { json: { rejected: 0, items: (call.body as unknown as Sent).targets.map((t) => ({ ...t, answered: true, closest: null, say: ["I have not yet done this."], project: { title: "A small invented project", steps: ["Do one thing."], weeks: "1" }, leftOut: [] })) } };
  });
  api.answer("/api/v2/interview", (call) => {
    if (!interviewBody.safeParse(call.body).success) return { status: 400, json: { error: W.INTERVIEW_INVALID } };
    const { targets } = call.body as unknown as Sent;
    return { json: { asked: 8, dropped: 7, rejected: 0, items: [{ id: "Q1", requirement: targets[0].id, kind: "strength", status: "met", quote: targets[0].quote, summary: "invented", question: "How would you describe this work?", outline: [{ id: "L1", text: LIVE_LINES[0], say: "Say what it was for" }] }] } };
  });
  await page.goto(`http://127.0.0.1:${SETS.three.port}/v2`);
  // a CV with a contact line, as most real ones have: the page removes the contact details before it sends
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(`Jane Sample\njane.sample@example.com | +49 30 0000000 | Berlin\n${LIVE_CV}`);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  await page.getByRole("button", { name: M.MARKET_GAP_BUTTON }).click();
  await expect(page.getByText(M.MARKET_ADVICE_LABEL)).toBeVisible();
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).click();
  await expect(page.getByText(W.INTERVIEW_LABEL)).toBeVisible();
  await expect(page.getByText(GAP_INVALID)).toHaveCount(0);
  await expect(page.getByText(W.INTERVIEW_INVALID)).toHaveCount(0);
  for (const path of ["/api/v2/market/gap", "/api/v2/interview"]) {
    const sent = api.of(path)[0].body as unknown as Sent;
    expect(sent.lines.some((l) => /@|\+49/.test(l)), `${path}: no contact detail leaves the page`).toBe(false);
  }
});

// CR-117: a point whose hint the hint rule refused is shown with its CV line alone, no hint: the line is open, there is no empty paragraph, and it reads cleanly in the page (a German CV line and an English one; the
// page's own words are English). The answer is the route's own shape, as the checked route would return it.
test("AF-10: a line without a hint: its toggle is open and shows the line; a line with a hint keeps its toggle closed", async ({ page, api }) => {
  answers(api, await liveReport());
  const GERMAN = "Kaufmann für Spedition und Logistikdienstleistung, Handelskammer Hannover, 2012 - 2015";
  api.answer("/api/v2/interview", (call) => {
    const { targets } = call.body as unknown as Sent;
    return {
      json: {
        asked: 8,
        dropped: 7,
        rejected: 0,
        items: [
          {
            id: "Q1",
            requirement: targets[0].id,
            kind: "strength",
            status: "met",
            quote: targets[0].quote,
            summary: "invented",
            question: "How would you describe this work?",
            outline: [
              { id: "L13", text: GERMAN, say: null },
              { id: "L1", text: LIVE_LINES[0], say: null },
              { id: "L2", text: LIVE_LINES[1], say: `Describe ${LIVE_LINES[1].toLowerCase()}` },
            ],
          },
        ],
      },
    };
  });
  await check(page, "interview");
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).press("Enter");
  await expect(page.getByText(W.INTERVIEW_LABEL)).toBeVisible();
  const list = page.getByRole("list").filter({ has: page.locator("details.from-cv") }).first();
  const toggles = list.locator("details.from-cv");
  await expect(toggles).toHaveCount(3);
  // the two lines without a hint are open and readable without a click; the one with a hint is closed
  await expect(toggles.nth(0)).toHaveAttribute("open", "");
  await expect(toggles.nth(1)).toHaveAttribute("open", "");
  await expect(toggles.nth(2)).not.toHaveAttribute("open", "");
  await expect(page.getByText(`${W.INTERVIEW_LINE("L13")}: “${GERMAN}”`)).toBeVisible();
  await expect(page.getByText(`${W.INTERVIEW_LINE("L1")}: “${LIVE_LINES[0]}”`)).toBeVisible();
  await expect(page.getByText(`${W.INTERVIEW_LINE("L2")}: “${LIVE_LINES[1]}”`)).not.toBeVisible();
  // no empty paragraph, no stray word, and the toggle can still be closed and opened with the keyboard
  await expect(list.locator("p:empty")).toHaveCount(0);
  await expect(list).not.toContainText(/\b(null|undefined)\b/);
  const first = toggles.nth(0).locator("summary");
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(toggles.nth(0)).not.toHaveAttribute("open", "");
  await page.keyboard.press("Space");
  await expect(toggles.nth(0)).toHaveAttribute("open", "");
  // nothing sticks out sideways (the whole-page layout rules of goodLayout are not used here: the label above the questions, a sentence the owner approved, is one 143-character line on a wide screen, which they refuse; that is older than this change)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  const small = await list.locator("details.from-cv p").evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)).filter((px) => px < 13));
  expect(small).toEqual([]);
  await noSeriousFindings(page);
});
