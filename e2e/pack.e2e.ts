import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page, TestInfo } from "@playwright/test";
import { skills } from "../fixtures/skills";
import { buildJob } from "../lib/engine/fromAd";
import { DEMO_BULLETS_LABEL } from "../lib/demo/messages";
import { CLAIM_C19, PACK_TICK_NEEDED } from "../lib/privacy/messages";
import * as launch from "../lib/shell/launchWording";
import * as words from "../lib/shell/packWording";
import type { ExtractedAd } from "../lib/schemas/job";
import { cvAnswer } from "./material";
import { openFullReport, pasteAndReadAd, pasteAndSendCv, tick } from "./steps";
import { expect, goodLayout, scan, snap, storageNames, test, type Answer } from "./support";

// CR-32: the interview pack on the whole page, desktop and phone, light and dark, with a STAND-IN answer for /api/pack (no AI). Invented material.
// Worked out by hand BEFORE the run: the person keeps SQL (CV line 4); the ad asks SQL and Excel (musts). So SQL is met on line 4 and Excel is missing,
// and the request holds the cited line 4 first, then lines 1, 2, 3 and 5. The stand-in answer holds two planted faults the page must catch itself (a point
// that cites words its line does not have, and a "why me" that claims "led"), and says the route dropped one question for a new number.
// CR-33: the request also carries the language code read from the ad (English, no form of address). The stand-in answer also holds a question about the
// missing Excel with no points (kept, with a line that says why), one about Excel WITH a point (the page drops it) and a German question for the employer
// (wrong language).
// Review pictures: e2e/screenshots/review-crops/cr32/ (not committed).

const AD = ["Boat shed helper at Imaginary Harbour Ltd", "You write SQL queries.", "You know Excel.", "To apply, write to recruiter@example.org."].join("\n");
const EXTRACTION: ExtractedAd = {
  title: "Boat shed helper",
  company: "Imaginary Harbour Ltd",
  location: null,
  workMode: null,
  minYears: null,
  startDate: null,
  languages: [],
  otherConditions: [],
  requirements: [
    { quote: "You write SQL queries.", importance: "must", skills: [{ name: "SQL" }] },
    { quote: "You know Excel.", importance: "must", skills: [{ name: "Excel" }] },
  ],
};
const adAnswer = (): Answer => ({ json: { ...buildJob(EXTRACTION, AD, skills, { id: "pasted-ad", source: null }), extraction: EXTRACTION } });

const L4 = "Wrote SQL queries for the weekly report";
const SENT = {
  title: "Boat shed helper",
  company: "Imaginary Harbour Ltd",
  language: "en",
  address: null,
  requirements: [
    { id: 1, text: "You write SQL queries.", importance: "must", result: "met", lines: [4] },
    { id: 2, text: "You know Excel.", importance: "must", result: "missing", lines: [] },
  ],
  lines: [
    { n: 4, text: L4 },
    { n: 1, text: "Alex Example, boat shed helper" },
    { n: 2, text: "Email: [email removed]" },
    { n: 3, text: "Phone: [phone removed]" },
    { n: 5, text: "Dressed wounds on a surgical ward" },
  ],
};
const STAND_IN: Answer = {
  json: {
    pack: {
      questions: [
        {
          question: "How do you write your queries?",
          requirement: 1,
          points: [
            { text: "Speak about the weekly report.", line: 4, quote: "Wrote SQL queries" },
            { text: "Speak about the ward.", line: 5, quote: "weekly report" },
          ],
        },
        { question: "How do you work on a ward?", requirement: null, points: [{ text: "Speak about dressing wounds.", line: 5, quote: "Dressed wounds" }] },
        { question: "How would you start with Excel?", requirement: 2, points: [] },
        { question: "What do you know about Excel?", requirement: 2, points: [{ text: "Speak about the weekly report.", line: 4, quote: "Wrote SQL queries" }] },
      ],
      gaps: [{ requirement: 2, advice: "Say that your CV does not show Excel yet.", line: null, quote: null }],
      ask: ["What does a usual week look like?", "Who would show me the ropes?", "Wie ist das Team?"],
      whyMe: [
        { text: "You wrote SQL queries.", line: 4, quote: "Wrote SQL queries" },
        { text: "You led a surgical ward.", line: 5, quote: "surgical ward" },
      ],
    },
    dropped: [{ part: "question", reason: "new-number" }],
  },
};
const DROPPED = [
  `1: ${words.PACK_REASON_WORDS["bad-citation"]}`,
  `1: ${words.PACK_REASON_WORDS["wrong-language"]}`,
  `1: ${words.PACK_REASON_WORDS["new-number"]}`,
  `1: ${words.PACK_REASON_WORDS["new-claim"]}`,
  `1: ${words.PACK_REASON_WORDS["points-for-missing"]}`,
];

const card = (page: Page) => page.getByRole("region", { name: launch.SUMMARY_TITLE, exact: true });
const pack = (page: Page) => page.getByRole("region", { name: words.PACK_TITLE, exact: true });
const make = (page: Page) => page.locator(".summary-zone").getByRole("button", { name: words.PACK_BUTTON });
const BUSY = "The AI service is busy right now. Please try again in a minute.";

async function picture(page: Page, info: TestInfo, name: string, part?: Locator) {
  const dir = join("e2e", "screenshots", "review-crops", "cr32");
  mkdirSync(dir, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  const clip = part ? (await part.boundingBox())! : undefined;
  await page.screenshot({ path: join(dir, `${info.project.name}-${name}.png`), fullPage: true, ...(clip ? { clip } : {}) });
}

async function noSerious(page: Page, info: TestInfo, name: string) {
  const result = await new AxeBuilder({ page }).analyze();
  const bad = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  console.log(`axe | ${info.project.name} | ${name} | ${bad.map((v) => `${v.impact} ${v.id} x${v.nodes.length}`).join(", ") || "0 serious, 0 critical"}`);
  expect(bad.map((v) => v.id), name).toEqual([]);
}

async function toCard(page: Page) {
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page, AD);
  await expect(card(page)).toContainText("1 of 2 must-haves met");
}

test("PK32-1: the tick is needed; one press, one send; the pack beside its CV lines; what was dropped and why; the download; nothing kept", async ({ page, context, api }, info) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  api.answer("/api/pack", () => STAND_IN);
  await toCard(page);
  await expect(page.getByText(words.PACK_SHORT)).toBeVisible();
  await expect(page.getByText(CLAIM_C19)).toBeHidden();
  await expect(make(page)).toHaveAttribute("aria-expanded", "false");
  await expect(pack(page)).toHaveCount(0);
  await picture(page, info, "short-report-with-buttons", page.locator(".summary-zone"));

  await tick(page).uncheck();
  await make(page).click();
  await expect(page.getByText(PACK_TICK_NEEDED)).toBeVisible();
  expect(api.of("/api/pack")).toHaveLength(0);

  await tick(page).check();
  const kept = await storageNames(page, context);
  await make(page).click();
  await expect(pack(page)).toBeVisible();
  expect(api.of("/api/pack").map((c) => c.body)).toEqual([SENT]);
  await expect(page.getByText(PACK_TICK_NEEDED)).toHaveCount(0);

  const p = pack(page);
  await expect(p.getByRole("heading", { level: 3 })).toHaveText([words.PACK_QUESTIONS, words.PACK_GAPS, words.PACK_ASK, words.PACK_WHY]);
  await expect(p).toContainText(words.PACK_LABEL);
  await expect(p.locator("ol > li")).toHaveCount(3);
  await expect(p.locator("ol > li").nth(2)).toHaveText(`How would you start with Excel?${words.PACK_NO_OUTLINE}`);
  await expect(p).not.toContainText("What do you know about Excel?");
  await expect(p).not.toContainText("Wie ist das Team?");
  await expect(p.locator("ol > li").first()).toContainText(`Speak about the weekly report.CV line 4: "Wrote SQL queries"`);
  await expect(p).not.toContainText("Speak about the ward.");
  await expect(p).not.toContainText("You led a surgical ward.");
  await expect(p).toContainText("“You know Excel.”Say that your CV does not show Excel yet.");
  for (const line of [words.packFewQuestions(3), words.packFewAsk(2), words.packFewWhy(1), words.packDroppedHead(5), ...DROPPED]) await expect(p).toContainText(line);
  await goodLayout(page, "interview pack");
  await snap(page, info, "25-pack-shown");
  await scan(page, info, "25-pack-shown");
  await noSerious(page, info, "pack-shown");
  await picture(page, info, "pack", p);
  await picture(page, info, "page-with-pack");

  const [download] = await Promise.all([page.waitForEvent("download"), p.getByRole("button", { name: words.PACK_DOWNLOAD }).click()]);
  expect(download.suggestedFilename()).toBe("interview-pack-boat-shed-helper-imaginary-harbour-ltd.txt");
  const file = readFileSync(await download.path(), "utf8").split("\n");
  expect(file[0]).toBe("Interview pack: Boat shed helper, Imaginary Harbour Ltd");
  for (const line of ["1. How do you write your queries?", '     CV line 4: "Wrote SQL queries"', "3. How would you start with Excel?", `   ${words.PACK_NO_OUTLINE}`, "- You know Excel.", "  Say that your CV does not show Excel yet.", words.packDroppedHead(5)]) expect(file).toContain(line);
  expect(file.join("\n")).not.toContain("You led a surgical ward.");

  // hidden and shown again without another send; nothing was stored
  await page.locator(".summary-zone").getByRole("button", { name: words.PACK_HIDE }).click();
  await expect(pack(page)).toHaveCount(0);
  await page.locator(".summary-zone").getByRole("button", { name: words.PACK_SHOW }).click();
  await expect(pack(page)).toBeVisible();
  expect(api.of("/api/pack")).toHaveLength(1);
  expect(await storageNames(page, context)).toEqual(kept);
});

test("PK32-2: the button below the CV bullets opens the same pack under the short report; the keyboard; 'Yes, delete everything' takes it away", async ({ page, api }) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  api.answer("/api/pack", () => STAND_IN);
  await toCard(page);
  await openFullReport(page);
  const lower = page.locator(".pack-offer").getByRole("button", { name: words.PACK_BUTTON });
  await lower.focus();
  await page.keyboard.press("Enter");
  await expect(pack(page)).toBeVisible();
  expect(api.of("/api/pack")).toHaveLength(1);
  const [packBox, fullBox] = [(await pack(page).boundingBox())!, (await page.locator(".report-full").boundingBox())!];
  expect(packBox.y).toBeLessThan(fullBox.y);
  await expect(page.locator(".pack-panel")).toBeFocused();
  await expect(pack(page).getByRole("heading", { name: words.PACK_TITLE })).toBeInViewport();

  await page.getByRole("button", { name: "Delete everything saved on this device" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(pack(page)).toHaveCount(0);
  await expect(tick(page)).not.toBeChecked();
  await make(page).click();
  await expect(page.getByText(PACK_TICK_NEEDED)).toBeVisible();
  expect(api.of("/api/pack")).toHaveLength(1);
});

test("PK32-3: a busy service is said plainly and nothing is sent again by itself; then nothing passed", async ({ page, api, guard }, info) => {
  guard.expectStatus(429);
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  api.answer("/api/pack", (_, n) => (n === 1 ? { status: 429, json: { error: BUSY } } : { json: { pack: { questions: [], gaps: [], ask: [], whyMe: [] }, dropped: [{ part: "question", reason: "new-skill" }] } }));
  await page.clock.install();
  await toCard(page);
  await make(page).click();
  await expect(page.getByText(BUSY)).toBeVisible();
  await page.clock.fastForward(180_000);
  expect(api.of("/api/pack")).toHaveLength(1);
  await expect(make(page)).toBeEnabled();
  await snap(page, info, "26-pack-busy");
  await scan(page, info, "26-pack-busy");
  await noSerious(page, info, "pack-busy");
  await picture(page, info, "busy", page.locator(".summary-zone"));

  await make(page).click();
  await expect(page.getByText(words.PACK_NONE_PASSED)).toBeVisible();
  await expect(page.getByText(`1: ${words.PACK_REASON_WORDS["new-skill"]}`)).toBeVisible();
  await expect(pack(page)).toHaveCount(0);
  expect(api.of("/api/pack")).toHaveLength(2);
});

// CR-35: the demo with the owner's run of 2026-12-05 in lib/demo/preparedPacks.json. By hand from that run: "Dashboard Specialist" has 8 questions, the first
// about the missing Power BI with no outline, one advice (its one missing must-have), and nothing the page's checks drop. "Records Clerk" has no pack.
test("PK32-4: the demo shows only a prepared pack, under its label, with no button that makes one; another ad says there is none; nothing is asked", async ({ page, api }, info) => {
  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  const open = (title: string) => page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Open" }).click();
  const buttons = page.getByRole("button", { name: /interview pack/i });

  await open("Dashboard Specialist");
  await expect(buttons).toHaveText([words.DEMO_PACK_SHOW]);
  await expect(pack(page)).toHaveCount(0);
  await buttons.click();
  const p = pack(page);
  await expect(p).toContainText(DEMO_BULLETS_LABEL);
  await expect(p.locator("ol > li")).toHaveCount(8);
  await expect(p.getByText(words.PACK_NO_OUTLINE)).toHaveCount(1);
  await expect(p).toContainText("“Power BI is required.”Explain that your CV does not show Power BI experience");
  await expect(p).not.toContainText("dropped by the checks");
  await expect(page.getByText(words.DEMO_PACK_NONE)).toHaveCount(0);
  await expect(buttons).toHaveText([words.PACK_HIDE]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await goodLayout(page, "demo prepared pack");
  await noSerious(page, info, "demo-pack-prepared");
  await picture(page, info, "demo-prepared", p);

  await open("Records Clerk");
  await expect(page.getByText(words.DEMO_PACK_NONE)).toBeVisible();
  await expect(buttons).toHaveCount(0);
  await expect(pack(page)).toHaveCount(0);
  expect([api.calls, asked.filter((u) => !u.startsWith("blob:"))]).toEqual([[], []]);
});
