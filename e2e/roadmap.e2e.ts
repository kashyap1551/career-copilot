import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page, TestInfo } from "@playwright/test";
import { expect, goodLayout, scan, storageNames, test } from "./support";

// CR-9: the roadmap report, the dated timeline and the analytics, on the demo's ten invented ads. Every expected line below was worked out by hand
// from the table of the demo ads (docs/PLAN-9.1.md amendment A4: the person has SQL, Tableau and Excel and the city Berlin) BEFORE the page drew any
// of it. Nothing is sent: a call to /api would fail the test (e2e/support.ts). Review pictures: e2e/screenshots/review-crops/cr9/.

const BASIS = "Based on 10 saved ads we could judge and the profile in use. Every number was counted by the app from them; none is a prediction.";
const ASKED = "Asked as a must-have in 4 of your 10 saved ads, and as a nice-to-have in 1.";
const REPORT = [
  BASIS,
  "Already Strong: 3 jobs (Insight Analyst, Quillon Foods Ltd; Records Clerk, Marrowby Freight Ltd; Revenue Analyst, Tarnbridge Mills Ltd)",
  "Skills to build, in order:",
  "1. Power BI: unlocks 2 jobs (Dashboard Specialist, Corvane Tools Ltd; Management Reporting Lead, Haldane Paper Ltd). Total so far: 2 jobs.",
  ASKED,
  "2. Python: unlocks 4 jobs (BI Engineer, Pellwick Print Ltd; Budget Analyst, Ostrander Glass Ltd; Data Platform Engineer, Fenwick Quarry Ltd; Campaign Analyst, Yarrowdale Games Ltd). Total so far: 6 jobs.",
  ASKED,
  "A skill can be asked in more ads than it unlocks: an ad may need more than one skill, may already be unlocked by a skill higher up this list, or may be held back by something other than skills.",
  "Blocked jobs (skills alone can't make these Strong): 1",
  "- Site Coordinator, Wexcombe Textiles Ltd: blocked by 1 thing; it can't be closed soon",
  "(can't be closed soon) The job is in Exampleville; the cities on your profile are: Berlin.",
  "Timeline from skills in progress: none.",
];

// Asked skills by hand: SQL must in ads 1, 3, 4, 6, 9 (nice in 7); Excel must 2, 3, 5, 8 (nice 1); Power BI must 6, 7, 8, 10 (nice 2);
// Python must 4, 5, 6, 10 (nice 2); Tableau must 1, 7, 9 (nice 4). Ties by name.
const MINE = [
  "SQL (on your profile): must-have in 5 ads, nice-to-have in 1 ad",
  "Excel (on your profile): must-have in 4 ads, nice-to-have in 1 ad",
  "Tableau (on your profile): must-have in 3 ads, nice-to-have in 1 ad",
];
const ANALYTICS = [
  BASIS,
  "Fit levels across your saved ads",
  "(These are the levels shown on your saved ads, counted against the profile in use.)",
  "Strong: 3 of your 10 saved ads",
  "Good: 4 of your 10 saved ads",
  "Stretch: 2 of your 10 saved ads",
  "Long shot: 1 of your 10 saved ads",
  "Skills asked across your 10 saved ads",
  MINE[0],
  MINE[1],
  "Power BI (not on your profile): must-have in 4 ads, nice-to-have in 1 ad",
  "Python (not on your profile): must-have in 4 ads, nice-to-have in 1 ad",
  MINE[2],
  "Skills of yours that are asked for in your 10 saved ads",
  ...MINE,
];

const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const background = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);
const CARD = { light: "rgb(255, 255, 255)", dark: "rgb(23, 24, 29)" }; // CR-65: --surface-raised, dark #17181d
const ACCENT = { light: "rgb(15, 118, 110)", dark: "rgb(92, 203, 189)" }; // CR-65: the family's Career accent, dark #5ccbbd
const schemeOf = (info: TestInfo) => (info.project.name.endsWith("-dark") ? "dark" : "light");

async function picture(l: Locator, info: TestInfo, name: string) {
  const dir = join("e2e", "screenshots", "review-crops", "cr9");
  mkdirSync(dir, { recursive: true });
  const page = l.page();
  await page.evaluate(() => window.scrollTo(0, 0)); // or the banner that stays at the top is drawn across the picture
  const b = (await l.boundingBox())!;
  await page.screenshot({ path: join(dir, `${info.project.name}-${name}.png`), fullPage: true, clip: b });
}

async function openDemo(page: Page) {
  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
}

test("R1: the demo shows the roadmap report for its ten ads; the keyboard opens it, copies it and closes it", async ({ page, context, api }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openDemo(page);
  await expect(region(page, "Your roadmap report")).toHaveCount(0);
  const open = page.getByRole("button", { name: "Make my roadmap report" });
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await open.focus();
  await page.keyboard.press("Enter");
  const report = region(page, "Your roadmap report");
  await expect(report.getByRole("heading", { level: 2, name: "Your roadmap report" })).toBeVisible();
  await expect(report.getByRole("listitem")).toHaveText(REPORT);
  const close = page.getByRole("button", { name: "Hide the roadmap report" });
  await expect(close).toBeFocused();
  await expect(close).toHaveAttribute("aria-expanded", "true");
  expect(await background(report)).toBe(CARD[schemeOf(info)]);
  await goodLayout(page, "the demo's roadmap report");
  await scan(page, info, "13-demo-report");
  await picture(report, info, "report");

  await page.keyboard.press("Tab");
  const copy = report.getByRole("button", { name: "Copy report as text" });
  await expect(copy).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(report.getByRole("status")).toHaveText("Copied.");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.split("\n")).toEqual(["Your roadmap report", ...REPORT.map((l) => (l === ASKED ? `    ${l}` : l))]);

  await close.focus();
  await page.keyboard.press("Enter");
  await expect(report).toHaveCount(0);
  expect(api.calls).toEqual([]);
});

test("R2: the demo shows the analytics for its ten ads; the bars are hidden from screen readers and the numbers are in the words", async ({ page, context, api }, info) => {
  await openDemo(page);
  const open = page.getByRole("button", { name: "Show my analytics" });
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await open.focus();
  await page.keyboard.press("Enter");
  const block = region(page, "Your analytics");
  await expect(block.getByRole("heading", { level: 2, name: "Your analytics" })).toBeVisible();
  await expect(block.getByRole("listitem")).toHaveText(ANALYTICS);
  await expect(page.getByRole("button", { name: "Hide the analytics" })).toHaveAttribute("aria-expanded", "true");

  const bars = block.locator("[data-bar]");
  await expect(bars).toHaveCount(4);
  expect(await bars.evaluateAll((els) => els.map((el) => [el.getAttribute("data-bar"), el.getAttribute("aria-hidden"), el.textContent]))).toEqual([
    ["3/10", "true", ""], ["4/10", "true", ""], ["2/10", "true", ""], ["1/10", "true", ""],
  ]);
  // each bar's filled part is the count as a part of its track
  const parts = await bars.evaluateAll((els) => els.map((el) => Math.round((el.firstElementChild!.getBoundingClientRect().width / el.getBoundingClientRect().width) * 10)));
  expect(parts).toEqual([3, 4, 2, 1]);
  expect(await background(block)).toBe(CARD[schemeOf(info)]);
  expect(await background(bars.first().locator("div"))).toBe(ACCENT[schemeOf(info)]);

  await goodLayout(page, "the demo's analytics");
  await scan(page, info, "14-demo-analytics");
  await picture(block, info, "analytics");
  expect(api.calls).toEqual([]);
  expect(await storageNames(page, context)).toEqual({ localStorage: [], sessionStorage: [], indexedDB: [], cookies: [] });
});

// By hand: with Power BI in progress, ads 7 (Power BI, Tableau) and 8 (Power BI, Excel) lack only Power BI: two more Strong matches by its date.
test("R3: a skill in progress gives the dated timeline in What to learn, and the report and the analytics follow", async ({ page }, info) => {
  await openDemo(page);
  const box = region(page, "What to learn");
  await expect(box.getByText("Timeline from skills in progress: none.")).toBeVisible();
  await page.getByLabel("Skill you are learning").fill("Power BI");
  await page.getByLabel("Expected date").fill("2027-03-01");
  await page.getByLabel("Expected date").locator("xpath=following-sibling::button").click();
  const timeline = [
    "Timeline from skills in progress:",
    "These counts assume you learn each skill by its expected date.",
    "By 2027-03-01 (Power BI): 2 more Strong matches (Dashboard Specialist, Corvane Tools Ltd; Management Reporting Lead, Haldane Paper Ltd).",
  ];
  await expect(box.locator("ul").nth(2).getByRole("listitem")).toHaveText(timeline);
  await expect(box.getByText("Power BI (you are learning it, expected 2027-03-01): must-have in 4 ads, nice-to-have in 1 ad")).toBeVisible();

  await page.getByRole("button", { name: "Make my roadmap report" }).click();
  const report = region(page, "Your roadmap report");
  for (const line of timeline) await expect(report.getByRole("listitem").filter({ hasText: line })).toHaveCount(1);
  await expect(report.getByText("1. Power BI (in progress, expected 2027-03-01): unlocks 2 jobs (Dashboard Specialist, Corvane Tools Ltd; Management Reporting Lead, Haldane Paper Ltd). Total so far: 2 jobs.")).toBeVisible();
  await page.getByRole("button", { name: "Show my analytics" }).click();
  await expect(region(page, "Your analytics").getByText("Power BI (you are learning it, expected 2027-03-01): must-have in 4 ads, nice-to-have in 1 ad")).toBeVisible();

  await goodLayout(page, "the demo's timeline");
  await scan(page, info, "15-demo-timeline");
  await picture(box, info, "timeline");
});

// The colours come from the page's own tokens, so a chosen theme wins over the system's from the first drawing (the head script, app/theme.ts).
test("R4: a chosen theme colours the report and the analytics against the system's", async ({ page }, info) => {
  const chosen = schemeOf(info) === "dark" ? "light" : "dark";
  await page.addInitScript((value) => window.localStorage.setItem("career-copilot.theme", value), chosen);
  await openDemo(page);
  await page.getByRole("button", { name: "Make my roadmap report" }).click();
  await page.getByRole("button", { name: "Show my analytics" }).click();
  expect(await background(region(page, "Your roadmap report"))).toBe(CARD[chosen]);
  expect(await background(region(page, "Your analytics"))).toBe(CARD[chosen]);
  expect(await background(region(page, "Your analytics").locator("[data-bar] > div").first())).toBe(ACCENT[chosen]);
});
