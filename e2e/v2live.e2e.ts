import { DELETE_ALL_DONE } from "../app/deleteAll";
import { DEMO_ADS } from "../lib/demo/data";
import * as D from "../lib/v2/demo/wording";
import { CLAIM_C1, HEADING_CONTROLS, HEADING_COOKIES, HEADING_DEMO, HEADING_LEAVES, HEADING_LOGGED, HEADING_PROCESSORS, HEADING_STORED, LABEL_BACK_TO_APP, LINK_PRIVACY } from "../lib/privacy/messages";
import { V2_HEADING_LIMITS, V2_HEADING_LINK, V2_J2, V2_P1 } from "../lib/privacy/messagesV2";
import { ACCESS_HEADER, ACCESS_LABEL, ACCESS_NOTE, NEED_CODE_MESSAGE, USE_CODE_LABEL } from "../lib/ai/accessMessages";
import { FOOTER_BUILDING } from "../lib/shell/footer";
import { THEME_DARK, THEME_NAME, THEME_REMOVED_TOO, TOP_DEMO } from "../lib/shell/wording";
import * as L from "../lib/v2/live/wording";
import { LINK_BLOCKED, LINK_LEFT_OUT, LINK_READ_BUTTON, LINK_READ_PRIVACY, LINK_TEXT_READ } from "../lib/joblink/messages";
import { CREDITS_USED_UP } from "../lib/v2/live/config";
import { LONG_L3, longLineReport } from "./cr107Material";
import { bothReport, HEADER_AD_TEXT, headerReport, logisticsOnlyReport } from "./cr106Material";
import { conditionReport, LIVE_AD, LIVE_CV, LIVE_LINES, liveReport, noMustReport, otherReport, typoReport, yearsReport, GERMAN_AD, GERMAN_CV, germanReport, datesReport } from "./v2liveMaterial";
import * as P from "../lib/v2/plan/wording";
import * as C from "../lib/v2/decides/wording";
import AxeBuilder from "@axe-core/playwright";
import { CLEAR_CV, LAST_AD, LAST_CV_NOTE } from "../lib/v2/live/frontWording";
import { expect, goodLayout, halfEmptyText, scan, snap, storageNames, test } from "./support";

const noSeriousFindings = async (page: import("@playwright/test").Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);

// CR-54 part C: version 2 in the app with the switch on (V2_ENABLED=true; playwright.v2live.config.ts builds and starts the server that way). The front page "/" shows the v2 flow, "Check my fit" makes ONE
// request to /api/v2/check, and the page shows the verdict, each requirement with its status, its reason and its cited CV lines, and the qualities apart with their hints. The AI service is a stand-in
// (the report is made by the real pipeline from invented answers); nothing reaches a network. Every project: desktop and phone, light and dark.

async function fill(page: import("@playwright/test").Page) {
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
}

test("V2L-1: with the switch on, the front page is the v2 flow and nothing is sent by looking", async ({ page, api }, info) => {
  await page.goto("/");
  expect(new URL(page.url()).pathname).toBe("/");
  await expect(page.getByRole("heading", { name: L.LIVE_HERO_TITLE, level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: L.LIVE_NEXT_AD })).toBeDisabled();
  await snap(page, info, "60-v2live-start");
  await scan(page, info, "60-v2live-start");
  expect(api.calls).toEqual([]);
});

test("V2L-2: paste a CV and an ad, tick, 'Check my fit': one request, then the verdict, the statuses, the reasons, the cited lines and the qualities apart", async ({ page, api }, info) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  await fill(page);
  await expect(page.getByText(L.LIVE_INFO)).toBeVisible();
  await snap(page, info, "61-v2live-ad");
  await scan(page, info, "61-v2live-ad");

  // no tick: nothing is sent
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByText(L.LIVE_TICK_NEEDED)).toBeVisible();
  expect(api.calls).toEqual([]);

  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toHaveText("Long shot");
  expect(api.of("/api/v2/check")).toHaveLength(1);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check"]);
  expect(api.of("/api/v2/check")[0].body).toEqual({ lines: LIVE_LINES, adText: LIVE_AD });

  // the counts, by hand: 4 must-haves, 2 met, 1 partly, 1 missing, none unjudged
  // CR-81: the heading and the cards say them; the sentence that said them a third time is gone, and with none unjudged nothing is said of it
  await expect(page.getByText(/Of \d+ must-have requirements?:/)).toHaveCount(0);
  await expect(page.getByText("could not be judged")).toHaveCount(0);
  await expect(page.getByText(L.LIVE_BLOCKER_LANGUAGE)).toBeVisible();
  await expect(page.getByText(L.LIVE_DROPPED(1))).toBeVisible();

  // each requirement: status, the ad's words, the reason, the cited CV lines
  const rows = page.locator("li.live-row");
  await expect(rows).toHaveCount(4);
  const excel = rows.filter({ hasText: "Excel and SQL" });
  await expect(excel).toHaveAttribute("data-status", "met");
  await expect(excel).toContainText(L.LIVE_STATUS.met);
  await expect(excel).toContainText("Excel and SQL are used for the weekly reports.");
  await expect(excel.getByText(L.LIVE_BY_AI, { exact: true })).toHaveCount(1); // CR-55 C: the model's reason is labelled
  await expect(excel).toContainText("L3: Built weekly sales reports in Excel and SQL");
  const german = rows.filter({ hasText: "Fluent German (C1)" });
  await expect(german).toHaveAttribute("data-status", "missing");
  await expect(german).toContainText("Your CV gives a lower level than the ad asks.");
  await expect(german.getByText(L.LIVE_BY_RULE, { exact: true })).toHaveCount(1); // CR-55 C: code's reason is labelled "Checked by code"
  await expect(german.getByText(L.LIVE_BY_AI, { exact: true })).toHaveCount(0);
  await expect(german.getByText(L.LIVE_CITED)).toHaveCount(0);
  const lead = rows.filter({ hasText: "Experience leading a team of ten" });
  await expect(lead).toHaveAttribute("data-status", "partly");
  await expect(lead).toContainText("L2: 2021-2024 Data analyst, Sample Foods GmbH");
  const hours = rows.filter({ hasText: "20 hours a week" });
  await expect(hours).toHaveAttribute("data-status", "met");
  await expect(hours).toContainText("L5: Based in Berlin, available 10 to 40 hours a week");

  // the quality is apart, never in the list of requirements. CR-81: with no "lines that may hint at it", which no code can check
  const qualities = page.locator("#qualities");
  await expect(qualities.getByRole("heading", { name: L.LIVE_QUALITIES_TITLE })).toBeVisible();
  await expect(qualities).toContainText("A team player");
  await expect(qualities).not.toContainText(L.LIVE_HINTS);
  await expect(qualities).not.toContainText("Built weekly sales reports in Excel and SQL");
  await expect(rows.filter({ hasText: "A team player" })).toHaveCount(0);
  await snap(page, info, "62-v2live-report");
  await scan(page, info, "62-v2live-report");
});

test("V2L-3: the credits stop and the daily cap are shown in the owner's words, and the page stays usable", async ({ page, api, guard }) => {
  guard.expectStatus(503, 1);
  guard.expectStatus(429, 1);
  api.answer("/api/v2/check", (_call, n) => (n === 1 ? { status: 503, json: { error: CREDITS_USED_UP } } : { status: 429, json: { error: L.DAILY_CAP_REACHED } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByRole("alert").filter({ hasText: CREDITS_USED_UP })).toBeVisible();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByRole("alert").filter({ hasText: L.DAILY_CAP_REACHED })).toBeVisible();
  await expect(page.getByRole("button", { name: L.LIVE_CHECK })).toBeEnabled();
});

// CR-56 B10: the same ad box takes a job link. Worked out by hand: a link alone shows the privacy sentence and "Read this link", and "Check my fit" is off; "Read this link" makes ONE request (/api/link) and puts the text in the box;
// no tick is asked for it; nothing goes to /api/v2/check until the visitor, having seen the text, ticks and presses "Check my fit", and then the body holds the TEXT, not the link.
test("V2L-4: a link in the ad box is read into text first; 'Check my fit' sends the text the visitor saw", async ({ page, api }) => {
  const report = await liveReport();
  const link = "https://careers.example.org/jobs/line-cook";
  api.answer("/api/link", () => ({ json: { text: LIVE_AD, via: "page" } }));
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(link);
  await expect(page.getByText(LINK_READ_PRIVACY)).toBeVisible();
  await expect(page.getByRole("button", { name: L.LIVE_CHECK })).toBeDisabled();
  expect(api.calls).toEqual([]);

  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(page.getByLabel(L.LIVE_AD_LABEL)).toHaveValue(LIVE_AD);
  await expect(page.getByText(LINK_TEXT_READ)).toBeVisible();
  expect(api.calls.map((c) => c.path)).toEqual(["/api/link"]);
  expect(api.of("/api/link")[0].body).toEqual({ url: link });

  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toHaveText("Long shot");
  expect(api.of("/api/v2/check")).toHaveLength(1);
  expect(api.of("/api/v2/check")[0].body).toEqual({ lines: LIVE_LINES, adText: LIVE_AD });
});

// CR-60 E: "Delete everything saved on this device" on version 2. What version 2 keeps in the browser: the Light or Dark choice (localStorage), the access code and the tick (this tab), and nothing else; the
// saved profile and ads version 1 kept in this browser (the database "career-copilot") are still there. All of it goes; after a reload nothing is kept. By hand: one profile and one ad are put in the database
// (invented), Dark is chosen, the tick given and a code typed after a 401; then 1 + 1 records, 1 localStorage key; after the delete and a reload: 0 + 0 records, no key, the tick off, and the next check carries no code.
// The tab's own storage is never opened: the tick and the code are checked by what the page does.
const records = (page: import("@playwright/test").Page) =>
  page.evaluate(
    () =>
      new Promise<number[]>((resolve, reject) => {
        const open = indexedDB.open("career-copilot");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const t = db.transaction(["profile", "jobs"]);
          const counts = [t.objectStore("profile").count(), t.objectStore("jobs").count()];
          t.oncomplete = () => {
            db.close();
            resolve(counts.map((c) => c.result));
          };
        };
      }),
  );
const seed = (page: import("@playwright/test").Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("career-copilot");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const t = db.transaction(["profile", "jobs"], "readwrite");
          t.objectStore("profile").put({ note: "an invented saved profile" }, "current");
          t.objectStore("jobs").put({ note: "an invented saved ad" }, "invented-ad");
          t.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      }),
  );
const localKeys = (page: import("@playwright/test").Page) => page.evaluate(() => Object.keys(window.localStorage));
const DELETE = "Delete everything saved on this device";

test("V2L-5: keep something on version 2, delete everything, reload: nothing is kept", async ({ page, api, guard }) => {
  const report = await liveReport();
  guard.expectStatus(401, 1);
  api.answer("/api/v2/check", (_call, n) => (n === 1 ? { status: 401, json: { error: "no code" } } : { json: { report } }));
  await page.goto("/v2");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  await seed(page);
  if (page.viewportSize()!.width < 500) await page.getByRole("combobox", { name: THEME_NAME }).selectOption({ label: THEME_DARK });
  else await page.getByRole("button", { name: THEME_DARK, exact: true }).click();
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await page.getByLabel(ACCESS_LABEL).fill("test-only-code");
  await page.getByRole("button", { name: USE_CODE_LABEL }).click();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toHaveText("Long shot");
  expect(api.of("/api/v2/check")[1].headers[ACCESS_HEADER]).toBe("test-only-code");
  expect(await records(page)).toEqual([1, 1]);
  expect(await localKeys(page)).toEqual(["career-copilot.theme"]);

  // Cancel keeps everything
  await page.getByRole("button", { name: DELETE }).click();
  await expect(page.getByText("Delete the saved profile, the saved ads, the applications board and everything else saved on this device?")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  expect(await records(page)).toEqual([1, 1]);

  await page.getByRole("button", { name: DELETE }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(page.getByText(`${DELETE_ALL_DONE} ${THEME_REMOVED_TOO}`)).toBeVisible();
  await expect(page.getByTestId("verdict-level")).toHaveCount(0); // the report held in the page is gone
  expect(await records(page)).toEqual([0, 0]);
  expect(await localKeys(page)).toEqual([]);

  await page.reload();
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  expect(await records(page)).toEqual([0, 0]);
  expect(await localKeys(page)).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /./);
  await expect(page.getByLabel("Your CV text (what was read from the file, or paste it here)")).toHaveValue("");
  await fill(page);
  await expect(page.getByRole("checkbox", { name: L.LIVE_TICK })).not.toBeChecked();
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toHaveText("Long shot");
  expect(api.of("/api/v2/check")[2].headers[ACCESS_HEADER]).toBeUndefined();
});

// CR-61b B: version 2's size limits on the page, by hand: a CV of 8,000 characters (80 lines of 100) goes on to the ad, 8,001 keeps the button off; an ad of 8,000 characters can be checked, 8,001 cannot.
// Nothing at all is sent while it is typed and refused.
test("V2L-6: a CV or an ad over 8,000 characters is turned away on the page, before anything is sent", async ({ page, api }) => {
  const line = "kept made-up records ".repeat(6).slice(0, 99) + ".";
  const cv8000 = Array.from({ length: 80 }, () => line).join("\n");
  const ad8000 = "made-up advertisement ".repeat(400).slice(0, 7999) + ".";
  await page.goto("/v2");
  const cvBox = page.getByLabel("Your CV text (what was read from the file, or paste it here)");
  const next = page.getByRole("button", { name: L.LIVE_NEXT_AD });
  await cvBox.fill(`${cv8000}\nx`);
  await expect(page.getByText(L.LIVE_CV_TOO_LONG(8001))).toBeVisible();
  await expect(next).toBeDisabled();
  await cvBox.fill(cv8000);
  await expect(page.getByText("What will be sent (80 lines, 8,000 characters)")).toBeVisible();
  await expect(next).toBeEnabled();
  await next.click();

  const adBox = page.getByLabel(L.LIVE_AD_LABEL);
  const check = page.getByRole("button", { name: L.LIVE_CHECK });
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await adBox.fill(`${ad8000}x`);
  await expect(page.getByText(L.LIVE_AD_TOO_LONG)).toBeVisible();
  await expect(check).toBeDisabled();
  await adBox.fill(ad8000);
  await expect(page.getByText(L.LIVE_AD_TOO_LONG)).toHaveCount(0);
  await expect(check).toBeEnabled();
  expect(api.calls).toEqual([]);
});

// CR-62 B: with the switch on, /privacy is version 2's page, reached by the page's own link or by its address; version 2's own address leads back to /privacy; "Back to the app" is version 2.
test("V2L-7: the privacy page follows the switch", async ({ page, api }) => {
  const headings = [HEADING_LEAVES, HEADING_PROCESSORS, HEADING_STORED, V2_HEADING_LIMITS, HEADING_LOGGED, V2_HEADING_LINK, HEADING_COOKIES, HEADING_CONTROLS, HEADING_DEMO];
  const shown = async () => {
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.locator("main:visible").getByRole("heading", { level: 2 })).toHaveText(headings);
    await expect(page.getByText(V2_P1)).toBeVisible();
    await expect(page.getByText(V2_J2)).toBeVisible();
    await expect(page.getByText(CLAIM_C1)).toHaveCount(0);
  };
  await page.goto("/");
  await page.locator(".topbar").getByRole("link", { name: LINK_PRIVACY }).click();
  await shown();
  await goodLayout(page, "v2 privacy");
  await page.getByRole("link", { name: LABEL_BACK_TO_APP }).click();
  await expect(page.getByRole("button", { name: L.LIVE_NEXT_AD })).toBeVisible();
  await page.goto("/privacy");
  await shown();
  await page.goto("/privacy/v2");
  await shown();
  expect(api.calls).toEqual([]);
});

// CR-62 C: a file over version 2's limit gets version 2's words, whether or not it is also over version 1's 12,000. By hand: 80 lines of 100 and "x" are 8,001; 125 lines are 12,500.
test("V2L-8: a CV file over 8,000 characters is turned away with version 2's words", async ({ page, api }) => {
  const line = "kept made-up records ".repeat(6).slice(0, 99) + ".";
  const lines = (n: number) => Array.from({ length: n }, () => line).join("\n");
  const choose = (body: string) => page.locator("#cv-file").setInputFiles({ name: "made-up.txt", mimeType: "text/plain", buffer: Buffer.from(body) });
  const box = page.getByLabel("Your CV text (what was read from the file, or paste it here)");
  await page.goto("/v2");
  // CR-63 C: this button is drawn only after a browser effect has run, so the page is listening: a file picked before that was lost
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  await choose(`${lines(80)}\nx`);
  await expect(page.getByRole("alert").filter({ hasText: L.LIVE_CV_TOO_LONG(8001) })).toBeVisible();
  await expect(box).toHaveValue("");
  await choose(lines(125));
  await expect(page.getByRole("alert").filter({ hasText: L.LIVE_CV_TOO_LONG(12500) })).toBeVisible();
  await choose(lines(80));
  await expect(box).toHaveValue(lines(80));
  await expect(page.getByRole("alert").filter({ hasText: "Too long" })).toHaveCount(0);
  expect(api.calls).toEqual([]);
});

// CR-62b: the link reader's other cases, moved here from version 1's page (which no longer reads links). By hand: a refused link keeps the link in the box, says why and sends nothing to the AI; text that only
// holds a link is not a link; a change to the text read takes the note away; a 401 shows the Access code box.
const openAd = async (page: import("@playwright/test").Page) => {
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  return page.getByLabel(L.LIVE_AD_LABEL);
};
const JOB_LINK = "https://careers.example.org/jobs/line-cook";

test("V2L-9: a link that cannot be read keeps the link in the box and says why", async ({ page, api, guard }) => {
  guard.expectStatus(422);
  api.answer("/api/link", () => ({ status: 422, json: { error: LINK_BLOCKED, code: "blocked-site" } }));
  const box = await openAd(page);
  await box.fill(JOB_LINK);
  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: LINK_BLOCKED })).toBeVisible();
  await expect(box).toHaveValue(JOB_LINK);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/link"]);
});

test("V2L-10: text with a link in it is only text, and a change to the text read takes the note away", async ({ page, api }) => {
  api.answer("/api/link", () => ({ json: { text: LIVE_AD, via: "page" } }));
  const box = await openAd(page);
  await box.fill(`${LIVE_AD}\nMore: https://careers.example.org/more`);
  await expect(page.getByRole("button", { name: LINK_READ_BUTTON, exact: true })).toHaveCount(0);
  await expect(page.getByText(LINK_READ_PRIVACY)).toHaveCount(0);
  expect(api.calls).toEqual([]);
  await box.fill(JOB_LINK);
  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(page.getByText(LINK_TEXT_READ)).toBeVisible();
  await box.fill(`${LIVE_AD}\nStart: as soon as possible.`);
  await expect(page.getByText(LINK_TEXT_READ)).toHaveCount(0);
});

test("V2L-11: with no access code the link read shows the Access code box", async ({ page, api, guard }) => {
  guard.expectStatus(401);
  api.answer("/api/link", () => ({ status: 401, json: { error: "x" } }));
  const box = await openAd(page);
  await box.fill(JOB_LINK);
  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(page.getByText(NEED_CODE_MESSAGE).first()).toBeVisible();
  await expect(box).toHaveValue(JOB_LINK);
  expect(api.of("/api/link")).toHaveLength(1);
});

// CR-63 B: the pages whose words follow the switch, each as a whole page: every word, label, folded text, tab title and description, against e2e/text-baseline.json. The stored words 63 to 66 were made by
// hand from version 1's own (24-plans, 33-board-empty, 12-demo, 34-demo-board) and the owner's approved replacements, before the pages changed. Off, version 1's runs compare the same pages unchanged.
test("V2L-12: /plans: the free plan keeps the fit report only", async ({ page, api }, info) => {
  await page.goto("/plans");
  await expect(page.locator("main:visible .plans > section").nth(0).getByRole("listitem")).toHaveText(["Fit report with your CV line as proof"]);
  await snap(page, info, "63-v2live-plans");
  expect(api.calls).toEqual([]);
});

test("V2L-13: /applications with nothing saved", async ({ page, api }, info) => {
  await page.goto("/applications");
  await expect(page.getByText("No saved ads on this device.", { exact: true })).toBeVisible();
  await expect(page.getByText("No profile is saved on this device, so no fit level is shown.", { exact: true })).toBeVisible();
  await snap(page, info, "64-v2live-board-empty");
  expect(api.calls).toEqual([]);
});

// CR-73: /demo is version 2's own demo now (the stored words 65 were recorded again for it); the demo's board is version 1's and is no longer linked from it.
test("V2L-14: /demo as it opens, and version 1's demo board by its address", async ({ page, api }, info) => {
  await page.goto("/demo");
  await expect(page.getByRole("heading", { level: 1, name: D.DEMO2_TITLE })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await snap(page, info, "65-v2live-demo");
  await page.goto("/demo/applications");
  await expect(page.locator("li.board-row:visible")).toHaveCount(10);
  await page.waitForLoadState("networkidle");
  await snap(page, info, "66-v2live-demo-board");
  expect(api.calls).toEqual([]);
});

test("V2L-15: the pages' own links keep the words of version 2, and a version 2 address leads to the plain one", async ({ page, api }) => {
  await page.goto("/");
  await page.locator(".topbar").getByRole("link", { name: "Try the demo", exact: true }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByRole("heading", { level: 1, name: D.DEMO2_TITLE })).toBeVisible();
  for (const path of ["/plans", "/applications", "/demo/applications", "/demo"]) {
    await page.goto(`${path}/v2`);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(api.calls).toEqual([]);
});

// CR-64 B3: an ad blocker hides elements by their names, whatever the page is. The same rules are added to the page here (found in the reviewer's live check: the job ad box was not shown). By hand: a made-up
// element with such a name is hidden, so the rules are on; step 2's job box is visible all the same, and takes typed text.
const BLOCKER_RULES = '#ad-text, #ad-box, #ad, .ad, [id^="ad-"], [class^="ad-"] { display: none !important; }';

test("V2L-16: with an ad blocker's rules on the page, the job box is visible and takes typed text", async ({ page, api }) => {
  await page.goto("/v2");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible(); // the page is listening (CR-63 C)
  await page.addStyleTag({ content: BLOCKER_RULES });
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<p id="ad-probe">made-up</p>'));
  await expect(page.locator("#ad-probe")).toBeHidden();
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  const box = page.getByLabel(L.LIVE_AD_LABEL);
  await expect(box).toBeVisible();
  await box.click();
  await page.keyboard.type("A made-up job");
  await expect(box).toHaveValue("A made-up job");
  expect(api.calls).toEqual([]);
});

// CR-65 C: each number card equals what the code counts for that result. Two invented results whose four figures all differ, so a typed number fails one of them (worked by hand in tests/v2live/resultView.test.ts:
// A is met 2, partly 1, missing 1, of 4; B is met 1, partly 0, missing 2, of 3).
const check = async (page: import("@playwright/test").Page) => {
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
};

test("V2L-17: the number cards are the code's own counts", async ({ page, api }) => {
  const reports = [await liveReport(), await otherReport()];
  const byHand = [
    { met: 2, partly: 1, missing: 1, total: 4 },
    { met: 1, partly: 0, missing: 2, total: 3 },
  ];
  api.answer("/api/v2/check", (_call, n) => ({ json: { report: reports[n - 1] } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  for (const [i, report] of reports.entries()) {
    if (i > 0) {
      await page.getByRole("button", { name: L.LIVE_AGAIN }).click();
      await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
    }
    await check(page);
    const v = report.verdict;
    const counted = { met: v.mustMet, partly: v.mustPartly, missing: v.mustJudged - v.mustMet - v.mustPartly, total: v.mustTotal };
    expect(counted).toEqual(byHand[i]);
    for (const k of ["met", "partly", "missing"] as const) await expect(page.locator(`[data-card="${k}"] [data-figure]`)).toHaveText(`${counted[k]} ${L.LIVE_CARD_WORD[k]}`);
    await expect(page.locator('[data-card="fit"] [data-ring]')).toHaveText(`${counted.met}/${counted.total}`);
    await expect(page.getByTestId("verdict-level")).toHaveText(v.level);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(L.LIVE_HEADLINE(counted.met, counted.total));
  }
});

// CR-65 B6 and C: the pictures' sizes, light and dark: the top of "/", steps 1 and 2 and a result with every state. Nothing scrolls sideways; on the phone the sidebar is behind a menu button, as in
// Pipefinch. CR-66: the result also has a job condition, listed apart, and CR66_SHOTS=1 writes the pictures to screenshots/cr-66/ (git ignores that folder). The data is invented.
test("V2L-18: computer and a 375px phone, light and dark: nothing sideways, and the sidebar folds", async ({ page, api }, info) => {
  const phone = info.project.name.startsWith("phone");
  const dark = info.project.name.endsWith("-dark");
  await page.setViewportSize(phone ? { width: 375, height: 812 } : { width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: dark ? "dark" : "light" });
  const report = await conditionReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  const shot = async (name: string, fullPage = true) => {
    await goodLayout(page, name);
    if (process.env.CR66_SHOTS !== "1") return;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `screenshots/cr-66/${name}-${phone ? "phone-375" : "computer-1440"}-${dark ? "dark" : "light"}.png`, fullPage });
  };
  await page.goto("/");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  await shot("1-top", false);
  // the hero's button leads to step 1
  await page.locator(".v2-hero").getByRole("button", { name: L.LIVE_CHECK }).click(); // CR-67: "/" has a second one, at its end (V2L-21)
  await expect(page.locator("#cv-text")).toBeFocused();
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await shot("2-step-1");
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await shot("3-step-2");
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  for (const status of ["met", "partly", "missing"]) expect(await page.locator(`li.live-row[data-status="${status}"]`).count()).toBeGreaterThan(0);
  await expect(page.locator(".topbar")).toBeHidden(); // the result is the app's own frame: the sidebar
  await expect(page.locator("#conditions")).toContainText("Remote, from anywhere");
  await expect(page.locator("li.live-row").filter({ hasText: "Remote, from anywhere" })).toHaveCount(0);
  await shot("4-result");
  await scan(page, info, "62-v2live-report");

  const menu = page.getByRole("button", { name: L.LIVE_MENU, exact: true });
  const places = page.getByRole("navigation", { name: L.LIVE_NAV_NAME });
  if (phone) {
    await expect(places).toHaveCount(0);
    await menu.click();
    await expect(places.getByRole("button", { name: L.LIVE_NAV_NEW })).toBeVisible();
    await shot("5-result-menu", false);
    await page.getByRole("button", { name: L.LIVE_MENU_CLOSE }).click();
    await expect(places).toHaveCount(0);
    await menu.click();
  } else {
    await expect(menu).toHaveCount(0);
    await expect(places.getByRole("link", { name: LINK_PRIVACY })).toBeVisible();
  }
  // "New check" goes back to step 1 with the CV still in its box
  await places.getByRole("button", { name: L.LIVE_NAV_NEW }).click();
  await expect(page.getByLabel("Your CV text (what was read from the file, or paste it here)")).toHaveValue(LIVE_CV);
  await expect(page.locator(".topbar")).toBeVisible();
  expect(api.of("/api/v2/check")).toHaveLength(1);
});

// CR-66 D: motion. For a visitor who has not asked for less: one load sequence on the top of "/", in four steps (0, 120, 240 and 380ms, the recipe's), and the slow light and ribbons run. For one who has:
// no animation and no transition at all, on the top and on a result.
const moving = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    document.getAnimations().map((a) => ({ name: (a as CSSAnimation).animationName ?? "a transition", state: a.playState, delay: Number(a.effect?.getTiming().delay ?? 0) })),
  );

test("V2L-19: the load sequence and the flow run; a visitor who asks for less motion gets none", async ({ page, api }) => {
  const report = await conditionReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  const found = await moving(page);
  const rise = found.filter((a) => a.name === "v2-rise");
  expect([...new Set(rise.map((a) => a.delay))].sort((a, b) => a - b)).toEqual([0, 120, 240, 380]);
  for (const name of ["v2-drift", "v2-flow"]) expect(found.filter((a) => a.name === name && a.state === "running").length, name).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  expect(await moving(page)).toEqual([]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("opacity", "1");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  await page.locator("li.live-row").first().hover();
  expect(await moving(page)).toEqual([]);
});

// CR-66 C5: no more than two blurred glass layers on screen at once (each one costs the phone a repaint). By hand: the top of "/" and the steps have one (the top bar); a result has two (the sidebar, or on a
// phone the menu bar, and the bar with the job).
const blurred = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("body *")].filter((el) => {
      const filter = getComputedStyle(el).backdropFilter;
      if (!filter || filter === "none" || !el.checkVisibility()) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    }).length,
  );

test("V2L-20: never more than two blurred layers on screen", async ({ page, api }) => {
  const report = await conditionReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  const layers = async (state: string, atTop: number) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await blurred(page), `${state}, at the top`).toBe(atTop);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    expect(await blurred(page), `${state}, at the bottom`).toBeLessThanOrEqual(2);
  };
  await page.goto("/");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  await layers("the top of /", 1);
  await page.locator(".v2-hero").getByRole("button", { name: L.LIVE_CHECK }).click(); // CR-67: as in V2L-18
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await layers("step 2", 1);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  await layers("the result", 2);
});

// CR-67 B: the three sections below the tool, on the first screen of "/" only. Their words are held word for word by tests/v2live/sections.test.ts and the stored words 60.
test("V2L-21: three sections under the tool; the last 'Check my fit' leads back to the tool and sends nothing", async ({ page, api }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  await expect(page.locator(".v2-below section h2")).toHaveText([L.LIVE_PROOF_TITLE, L.LIVE_STAYS_TITLE, L.LIVE_LAST_TITLE]);
  // in the page's order: the tool, the delete button that belongs to it, the sections, the footer
  const tops = await Promise.all(["#cv", ".v2-below", "footer"].map(async (s) => (await page.locator(s).boundingBox())!.y));
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  await expect(page.locator('[data-section="proof"] li.live-row')).toHaveAttribute("data-status", "met");

  const last = page.locator('[data-section="last"]').getByRole("button", { name: L.LIVE_CHECK });
  await last.scrollIntoViewIfNeeded();
  await expect(page.locator("#cv")).not.toBeInViewport();
  await last.click();
  await expect(page.locator("#cv-text")).toBeFocused();
  await expect(page.locator("#cv")).toBeInViewport();

  // step 2 and the result have none of them: step 2 keeps one "Check my fit", the one that sends
  await fill(page);
  await expect(page.locator(".v2-below")).toHaveCount(0);
  await expect(page.getByRole("button", { name: L.LIVE_CHECK })).toHaveCount(1);
  expect(api.calls).toEqual([]);
});

// CR-67 C: motion in the new sections. By hand: three glows drift (left, right, middle) for a visitor who has not asked for less; for one who has, nothing there moves, hovered or not.
const movingBelow = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest(".v2-below"))
      .map((a) => ({ name: (a as CSSAnimation).animationName ?? "a transition", state: a.playState })),
  );

test("V2L-22: the new sections' glows drift; with reduced motion nothing in them runs", async ({ page, api }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  await expect.poll(async () => (await movingBelow(page)).filter((a) => a.name === "v2-drift" && a.state === "running").length).toBe(3);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  expect(await movingBelow(page)).toEqual([]);
  for (const card of await page.locator(".v2-glass-card").all()) {
    await card.hover();
    expect(await movingBelow(page)).toEqual([]);
  }
  await page.locator('[data-section="last"] button').hover();
  expect(await movingBelow(page)).toEqual([]);
  expect(api.calls).toEqual([]);
});

// CR-67 C: the whole of "/", computer and phone, light and dark: nothing sideways, and no contrast finding in the new sections. CR67_SHOTS=1 writes the pictures to screenshots/cr-67/ (git ignores that folder).
test("V2L-23: the whole of / on a computer and a 375px phone, light and dark", async ({ page, api }, info) => {
  const phone = info.project.name.startsWith("phone");
  const dark = info.project.name.endsWith("-dark");
  await page.setViewportSize(phone ? { width: 375, height: 812 } : { width: 1440, height: 1000 });
  await page.emulateMedia({ colorScheme: dark ? "dark" : "light" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  await goodLayout(page, "the whole of /");
  const found = await new AxeBuilder({ page }).include(".v2-below").include("footer").withRules(["color-contrast"]).analyze();
  expect(found.violations).toEqual([]);
  if (process.env.CR67_SHOTS === "1") {
    await page.screenshot({ path: `screenshots/cr-67/home-${phone ? "phone-375" : "computer-1440"}-${dark ? "dark" : "light"}.png`, fullPage: true });
  }
  expect(api.calls).toEqual([]);
});

// CR-67: found by GitHub's checks, on the result CR-66 built: a row's words stopped before the status word, so with a wider font than this computer's a reason wrapped and left the right of the card empty
// (V2L-2's layout rule). By hand: V2L-2's result has four rows; in each, the words' column ends where the row's own padding begins, whatever the font.
test("V2L-24: a requirement's words run to the row's edge, under the status word", async ({ page, api }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  await expect(page.locator("li.live-row")).toHaveCount(4);
  const short = await page.locator("li.live-row").evaluateAll((rows) =>
    rows.map((row) => {
      const s = getComputedStyle(row);
      const edge = row.getBoundingClientRect().right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth);
      return Math.round(edge - row.querySelector(".live-row-text")!.getBoundingClientRect().right);
    }),
  );
  expect(short).toEqual([0, 0, 0, 0]);
});

// CR-67b: the same rule that failed on GitHub (no text column half empty in its box), held with fonts wider than this computer's, so it does not take a Linux machine to see it. The letters are spaced out
// by 0, 3, 6 and 10 hundredths of an em (a wider font in effect), at a 375px phone, a 700px window, the 1280px desktop and 1920px, past which the result grows no wider. The boxes: every card, and the new
// boxes of CR-66 and CR-67 that are not called cards (the number cards, the glass cards below the tool).
const WIDTHS = [375, 700, 1280, 1920];
const SPACINGS = [0, 0.03, 0.06, 0.1];
const NEW_BOXES = ".figure-card, .v2-glass-card";

async function halfEmptyWithWiderFonts(page: import("@playwright/test").Page, where: string) {
  const found: string[] = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const em of SPACINGS) {
      await page.evaluate((value) => {
        const tag = document.getElementById("wider") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "wider" }));
        tag.textContent = `body * { letter-spacing: ${value}em !important; }`;
      }, em);
      found.push(...(await halfEmptyText(page, NEW_BOXES)).map((text) => `${where}, ${width}px, +${em}em: ${text}`));
    }
  }
  await page.evaluate(() => document.getElementById("wider")?.remove());
  return found;
}

test("V2L-25: with wider fonts, at every width, no box on the way to a result holds a half-empty text column", async ({ page, api }) => {
  const report = await conditionReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  const found = await halfEmptyWithWiderFonts(page, "the first screen");
  await fill(page);
  found.push(...(await halfEmptyWithWiderFonts(page, "step 2")));
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  await expect(page.locator("#conditions")).toBeVisible();
  found.push(...(await halfEmptyWithWiderFonts(page, "the result")));
  expect(found).toEqual([]);
});

// CR-68: what the reviewer's live check found. Invented texts. A page that is not a job ad is read, warned about and still allowed; a link's ad that was shortened says what was left out; an ad still too long
// says by how much; and a result with no must-have says so in words. goodLayout holds the layout rules and `scan` the contrast, with the new sentences on the page.
const NOT_AN_AD =
  "How to reset your password. For the best experience, use the newest version of the app. You will receive an email with a link. If you have not received it after a few minutes, check your spam folder and ask again.";

test("V2L-26: a text that is not a job ad is warned about above 'Check my fit', which stays usable; a real ad is not", async ({ page, api }) => {
  await page.goto("/v2");
  await fill(page);
  const box = page.getByLabel(L.LIVE_AD_LABEL);
  const button = page.getByRole("button", { name: L.LIVE_CHECK });
  await expect(page.getByText(L.LIVE_AD_WARNING)).toHaveCount(0); // the ad the other tests use
  await box.fill(NOT_AN_AD);
  const warning = page.getByText(L.LIVE_AD_WARNING);
  await expect(warning).toBeVisible();
  await expect(button).toBeEnabled();
  expect((await warning.boundingBox())!.y).toBeLessThan((await button.boundingBox())!.y);
  await goodLayout(page, "v2live-not-an-ad");
  await noSeriousFindings(page);
  await box.fill("");
  await expect(warning).toHaveCount(0);
  expect(api.calls).toEqual([]);
});

test("V2L-27: a link's long ad says what was left out; an ad still too long says by how many characters", async ({ page, api }) => {
  api.answer("/api/link", () => ({ json: { text: `${LIVE_AD} ${"more ".repeat(1_700)}`.trim(), via: "page", leftOut: ["company", "benefits"] } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByLabel(L.LIVE_AD_LABEL).fill("https://careers.example.org/jobs/line-cook");
  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(page.getByText(LINK_LEFT_OUT(["company", "benefits"]))).toBeVisible();
  const over = (await page.getByLabel(L.LIVE_AD_LABEL).inputValue()).length - 8_000;
  expect(over).toBeGreaterThan(0);
  await expect(page.getByText(`${L.LIVE_AD_TOO_LONG} ${L.LIVE_AD_OVER(over)}`)).toBeVisible();
  await expect(page.getByRole("button", { name: L.LIVE_CHECK })).toBeDisabled();
  await goodLayout(page, "v2live-left-out");
});

test("V2L-28: a result with no must-have says so, with no empty list", async ({ page, api }) => {
  const report = await noMustReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  await expect(page.getByText(L.LIVE_NO_MUSTS)).toBeVisible();
  await expect(page.getByText("Of 0 must-have")).toHaveCount(0);
  await expect(page.locator("[data-card]")).toHaveCount(0); // CR-70 B2: no zero cards
  await expect(page.getByRole("heading", { name: L.LIVE_REQUIREMENTS_TITLE })).toHaveCount(0);
  await goodLayout(page, "v2live-no-musts");
  await noSeriousFindings(page);
});

// CR-69 D1: the whole check with the keyboard alone: no click, no fill. At every stop the focus has a ring that shows (3 to 1 against what is behind it); after each step the focus is somewhere sensible,
// not lost to the top of the page; the phone's menu keeps the focus in and gives it back. By hand, from the round: CV, ad, the link reader, the tick, "Check my fit", the result.
type Page = import("@playwright/test").Page;
type Locator = import("@playwright/test").Locator;

// What is wrong with the ring on the focused element, or null. The ring may be drawn on the element, on the label after a hidden file input, or around the compact theme control.
const ringFault = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null; // Tab went past the end of the page, into the browser's own bar; focus dropped by an action is caught by the toBeFocused lines
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const colour = (css: string) => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = css;
      canvas.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
      return { rgb: [r, g, b], a: a / 255 };
    };
    const over = (top: { rgb: number[]; a: number }, under: number[]) => under.map((u, i) => top.rgb[i] * top.a + u * (1 - top.a));
    const light = (rgb: number[]) => rgb.map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((n, x, i) => n + x * [0.2126, 0.7152, 0.0722][i], 0);
    const said = `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}"`;
    const shown = [el, el.nextElementSibling, el.closest(".theme-compact")].find((x): x is Element => x !== null && getComputedStyle(x).outlineStyle !== "none" && parseFloat(getComputedStyle(x).outlineWidth) >= 2);
    if (!shown) return `${said}: no ring`;
    const chain: Element[] = [];
    for (let x = shown.parentElement; x; x = x.parentElement) chain.unshift(x);
    let ground = [255, 255, 255];
    for (const x of chain) {
      // the top bar of "/" lies on the dark band, which is not one of its parents
      const band = x.classList.contains("topbar") ? document.querySelector(".v2-hero") : null;
      if (band) ground = over(colour(getComputedStyle(band).backgroundColor), ground);
      ground = over(colour(getComputedStyle(x).backgroundColor), ground);
    }
    const ring = over(colour(getComputedStyle(shown).outlineColor), ground);
    const [a, b] = [light(ring), light(ground)].sort((m, n) => n - m);
    const ratio = (a + 0.05) / (b + 0.05);
    return ratio >= 3 ? null : `${said}: ring ${ratio.toFixed(2)} to 1`;
  });

// Tab until `target` has the focus; every stop on the way must show its ring.
async function tabTo(page: Page, target: Locator, faults: string[]) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const fault = await ringFault(page);
    if (fault) faults.push(fault);
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`Tab never reached ${target}`);
}

test("V2L-29: the whole check with the keyboard alone, the focus always visible and never lost", async ({ page, api }, info) => {
  const report = await liveReport();
  api.answer("/api/link", () => ({ json: { text: LIVE_AD, via: "page" } }));
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  await expect(page.getByRole("button", { name: DELETE })).toBeVisible();
  const faults: string[] = [];

  await tabTo(page, page.locator(".v2-hero").getByRole("button", { name: L.LIVE_CHECK }), faults);
  await page.keyboard.press("Enter");
  const cv = page.getByLabel("Your CV text (what was read from the file, or paste it here)");
  await expect(cv).toBeFocused();
  await page.keyboard.insertText(LIVE_CV);
  await tabTo(page, page.getByRole("button", { name: L.LIVE_NEXT_AD }), faults);
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { name: "The job ad", level: 2 })).toBeFocused();
  const box = page.getByLabel(L.LIVE_AD_LABEL);
  await tabTo(page, box, faults);
  await page.keyboard.insertText("https://careers.example.org/jobs/line-cook");
  await tabTo(page, page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }), faults);
  await page.keyboard.press("Enter");
  await expect(box).toHaveValue(LIVE_AD);
  await expect(box).toBeFocused();

  await tabTo(page, page.getByRole("checkbox", { name: L.LIVE_TICK }), faults);
  await page.keyboard.press("Space");
  await tabTo(page, page.getByRole("button", { name: L.LIVE_CHECK }), faults);
  await page.keyboard.press("Enter");

  const headline = page.getByRole("heading", { level: 1 });
  await expect(headline).toHaveText("You meet 2 of 4 must-have requirements");
  await expect(headline).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "must-have" })).toHaveText("You meet 2 of 4 must-have requirements. Long shot.");

  if (info.project.name.startsWith("phone")) {
    const menu = page.getByRole("button", { name: L.LIVE_MENU, exact: true });
    await page.keyboard.press("Shift+Tab"); // back from the headline, to reach the menu above it
    for (let i = 0; i < 20 && !(await menu.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Shift+Tab");
    await expect(menu).toBeFocused();
    await page.keyboard.press("Enter");
    const outside: string[] = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      // the browser's own bar may take the focus for a moment (then the page's body has it); no control of the page behind may
      outside.push(...(await page.evaluate(() => (document.activeElement === document.body || document.activeElement!.closest("dialog") ? [] : [document.activeElement!.outerHTML.slice(0, 80)]))));
    }
    expect(outside).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
  }

  await tabTo(page, page.getByRole("button", { name: L.LIVE_AGAIN }), faults);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "The job ad", level: 2 })).toBeFocused();

  await tabTo(page, page.getByRole("button", { name: DELETE }), faults);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: DELETE })).toBeFocused();
  expect(faults).toEqual([]);
});

// A check that is refused leaves the focus on the button, not at the top of the page.
test("V2L-30: after a check that fails, the focus is back on 'Check my fit'", async ({ page, api, guard }) => {
  guard.expectStatus(500, 1);
  api.answer("/api/v2/check", () => ({ status: 500, json: { error: "The check could not be done." } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  const button = page.getByRole("button", { name: L.LIVE_CHECK });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "The check could not be done." })).toBeVisible();
  await expect(button).toBeFocused();
});

// CR-69 D2: for screen readers: on every page the switch-on site shows, one h1, one main and one footer, headings in order, every control named, everything inside a landmark.
const structureFaults = async (page: Page, where: string) => {
  const found = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "best-practice"]).analyze()).violations.map((v) => `${where}: ${v.id} (${v.nodes[0].html.slice(0, 90)})`);
  for (const [name, count] of [["h1", await page.getByRole("heading", { level: 1 }).count()], ["main", await page.getByRole("main").count()], ["footer", await page.getByRole("contentinfo").count()]] as const) {
    if (count !== 1) found.push(`${where}: ${count} of ${name}`);
  }
  return found;
};

test("V2L-31: every page has one h1, landmarks, headings in order and named controls", async ({ page, api }) => {
  const report = await conditionReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  const found: string[] = [];
  for (const path of ["/privacy", "/plans", "/applications", "/demo", "/demo/applications", "/"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    found.push(...(await structureFaults(page, path)));
  }
  await fill(page);
  found.push(...(await structureFaults(page, "step 2")));
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  found.push(...(await structureFaults(page, "the result")));
  expect(found).toEqual([]);
});

// What a screen reader is given, written by hand from the round and the pages' own approved words. A snapshot of this kind allows more between the lines; it fails when a line is gone, renamed or out of order.
test("V2L-32: the shape of '/', a result and /privacy, as a screen reader meets them", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  await expect(page.getByRole("main")).toMatchAriaSnapshot(`
    - main:
      - heading "See how well you fit a job before you apply" [level=1]
      - button "Check my fit"
      - link "Try the demo"
      - list "Steps"
      - heading "Your CV" [level=2]
      - textbox "Your CV text (what was read from the file, or paste it here)"
      - 'button "Next: the job ad" [disabled]'
      - region "Proof, not a score":
        - heading "Proof, not a score" [level=2]
      - region "Your CV stays yours":
        - heading "Your CV stays yours" [level=2]
        - link "Open the privacy page in a new tab"
      - region "Check your fit before you apply":
        - heading "Check your fit before you apply" [level=2]
        - button "Check my fit"
  `);
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  await expect(page.getByRole("main")).toMatchAriaSnapshot(`
    - main:
      - status: You meet 2 of 4 must-have requirements. Long shot.
      - button "Check another ad"
      - region "You meet 2 of 4 must-have requirements":
        - heading "You meet 2 of 4 must-have requirements" [level=1]
      - heading "Requirement by requirement" [level=2]
      - list
  `);
  await page.goto("/privacy");
  await expect(page.getByRole("main")).toMatchAriaSnapshot(`
    - main:
      - heading "Privacy" [level=1]
      - heading "${HEADING_LEAVES}" [level=2]
      - heading "${HEADING_PROCESSORS}" [level=2]
      - heading "${HEADING_STORED}" [level=2]
      - heading "${V2_HEADING_LIMITS}" [level=2]
      - heading "${HEADING_LOGGED}" [level=2]
      - heading "${V2_HEADING_LINK}" [level=2]
      - heading "${HEADING_COOKIES}" [level=2]
      - heading "${HEADING_CONTROLS}" [level=2]
      - heading "${HEADING_DEMO}" [level=2]
      - link "Back to the app"
      - link "Try the demo with invented data"
  `);
});

// CR-70 B1: on a slow connection the page is on screen before its code has arrived. What is typed then must still be there when the code takes over. Here every script is held back until the CV is typed.
// By hand: only the CV box is in the page at that moment; the ad box and the access code box come later, from the code itself, so nothing can be typed in them too early.
test("V2L-33: a CV typed before the page has loaded is kept; so are the ad and the access code typed after", async ({ page, api, guard }) => {
  guard.expectStatus(401, 1);
  api.answer("/api/v2/check", () => ({ status: 401, json: { error: NEED_CODE_MESSAGE } }));
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route("**/_next/**/*.js*", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const box = page.getByLabel("Your CV text (what was read from the file, or paste it here)");
  await box.fill(LIVE_CV);
  await expect(page.getByRole("button", { name: L.LIVE_NEXT_AD })).toBeDisabled(); // the code is not there yet
  await expect(page.locator("#job-text")).toHaveCount(0);
  await expect(page.locator('input[type="password"]')).toHaveCount(0);

  release();
  await expect(page.getByRole("button", { name: L.LIVE_NEXT_AD })).toBeEnabled();
  await expect(box).toHaveValue(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await page.getByLabel(ACCESS_LABEL).fill("an-invented-code");
  await expect(page.getByLabel(ACCESS_LABEL)).toHaveValue("an-invented-code");
  await expect(page.getByLabel(L.LIVE_AD_LABEL)).toHaveValue(LIVE_AD);
  expect(api.of("/api/v2/check")[0].body).toEqual({ lines: LIVE_LINES, adText: LIVE_AD });
});

// ---- CR-73: the demo as a split view. Written before the page was tried in a browser. 1280 by 800 (two panes) and 390 by 844 (a list, and a panel over it), light and dark. ----

const isPhone = (page: Page) => page.viewportSize()!.width < 1024;
const demoRow = (page: Page, n: number) => page.locator("button.demo-row").nth(n - 1);
const demoResult = (page: Page) => page.locator("section.demo-result");
const headline = (page: Page) => page.locator("#verdict-headline");
const jobOf = (n: number) => `${DEMO_ADS[n - 1].title}, ${DEMO_ADS[n - 1].company}`;

// the chosen ad's result is where the visitor is looking: its headline wholly on the screen, its job named, and nothing had to be scrolled
async function shows(page: Page, n: number) {
  await expect(demoResult(page).locator(".app-top-job")).toHaveText(jobOf(n));
  await expect(headline(page)).toBeInViewport({ ratio: 1 });
  // the result starts at its top; on a phone the panel is the screen (the list under it may have been scrolled to reach a row). CR-81: beside the list the page scrolls, so it may have moved: the result's top is on the screen (V2L-45)
  expect(await demoResult(page).evaluate((el) => el.scrollTop)).toBe(0);
  if (isPhone(page)) await expect.poll(() => demoResult(page).evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(0);
  else expect(await demoResult(page).evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
}

async function openDemo(page: Page, path = "/demo") {
  await page.goto(path);
  await page.waitForLoadState("networkidle"); // the page is listening
}

test("V2L-34: THE CORE: a click on each of the ten ads shows that ad's result on the screen, without scrolling", async ({ page, api }) => {
  await openDemo(page);
  await expect(page.locator("button.demo-row")).toHaveCount(10);
  if (!isPhone(page)) await shows(page, 1); // beside the list the first one is there from the start
  else await expect(demoResult(page)).toBeHidden();
  for (let n = 1; n <= 10; n++) {
    await demoRow(page, n).click();
    await shows(page, n);
    await expect(headline(page)).toBeFocused();
    if (isPhone(page)) await page.getByRole("button", { name: D.DEMO2_BACK }).click();
    else await expect(demoRow(page, n)).toHaveAttribute("aria-current", "true");
  }
  expect(api.calls).toEqual([]);
});

test("V2L-35: the address follows each click, Back returns to what was there, and a link opens its ad", async ({ page, api }) => {
  await openDemo(page);
  await demoRow(page, 2).click();
  await expect(page).toHaveURL(/\/demo\?ad=2$/);
  if (isPhone(page)) {
    await page.goBack();
    await expect(page).toHaveURL(/\/demo$/);
    await expect(demoResult(page)).toBeHidden();
    await demoRow(page, 5).click();
    await expect(page).toHaveURL(/\/demo\?ad=5$/);
  } else {
    await demoRow(page, 5).click();
    await expect(page).toHaveURL(/\/demo\?ad=5$/);
    await shows(page, 5);
    await page.goBack();
    await expect(page).toHaveURL(/\/demo\?ad=2$/);
    await shows(page, 2);
    await page.goBack();
    await expect(page).toHaveURL(/\/demo$/);
    await shows(page, 1);
  }
  await openDemo(page, "/demo?ad=7");
  await shows(page, 7);
  await expect(page).toHaveURL(/\/demo\?ad=7$/);
  expect(api.calls).toEqual([]);
});

test("V2L-36: on a phone the panel closes by its button, by Back and by Escape, and the focus is on the same row again", async ({ page, api }) => {
  test.skip(!isPhone(page), "beside the list there is no panel");
  await openDemo(page);
  const closers = [() => page.getByRole("button", { name: D.DEMO2_BACK }).click(), () => page.goBack(), () => page.keyboard.press("Escape")];
  for (const [i, close] of closers.entries()) {
    const n = 4 + i * 2;
    await demoRow(page, n).click();
    await expect(page.getByRole("dialog", { name: D.DEMO2_RESULT })).toBeVisible();
    await expect(demoRow(page, n)).toBeHidden(); // the list is out of reach under the panel
    await close();
    await expect(demoResult(page)).toBeHidden();
    await expect(demoRow(page, n)).toBeFocused();
    await expect(page).toHaveURL(/\/demo$/);
  }
  // opened by a link: there is no step back within the demo, so closing stays on the page
  await openDemo(page, "/demo?ad=7");
  await page.getByRole("button", { name: D.DEMO2_BACK }).click();
  await expect(demoRow(page, 7)).toBeFocused();
  await expect(page).toHaveURL(/\/demo$/);
  expect(api.calls).toEqual([]);
});

test("V2L-37: the whole demo by keyboard: Tab to the list, the arrows, Enter, and Escape on a phone", async ({ page, api }) => {
  await openDemo(page);
  for (let i = 0; i < 8 && !(await demoRow(page, 1).evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(demoRow(page, 1)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowDown");
  await expect(demoRow(page, 3)).toBeFocused();
  await page.keyboard.press("Enter");
  await shows(page, 3);
  await expect(headline(page)).toBeFocused();
  if (isPhone(page)) {
    await page.keyboard.press("Escape");
    await expect(demoRow(page, 3)).toBeFocused();
  } else {
    await page.keyboard.press("Shift+Tab"); // back into the list, at its end
    await expect(demoRow(page, 10)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await shows(page, 9);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: D.DEMO2_OWN })).toBeFocused();
  }
  expect(api.calls).toEqual([]);
});

test("V2L-38: the guide goes once a second ad has been opened", async ({ page, api }) => {
  await openDemo(page);
  const guide = page.getByRole("list", { name: D.DEMO2_GUIDE_NAME });
  await expect(guide.getByRole("listitem")).toHaveText(D.DEMO2_GUIDE);
  await demoRow(page, 2).click();
  if (isPhone(page)) {
    await page.getByRole("button", { name: D.DEMO2_BACK }).click();
    await expect(guide).toBeVisible(); // one ad opened so far
    await demoRow(page, 6).click();
    await page.getByRole("button", { name: D.DEMO2_BACK }).click();
  }
  await expect(guide).toHaveCount(0); // beside the list the first ad was already open, so one click is the second
  expect(api.calls).toEqual([]);
});

test("V2L-39: choosing ads and going back asks the server for nothing, and keeps nothing in the browser", async ({ page, context, api }) => {
  await openDemo(page);
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await demoRow(page, 2).click();
  if (isPhone(page)) await page.getByRole("button", { name: D.DEMO2_BACK }).click();
  await demoRow(page, 8).click();
  await page.goBack();
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
  expect(await storageNames(page, context)).toEqual({ localStorage: [], sessionStorage: [], indexedDB: [], cookies: [] });
  expect(api.calls).toEqual([]);
});

test("V2L-40: the change of ad fades in under 200 ms, and not at all for a visitor who asks for less motion", async ({ page, api }) => {
  const motion = () =>
    page.evaluate(() => {
      const said = (selector: string) => {
        const style = getComputedStyle(document.querySelector(selector)!);
        return style.animationName === "none" ? 0 : parseFloat(style.animationDuration) * 1000;
      };
      return { fade: said(".demo-fade"), panel: said("section.demo-result") };
    });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openDemo(page);
  await demoRow(page, 2).click();
  const moving = await motion();
  expect(moving.fade).toBeGreaterThan(0);
  expect(moving.fade).toBeLessThan(200);
  expect(moving.panel).toBe(isPhone(page) ? 150 : 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await motion()).toEqual({ fade: 0, panel: 0 });
  expect(api.calls).toEqual([]);
});

// CR73_SHOTS=1 writes the pictures to screenshots/cr-73/ (git ignores that folder). Contrast and layout are checked in light and dark.
test("V2L-41: the demo's layout and contrast: the list, a result, and the invented CV", async ({ page, api }, info) => {
  const shot = async (name: string) => {
    if (process.env.CR73_SHOTS === "1") await page.screenshot({ path: `screenshots/cr-73/${name}-${info.project.name}.png` });
  };
  const check = async (state: string) => {
    await goodLayout(page, state);
    await noSeriousFindings(page);
  };
  await openDemo(page);
  await check("the demo as it opens");
  await shot(isPhone(page) ? "list" : "ad-1");
  await page.locator(".demo-cv summary").click();
  await expect(page.getByText("Wrote SQL queries to reconcile order data").first()).toBeInViewport();
  await check("the invented CV open");
  await page.locator(".demo-cv summary").click();
  await demoRow(page, 5).click();
  await shows(page, 5);
  await check("the result of ad 5");
  await shot(isPhone(page) ? "panel" : "ad-5");
  await expect(page.getByRole("link", { name: D.DEMO2_OWN })).toHaveAttribute("href", "/");
  await expect(demoResult(page)).toContainText(D.DEMO2_ACCESS);
  expect(api.calls).toEqual([]);
});

// CR-75: a CV line with a misspelling ("Exel"): the requirement stays met, the row shows the CV's own spelling (never the AI's quote), a small note says so, and the requirements list ends with the count.
test("V2L-42: a misspelling in the CV: the row stays met, shows the CV's spelling with the note, and the list counts it", async ({ page, api }) => {
  const report = await typoReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toHaveText("Long shot");
  const row = page.locator(".live-row", { hasText: "Excel and SQL" }).first();
  await expect(row).toHaveAttribute("data-status", "met");
  await expect(row).toContainText("Built weekly sales reports in Exel and SQL");
  await expect(row).toContainText(L.LIVE_TYPO_NOTE("Exel and SQL"));
  await expect(page.getByText("Your CV spells this")).toHaveCount(1); // only the one row has a note
  await expect(page.getByText(L.LIVE_TYPOS(1))).toBeVisible();
  expect(api.of("/api/v2/check")).toHaveLength(1);
});

// CR-79 B5: what a chat shows when a link is pasted: on every page of the switched-on site the Open Graph and Twitter tags repeat that page's own title and description, and the preview picture is there and loads.
for (const path of ["/", "/demo", "/privacy", "/plans", "/applications"]) {
  test(`V2L-43: ${path}: the sharing tags are the page's own, and the preview picture loads`, async ({ page, api }) => {
    await page.goto(path);
    const tag = (sel: string) => page.locator(sel).first().getAttribute("content");
    const title = await page.title();
    expect(title.length).toBeGreaterThan(0);
    const description = await tag('meta[name="description"]');
    expect(description?.length ?? 0).toBeGreaterThan(10);
    expect(await tag('meta[property="og:title"]')).toBe(title);
    expect(await tag('meta[property="og:description"]')).toBe(description);
    expect(await tag('meta[property="og:type"]')).toBe("website");
    expect(await tag('meta[name="twitter:card"]')).toBe("summary_large_image");
    expect(await tag('meta[name="twitter:title"]')).toBe(title);
    for (const sel of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const image = await tag(sel);
      expect(image, sel).toMatch(/^https?:\/\/[^/]+\/share\.jpg$/); // the address is Next's own: the production one on Vercel, this server here
      // the file is served by this server under the same path (the address in the tag is the live one)
      const answer = await page.request.get(new URL(image!).pathname);
      expect(answer.status(), sel).toBe(200);
      expect(answer.headers()["content-type"], sel).toContain("image/jpeg");
    }
    expect(await tag('meta[property="og:image:alt"]')).toBeTruthy();
    expect(await tag('meta[property="og:image:width"]')).toBe("1200");
    expect(await tag('meta[property="og:image:height"]')).toBe("630");
    expect(api.calls).toEqual([]);
  });
}

// CR-80: the demo's tab and chat preview say what the demo is, not what the home page says. The words are the pages' own: the heading and the first sentence under it.
for (const [path, title, description] of [
  ["/demo", "Ten job ads, already checked · Career Co-pilot", "These results were prepared in advance and are part of this page."],
  ["/demo?ad=3", "Ten job ads, already checked · Career Co-pilot", "These results were prepared in advance and are part of this page."],
  ["/demo/applications", "Applications · Career Co-pilot", "Invented statuses, dates and notes for the demo's ten ads."],
] as const) {
  test(`V2L-44: ${path}: the tab title and the chat preview are the page's own`, async ({ page, api }) => {
    await page.goto(path);
    const tag = (sel: string) => page.locator(sel).first().getAttribute("content");
    expect(await page.title()).toBe(title);
    expect(await tag('meta[name="description"]')).toBe(description);
    expect(await tag('meta[property="og:title"]')).toBe(title);
    expect(await tag('meta[property="og:description"]')).toBe(description);
    expect(await tag('meta[name="twitter:title"]')).toBe(title);
    expect(await page.title()).not.toBe("Career Co-pilot");
    expect(api.calls).toEqual([]);
  });
}

// CR-81 (4): the demo is not a box with scrollbars of its own. Beside the list the page itself scrolls, so the wheel moves what the visitor is looking at; no pane of the demo is a scroller. On a phone the list is the page and a result is a panel over it (V2L-36), unchanged.
test("V2L-45: beside the list the page scrolls, and no pane of the demo has a scrollbar of its own", async ({ page, api }) => {
  test.skip(isPhone(page), "a phone has a list and a panel");
  await openDemo(page, "/demo?ad=1");
  const scrollers = await page.evaluate(() =>
    [".demo-split", ".demo-head", ".demo-panes", ".demo-side", ".demo-result", ".demo-list", "body"]
      .map((sel) => document.querySelector(sel))
      .filter((el): el is Element => el !== null && ["auto", "scroll"].includes(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1)
      .map((el) => el.className || el.tagName),
  );
  expect(scrollers).toEqual([]);
  // the page is taller than the screen (the result is long), and the wheel over the result moves the page
  expect(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight)).toBe(true);
  const box = (await demoResult(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, 400);
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  // after the page has moved on, a click on another ad brings its result to the top of the screen
  await expect(headline(page)).not.toBeInViewport();
  await demoRow(page, 3).click();
  await shows(page, 3);
  expect(api.calls).toEqual([]);
});

// CR-86: found on the live site on launch day: scrolled down the list, a click on the ad that is already open did nothing a visitor could see (the focus moved to a heading above the screen). Written before the fix.
test("V2L-47: beside the list, a click on the ad that is already open brings its result back into view", async ({ page, api }) => {
  test.skip(isPhone(page), "on a phone the open result covers the list");
  await openDemo(page, "/demo?ad=10");
  await demoRow(page, 10).evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(headline(page)).not.toBeInViewport();
  await demoRow(page, 10).click();
  await shows(page, 10);
  await expect(headline(page)).toBeFocused();
  await expect(page).toHaveURL(/\/demo\?ad=10$/);
  expect(api.calls).toEqual([]);
});

// CR-123: "buttons" is now the bottom of the two notes that stand under the buttons (the owner asked for them there); the rule is the same, measured from the last thing under the buttons: 130 px at most.
// CR-81 (6): the first screen of "/" is not 40% empty under the two buttons: the dark band ends close under them and the first step is on the screen. Measured, at 1280 by 800 and 390 by 844, light and dark.
test("V2L-46: the first screen of the home page: the steps start close under the two buttons", async ({ page, api }) => {
  await page.goto("/");
  await page.locator(".v2-hero").waitFor();
  const at = await page.evaluate(() => {
    const top = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
    return { buttons: top(".v2-hero-notes").bottom, steps: top("ol.steps").top, card: top("#cv h2").top, height: window.innerHeight };
  });
  expect(at.steps - at.buttons, `steps ${at.steps}, buttons ${at.buttons}`).toBeLessThanOrEqual(130);
  expect(at.card, `card ${at.card}, screen ${at.height}`).toBeLessThanOrEqual(at.height * 0.85); // the first card's heading is on the first screen
  expect(api.calls).toEqual([]);
});

// CR-106 bug 1: an ad whose first line is its job title: the title is no requirement row and no must-have in the count. By hand (tests/cr106/header.test.ts): 2 must-haves, Excel met, the study missing: 1 of 2.
test("V2L-CR106a: the ad's title line is no requirement: 1 of 2, and no row holds the title", async ({ page, api }) => {
  const report = await headerReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByLabel(L.LIVE_AD_LABEL).fill(HEADER_AD_TEXT);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  await expect(page.locator("#verdict-headline")).toHaveText("You meet 1 of 2 must-have requirements");
  await expect(page.getByText("1 of 3")).toHaveCount(0);
  await expect(page.locator("li.live-row").filter({ hasText: "Working Student" })).toHaveCount(0);
  await expect(page.locator("li.live-row").filter({ hasText: "Experience with Excel" })).toHaveAttribute("data-status", "met");
  await expect(page.getByText(L.LIVE_DROPPED(1))).toHaveCount(0); // the title was never a requirement: it is not counted as left out
  // not goodLayout: the job line above the counts ("title, company. Checked …") is 126 characters wide on a computer with this long a title, which that guard calls a long line; it is the page's own line, found here, and left as it is (docs/DECISIONS.md)
});

// CR-106 bug 2: the sentence under the counts names only what is missing. DRAFT words (L47 to L49).
for (const [name, make, sentence, others] of [
  ["a language only", () => liveReport(), L.LIVE_BLOCKER_LANGUAGE, [L.LIVE_BLOCKER_LOGISTICS, L.LIVE_BLOCKER_BOTH]],
  ["logistics only", () => logisticsOnlyReport(), L.LIVE_BLOCKER_LOGISTICS, [L.LIVE_BLOCKER_LANGUAGE, L.LIVE_BLOCKER_BOTH]],
  ["both", () => bothReport(), L.LIVE_BLOCKER_BOTH, [L.LIVE_BLOCKER_LANGUAGE, L.LIVE_BLOCKER_LOGISTICS]],
] as const) {
  test(`V2L-CR106b: ${name} missing: the sentence under the counts says only that`, async ({ page, api }) => {
    const report = await make();
    api.answer("/api/v2/check", () => ({ json: { report } }));
    await page.goto("/v2");
    await fill(page);
    await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
    await check(page);
    await expect(page.getByText(sentence, { exact: true })).toBeVisible();
    for (const other of others) await expect(page.getByText(other, { exact: true })).toHaveCount(0);
    await expect(page.getByText("language or logistics")).toHaveCount(0);
  });
}

// CR-107 part 3: a long cited CV line shows its first words and one toggle ("Show the full line") that opens with Enter and Space; a short line has no toggle. By hand: L3 is 153 characters, L5 is short.
test("V2L-CR107a: a long cited CV line is cut, with a toggle to the full line; short lines have none", async ({ page, api }, info) => {
  const report = await longLineReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/v2");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await check(page);
  const excel = page.locator("li.live-row").filter({ hasText: "Excel and SQL" }).first();
  await expect(excel).toHaveAttribute("data-status", "met");
  const toggle = excel.locator("details.from-cv > summary");
  await expect(toggle).toHaveText(L.LIVE_SHOW_FULL_LINE);
  const details = excel.locator("details.from-cv");
  await expect(details).not.toHaveAttribute("open", "");
  await expect(details.locator("p")).toBeHidden();
  expect((await toggle.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAttribute("open", "");
  await expect(details.locator("p")).toHaveText(LONG_L3);
  await page.keyboard.press("Space");
  await expect(details).not.toHaveAttribute("open", "");
  const hours = page.locator("li.live-row").filter({ hasText: "20 hours a week" });
  await expect(hours.locator("details.from-cv")).toHaveCount(0);
  await expect(hours).toContainText("L5: Based in Berlin, available 10 to 40 hours a week");
  const serious = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id);
  expect(serious).toEqual([]);
  await page.screenshot({ path: `e2e/screenshots/${info.project.name}/64-v2live-long-line.png`, fullPage: true }); // a picture only: this state has no stored words to compare
});

// CR-123 (docs/rounds/CR-123.md, bars E1 and E2): the front page says in its first screen what the demo is and which button needs the code, and no page is a dead end. The server is the one of
// playwright.v2live.config.ts (the switch V2_ENABLED on); the AI service is a stand-in. Four projects: desktop and phone, light and dark.

test("CR123-E1: on the first screen both buttons and both sentences are whole inside the window, with no scrolling, and no line is longer than 110 characters", async ({ page, api }, info) => {
  await page.goto("/");
  const codes = page.getByText(L.LIVE_HERO_CODES, { exact: true });
  const building = page.locator(".v2-hero-notes").getByText(FOOTER_BUILDING, { exact: true });
  const check = page.locator(".v2-hero-actions").getByRole("button", { name: L.LIVE_CHECK });
  const demo = page.locator(".v2-hero-actions").getByRole("link", { name: TOP_DEMO });
  for (const what of [check, demo, codes, building]) await expect(what).toBeVisible();
  const height = page.viewportSize()!.height;
  for (const what of [check, demo, codes, building]) {
    const box = (await what.boundingBox())!;
    expect(box.y, "starts inside").toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, "ends inside the first screen").toBeLessThanOrEqual(height);
  }
  // the order: the buttons, then the sentence about the code, then the one about the build
  const [yDemo, yCodes, yBuilding] = await Promise.all([demo, codes, building].map(async (l) => (await l.boundingBox())!.y));
  expect(yCodes).toBeGreaterThan(yDemo);
  expect(yBuilding).toBeGreaterThan(yCodes);
  await expect(page.locator("footer").getByText(FOOTER_BUILDING, { exact: true })).toHaveCount(1);
  await expect(page.getByText(FOOTER_BUILDING, { exact: true })).toHaveCount(2); // the hero and the footer, and nowhere else
  await snap(page, info, "123-landing");
  expect(api.calls).toEqual([]);
});

test("CR123-E3: the code field, opened by a 'no' from the server, shows the one sentence about where the code is", async ({ page, api, guard }) => {
  guard.expectStatus(401, 1);
  api.answer("/api/v2/check", () => ({ status: 401, json: { error: NEED_CODE_MESSAGE } }));
  await page.goto("/");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByLabel(ACCESS_LABEL)).toBeVisible();
  await expect(page.getByText(ACCESS_NOTE, { exact: true })).toHaveCount(1);
  expect(ACCESS_NOTE).toBe("Needs an access code. Ask for one at contact@chinmaykashyap.com."); // CR-127: reworded (L62)
});

test("CR123-E2: a page that is not there leads back to the app with one click, and the footer sentence is on it", async ({ page, guard }, info) => {
  guard.expectStatus(404, 1);
  await page.goto("/no-such-page");
  await expect(page.getByText("This page could not be found.")).toBeVisible();
  await expect(page.locator("footer").getByText(FOOTER_BUILDING, { exact: true })).toBeVisible();
  await snap(page, info, "123-not-found");
  const back = page.getByRole("link", { name: LABEL_BACK_TO_APP });
  const box = (await back.boundingBox())!;
  expect(box.height, "hit area").toBeGreaterThanOrEqual(40);
  await back.click();
  await expect(page.getByRole("heading", { name: L.LIVE_HERO_TITLE, level: 1 })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/");
});

test("CR123-E2b: the privacy page and the demo each have the footer sentence and a way back", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.locator("footer").getByText(FOOTER_BUILDING, { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: LABEL_BACK_TO_APP }).first()).toBeVisible();
  await page.goto("/demo");
  await expect(page.locator("footer").getByText(FOOTER_BUILDING, { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Leave the demo" })).toBeVisible();
});

// CR-127 (UX-1, docs/rounds/CR-127.md): the hero's two buttons are ONE row of the same height (stacked, each the full width, on a phone); the note under them is the one sentence with the address as a mailto link;
// "Still being built" is once under the note and once in the footer. Measured in the four projects.
test("CR127-E1: the two hero buttons are one row (a column on a phone), the same height, the note under them is at most two lines on a wide screen", async ({ page, api }) => {
  await page.goto("/");
  const check = page.locator(".v2-hero-actions").getByRole("button", { name: L.LIVE_CHECK });
  const demo = page.locator(".v2-hero-actions").getByRole("link", { name: TOP_DEMO });
  const [a, b] = [(await check.boundingBox())!, (await demo.boundingBox())!];
  expect(Math.abs(a.height - b.height), `heights ${a.height} and ${b.height}`).toBeLessThanOrEqual(1);
  const note = page.locator(".v2-hero-notes p").first();
  await expect(note).toHaveText(L.LIVE_HERO_CODES);
  const n = (await note.boundingBox())!;
  expect(n.y, "the note is under the buttons").toBeGreaterThanOrEqual(Math.max(a.y + a.height, b.y + b.height));
  if (isPhone(page)) {
    expect(Math.abs(a.x - b.x), "stacked: the same left edge").toBeLessThanOrEqual(1);
    expect(Math.abs(a.width - b.width), "stacked: the same width").toBeLessThanOrEqual(1);
    expect(a.width, "stacked: the full width of the screen less its margins").toBeGreaterThanOrEqual(page.viewportSize()!.width - 48);
    expect(b.y, "the demo is under the check").toBeGreaterThan(a.y);
  } else {
    expect(Math.abs(a.y - b.y), "one row: the same top").toBeLessThanOrEqual(1);
    const lines = await note.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
    expect(lines, "at most two lines").toBeLessThanOrEqual(2);
  }
  // the address in the note is the one mailto link
  await expect(page.locator(".v2-hero-notes a")).toHaveAttribute("href", "mailto:contact@chinmaykashyap.com");
  await expect(page.locator(".v2-hero-notes a")).toHaveCount(1);
  await expect(page.getByText(FOOTER_BUILDING, { exact: true })).toHaveCount(2); // under the note and in the footer, nowhere else
  expect(api.calls).toEqual([]);
});

// CR-132: the repairs of the walks of 27 Dec 2026, in the browser. 

async function nightCheck(page: import("@playwright/test").Page) {
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.locator("#verdict")).toBeVisible();
}

test("NT-2: the result names its CV; a count leads to its row; after 'New check' the last CV and ad are said and can be used or cleared (F1, F2, F29, F36)", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  await page.locator("#cv-text").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.locator("#verdict")).toBeVisible();
  await expect(page.getByText(`CV checked: the text that begins “${LIVE_CV.split("\n")[0]}”.`)).toBeVisible();

  await page.locator('button[data-card="missing"]').click();
  await expect(page.locator('li.live-row[data-status="missing"]').first()).toBeFocused();
  await expect(page.locator('li.live-row[data-status="missing"]').first()).toBeInViewport();

  await page.emulateMedia({ media: "print" });
  await expect(page.locator('button[data-card="missing"] .figure')).toBeVisible();
  await expect(page.locator("footer")).toBeHidden();
  await page.emulateMedia({ media: "screen" });

  await page.getByTestId("new-check").click();
  await expect(page.getByText(LAST_CV_NOTE)).toBeVisible();
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByRole("button", { name: LAST_AD }).click();
  await expect(page.getByLabel(L.LIVE_AD_LABEL)).toHaveValue(LIVE_AD);
  await nightCheck(page);
  await page.getByTestId("new-check").click();
  await page.getByRole("button", { name: CLEAR_CV }).click();
  await expect(page.locator("#cv-text")).toHaveValue("");
});

test("NT-3: every page sends the security headers, and the demo's board shows the demo's own levels (F12, F34)", async ({ page }) => {
  const response = await page.goto("/demo");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
  const inDemo = new Map<string, string>();
  for (const row of await page.locator("button.demo-row").all()) inDemo.set((await row.locator(".demo-row-job").innerText()).trim(), (await row.locator(".pill").innerText()).trim());
  expect(inDemo.size).toBe(10);
  await page.goto("/demo/applications");
  await expect(page.getByRole("link", { name: "Applications", exact: true })).toHaveCount(0);
  for (const [title, level] of inDemo) await expect(page.locator("li, tr, article").filter({ hasText: title }).getByText(`Fit: ${level}`).first(), title).toBeVisible();
});

test("NT-4: at 200% text on a narrow screen nothing sticks out of the page (F54)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/v2/ats", "/privacy", "/"]) {
    await page.goto(path);
    await page.addStyleTag({ content: "html{font-size:200%}" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390);
  }
});

test("NT-5: a reload with a pasted CV asks first (F57)", async ({ page }) => {
  await page.goto("/");
  await page.locator("#cv-text").click();
  await page.keyboard.type("Jane Sample");
  const asked = page.waitForEvent("dialog");
  const reloaded = page.reload();
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.accept();
  await reloaded;
});

// CR-135 (second walk): a career coach typed the next person's CV and was still told it was the last one's
test("NT-8: the note about the last CV goes as soon as the box is changed", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  await page.locator("#cv-text").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await page.getByTestId("new-check").click();
  await expect(page.getByText(LAST_CV_NOTE)).toBeVisible();
  await page.locator("#cv-text").fill("Another invented person\nSQL reports, 2024");
  await expect(page.getByText(LAST_CV_NOTE)).toBeHidden();
});

// CR-135 (second walk): at twice the text size on a phone, words broke into letters and the header covered the headline
test("NT-9: at twice the text size the count tiles have room, the header lets go and covers no headline", async ({ page, api }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "a phone's width is where it broke");
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "200%")));
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  const bar = (await page.locator(".topbar").boundingBox())!;
  const title = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
  expect(title.y, "the headline starts under the header").toBeGreaterThanOrEqual(bar.y + bar.height);
  await page.locator("#cv-text").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.locator("#verdict")).toBeVisible();
  expect((await page.locator('.figure-card[data-card="missing"]').boundingBox())!.width).toBeGreaterThanOrEqual(150);
  expect((await page.locator("li.live-row > .live-row-text").first().boundingBox())!.width).toBeGreaterThanOrEqual(180); // the requirement's own words
});

// CR-138 (third walk, person at twice the text size): words still broke in the middle, and on a computer the fixed header lay over the headline and the consent text
const cutWords = (page: Page) =>
  page.evaluate(() => {
    const walker = document.createTreeWalker(document.querySelector("main")!, NodeFilter.SHOW_TEXT);
    const cut: string[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const host = n.parentElement!;
      if (!host.offsetParent || getComputedStyle(host).visibility === "hidden") continue;
      for (const m of (n.textContent ?? "").matchAll(/[A-Za-zÄÖÜäöüß]{4,}/g)) {
        // an address is one long token and may wrap: it cannot fit otherwise
        if (/\S*@\S*$/.test(n.textContent!.slice(0, m.index)) || /^\S*@/.test(n.textContent!.slice(m.index))) continue;
        const range = document.createRange();
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        if (new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size > 1) cut.push(m[0]);
      }
    }
    return cut;
  });

test("NT-10: at twice the text size no word is cut in the middle, and the header lies over nothing", async ({ page, api }, info) => {
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "200%")));
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  const bar = (await page.locator(".topbar").boundingBox())!;
  expect((await page.getByRole("heading", { level: 1 }).boundingBox())!.y, "the headline starts under the header").toBeGreaterThanOrEqual(bar.y + bar.height);
  const narrow = info.project.name.startsWith("phone");
  if (narrow) expect(await cutWords(page), "the front page").toEqual([]);
  await page.locator("#cv-text").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  // the header has let go: once the tick is in view, nothing of the header is
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect((await page.locator(".topbar").boundingBox())!.y + bar.height, "the header has scrolled away").toBeLessThanOrEqual(0);
  if (narrow) expect(await cutWords(page), "the job ad step").toEqual([]);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.locator("#verdict")).toBeVisible();
  if (narrow) {
    expect(await cutWords(page), "the result").toEqual([]);
    await page.goto("/demo");
    expect(await cutWords(page), "the demo's list").toEqual([]);
  }
});

// CR-138: the box of words was taller than a phone's screen at large text
test("NT-11: at twice the text size the box of words stays on the screen and scrolls", async ({ page }) => {
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "200%")));
  await page.goto("/demo?ad=1");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.getElementById("words-help")!.showPopover());
  const box = (await page.locator("#words-help").boundingBox())!;
  const height = page.viewportSize()!.height;
  expect(box.y, "its top is on the screen").toBeGreaterThanOrEqual(0);
  expect(box.y + box.height, "its foot is on the screen").toBeLessThanOrEqual(height);
  expect(await page.locator("#words-help").evaluate((el) => el.scrollHeight <= el.clientHeight || /auto|scroll/.test(getComputedStyle(el).overflowY)), "what does not fit can be scrolled to").toBe(true);
});


// CR-139: on GitHub's Firefox the checking library asked for new Function, which the content policy forbids (EN-1, EN-2). The guard in support.ts fails on the refusal.
test("NE-1: no page's own code asks for eval or new Function, on any page or through a whole check", async ({ page, api }) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  for (const at of ["/demo", "/privacy", "/applications", "/plans", "/v2/interview/demo", "/v2/ats", "/"]) {
    await page.goto(at);
    await page.waitForLoadState("networkidle");
  }
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.locator("#verdict")).toBeVisible();
});

// CR-139: GitHub's computer draws the same words a little wider than this Mac, and "requirements" was cut there. The letters are widened here, so the layout has to hold with room to spare.
// The words of every step, at twice the text size, with the letters made wider by the CSS given.
async function cutAtLargeText(page: Page, api: import("./support").FakeApi, css: string) {
  await page.addInitScript((widen) => {
    document.addEventListener("DOMContentLoaded", () => {
      document.documentElement.style.fontSize = "200%";
      const style = document.createElement("style");
      style.textContent = widen;
      document.head.append(style);
    });
  }, css);
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  const cut: Record<string, string[]> = {};
  await page.goto("/");
  cut.front = await cutWords(page);
  await page.locator("#cv-text").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  cut.ad = await cutWords(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.locator("#verdict")).toBeVisible();
  cut.result = await cutWords(page);
  await page.goto("/demo");
  cut.demo = await cutWords(page);
  expect(cut).toEqual({ front: [], ad: [], result: [], demo: [] });
  expect(await page.evaluate(() => document.documentElement.scrollWidth), "nothing sticks out sideways").toBeLessThanOrEqual(page.viewportSize()!.width);
}

test("NT-12: at twice the text size and with wider letters, no word is cut in the middle", async ({ page, api }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "a phone's width is where it broke");
  await cutAtLargeText(page, api, "body * { letter-spacing: 0.05em !important; }"); // about a tenth wider
});

// CR-143: a real wider font, not only wider spacing. A Linux computer gets its own system font here (DejaVu Sans on GitHub's), whose letters are about as wide as Verdana's, which this Mac has.
test("NT-13: at twice the text size and in a font as wide as Linux's, no word is cut in the middle", async ({ page, api }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "a phone's width is where it broke");
  await cutAtLargeText(page, api, "body * { font-family: Verdana, 'DejaVu Sans', sans-serif !important; letter-spacing: 0.05em !important; }");
  // the applications page has the longest headline
  await page.goto("/applications");
  await page.waitForLoadState("networkidle");
  expect((await cutWords(page)).filter((word) => word === "Applications"), "the applications headline").toEqual([]);
});

// CR-148 (proposal 5): the narrowest phone (320 pixels) with the text twice as large. Only the two parts of a web address on /privacy may still wrap ("vercel.com/docs/logs/runtime").
test("NT-14: at 320 pixels and twice the text size no word is cut in the middle", async ({ page, api }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "a phone's width is where it broke");
  await page.setViewportSize({ width: 320, height: 800 });
  await cutAtLargeText(page, api, "body * { font-family: Verdana, 'DejaVu Sans', sans-serif !important; letter-spacing: 0.05em !important; }");
  const cut: Record<string, string[]> = {};
  for (const path of ["/demo?ad=4", "/demo?ad=2", "/plans", "/applications", "/v2/ats", "/privacy"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    cut[path] = (await cutWords(page)).filter((word) => !(path === "/privacy" && ["vercel", "logs", "runtime"].includes(word)));
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path}: nothing sticks out sideways`).toBeLessThanOrEqual(320);
  }
  expect(cut).toEqual({ "/demo?ad=4": [], "/demo?ad=2": [], "/plans": [], "/applications": [], "/v2/ats": [], "/privacy": [] });
  // the plan page of a result
  await page.goto("/");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await page.getByRole("button", { name: P.PLAN_BUTTON }).click();
  await expect(page.getByTestId("cv-plan")).toBeVisible();
  expect(await cutWords(page), "the plan").toEqual([]);
});

// CR-140: less than half of the years the ad asks for is "Missing", and the row says both numbers and the line one of them stands in
test("YE-1: a CV with 1 of 5 years: the row is Missing, says why, shows the line, and the counts follow", async ({ page, api }) => {
  const report = await yearsReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  const row = page.locator("li.live-row", { hasText: "5 years of experience as a data analyst" });
  await expect(row).toHaveAttribute("data-status", "missing");
  await expect(row.getByText("The ad asks for 5 years, your CV shows 1.")).toHaveCount(1);
  await expect(row.getByText("1 year as a data analyst, Sample Foods GmbH")).toBeVisible();
  await expect(row.getByText("The same job, for a shorter time.")).toHaveCount(0);
  await expect(page.locator('.figure-card[data-card="missing"]')).toContainText(`${report.verdict.mustJudged - report.verdict.mustMet - report.verdict.mustPartly} missing`);
  await goodLayout(page, "v2live-years");
  await noSeriousFindings(page);
});

// CR-145: a CV that gives only dates: the months are counted, and the row shows the CV's own dates
test("YE-2: a CV with dates and no number: Missing, with the counted length and the dated line", async ({ page, api }) => {
  const report = await datesReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await page.goto("/");
  await fill(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  const row = page.locator("li.live-row", { hasText: "5 years of experience as a data analyst" });
  await expect(row).toHaveAttribute("data-status", "missing");
  await expect(row.getByText("The ad asks for 5 years. Your CV shows Mar 2024 to Sep 2025: 1 year 7 months, counted from these dates.")).toHaveCount(1);
  await expect(row.getByText("Data analyst, Sample Foods GmbH, Mar 2024 - Sep 2025")).toBeVisible();
  await goodLayout(page, "v2live-years-dates");
  await noSeriousFindings(page);
});

// CR-141: "Plan my CV for this ad". No AI: the page works it out from the result it already holds.
const planOfResult = async (page: import("@playwright/test").Page, api: import("./support").FakeApi, report: Awaited<ReturnType<typeof liveReport>>, cv: string, ad: string) => {
  api.answer("/api/v2/check", () => ({ json: { report } }));
  // the clipboard and the print window are the browser's own: what the page hands them is kept here to be read
  await page.addInitScript(() => {
    const w = window as unknown as { copied: string[]; printed: number };
    w.copied = [];
    w.printed = 0;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: (t: string) => (w.copied.push(t), Promise.resolve()) } });
    window.print = () => void w.printed++;
  });
  await page.goto("/");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(cv);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(ad);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.locator("#verdict")).toBeVisible();
};

test("PL-1: from a result to the plan by keyboard, copy, print, and back; nothing is sent or kept", async ({ page, context, api }) => {
  await planOfResult(page, api, await liveReport(), LIVE_CV, LIVE_AD);
  const open = page.getByRole("button", { name: P.PLAN_BUTTON });
  await open.focus();
  await page.keyboard.press("Enter");
  const plan = page.getByTestId("cv-plan");
  await expect(plan.getByRole("heading", { level: 1, name: P.PLAN_TITLE })).toBeFocused();
  for (const name of [P.MOVE_TITLE, P.CLEARER_TITLE, P.LEAVE_TITLE, P.CLAIM_TITLE]) await expect(plan.getByRole("heading", { name })).toBeVisible();
  await expect(page.locator("#verdict")).toBeHidden();
  await plan.getByRole("button", { name: P.PLAN_COPY }).click();
  await expect(plan.getByText(P.PLAN_COPIED)).toBeVisible();
  const copied = await page.evaluate(() => (window as unknown as { copied: string[] }).copied);
  expect(copied).toHaveLength(1);
  expect(copied[0]).toContain(P.CLAIM_TITLE);
  await plan.getByRole("button", { name: P.PLAN_PRINT }).click();
  expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  await goodLayout(page, "v2live-plan");
  await noSeriousFindings(page);
  await plan.getByRole("button", { name: P.PLAN_BACK }).click();
  await expect(page.locator("#verdict")).toBeVisible();
  await expect(plan).toHaveCount(0);
  await expect(open).toBeFocused();
  // the browser's own Back does the same, and does not leave the page
  await open.click();
  await expect(plan).toBeVisible();
  await page.goBack();
  await expect(page.locator("#verdict")).toBeVisible();
  await expect(plan).toHaveCount(0);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check"]);
  expect((await storageNames(page, context)).localStorage).toEqual([]);
});

test("PL-2: in the demo: the plan of the open ad, and back to its result", async ({ page, api }) => {
  await page.goto("/demo?ad=4");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: P.PLAN_BUTTON }).click();
  const plan = page.getByTestId("cv-plan");
  await expect(plan.getByRole("heading", { level: 2, name: P.PLAN_TITLE })).toBeFocused();
  await expect(plan).toContainText("Python for scheduled jobs"); // a line of this ad, under "Don't claim"
  await expect(page.locator(".demo-result #verdict")).toBeHidden();
  await goodLayout(page, "v2live-demo-plan");
  await noSeriousFindings(page);
  await plan.getByRole("button", { name: P.PLAN_BACK }).click();
  await expect(page.locator(".demo-result #verdict")).toBeVisible();
  await expect(page).toHaveURL(/\?ad=4$/);
  expect(api.calls).toEqual([]);
});

test("PL-3: a German CV and ad: the plan shows the German lines, and nothing sticks out", async ({ page, api }) => {
  const report = await germanReport();
  await planOfResult(page, api, report, GERMAN_CV, GERMAN_AD);
  await page.getByRole("button", { name: P.PLAN_BUTTON }).click();
  const plan = page.getByTestId("cv-plan");
  await expect(plan.locator("#plan-move").locator("..")).toContainText("Excel-Listen für die Abteilungsleitung gepflegt");
  await expect(plan.locator("#plan-leave").locator("..")).toContainText("Die Weihnachtsfeier für das ganze Büro organisiert");
  await expect(plan.locator("#plan-leave").locator("..")).not.toContainText("Sprachen");
  await goodLayout(page, "v2live-plan-german");
});

test("PL-4: printed, the plan is the whole page: no menu, no list of the demo, no result underneath", async ({ page }) => {
  await page.goto("/demo?ad=4");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: P.PLAN_BUTTON }).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("cv-plan").getByRole("heading", { name: P.CLAIM_TITLE })).toBeVisible();
  for (const hidden of [".demo-side", ".demo-head", ".demo-result #verdict", "footer", "[data-testid=cv-plan] button"]) await expect(page.locator(hidden).first(), hidden).toBeHidden();
});

// CR-149: "What decides first" stands above the rows, on a result and in the demo. Word lists on the page; nothing is sent.
test("DC-1: a result shows what decides first above the requirements: the ad's words, how strict, the CV's line", async ({ page, api }) => {
  const report = await germanReport();
  // the shared German ad asks nothing of this kind: one condition is added to the pasted text
  await planOfResult(page, api, report, GERMAN_CV, `${GERMAN_AD} Du sprichst fließend Deutsch.`);
  const block = page.getByTestId("decides");
  await expect(block.getByRole("heading", { name: C.DECIDES_TITLE })).toBeVisible();
  await expect(block.locator("li[data-decides]").first()).toBeVisible();
  expect((await block.boundingBox())!.y, "above the rows").toBeLessThan((await page.locator("#requirements").boundingBox())!.y);
  await goodLayout(page, "v2live-decides-german");
  await noSeriousFindings(page);
  expect(api.calls.map((c) => c.path)).toEqual(["/api/v2/check"]);
});

test("DC-2: in the demo, the clerk's ad asks three things, and the CV says what it says", async ({ page, api }) => {
  await page.goto("/demo?ad=2");
  await page.waitForLoadState("networkidle");
  const block = page.locator(".demo-result").getByTestId("decides");
  await expect(block.locator("li[data-decides]")).toHaveCount(3);
  await expect(block).toContainText("“German at B1 or above.”");
  await expect(block).toContainText(C.DECIDES_MUST);
  await goodLayout(page, "v2live-demo-decides");
  await noSeriousFindings(page);
  expect(api.calls).toEqual([]);
});

// CR-151: found on the side-by-side pictures. The live site has the file check in the menu (a second row on a phone); these tests run without that switch, so the link and its class are put in by hand.
test("NT-15: on a small phone with very large text the menu with the file check does not lie over the headline", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("phone"), "a small phone's layout");
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() =>
    document.addEventListener("DOMContentLoaded", () => {
      document.documentElement.style.fontSize = "200%";
      const el = document.createElement("style");
      el.textContent = "body * { font-family: Verdana, sans-serif !important; letter-spacing: 0.05em !important; }";
      document.head.append(el);
    }),
  );
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    document.querySelector(".topbar-inner")!.classList.add("has-files");
    const link = Object.assign(document.createElement("a"), { className: "topbar-link topbar-link-wide", textContent: "CV file check", href: "/v2/ats" });
    document.querySelector(".topbar-links")!.prepend(link);
  });
  const bar = (await page.locator(".topbar").boundingBox())!;
  expect((await page.getByRole("heading", { level: 1 }).boundingBox())!.y, "the headline starts under the header").toBeGreaterThanOrEqual(bar.y + bar.height);
});
