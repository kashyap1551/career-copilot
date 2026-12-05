import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page, TestInfo } from "@playwright/test";
import { skills } from "../fixtures/skills";
import { CHECK_BUTTON } from "../lib/cv/checkWording";
import { buildJob } from "../lib/engine/fromAd";
import { BULLETS_BUTTON_OPEN, BULLETS_NOTHING_TO_WRITE, BULLETS_TITLE, sourceLineOnly } from "../lib/saved/messages";
import type { ExtractedAd } from "../lib/schemas/job";
import { cvAnswer } from "./material";
import { openFullReport, pasteAndReadAd, pasteAndSendCv } from "./steps";
import { expect, scan, snap, test, type Answer } from "./support";

// CR-17: the CV bullets may also use a row the AI check judged met. The whole page, on desktop and phone, light and dark, with every /api call answered here
// (no AI). Invented material (e2e/material.ts). Worked out by hand BEFORE the run: the ad asks only for wound care, which is not in our skill list, and the
// "Wound care" the CV reading proposes comes from the wording and stays unticked. So before a check no requirement is met. The faked check judges the one
// requirement met on CV line 5 (the check's entries are the CV's 5 lines in order, so entry 5). Then exactly ONE pair is sent: the ad's sentence with line 5.
// The faked bullet is that line itself (a bullet needs 3 to 25 words), so the page names the line once. Review pictures: e2e/screenshots/review-crops/cr17/ (not committed).

const REQUIREMENT = "You can care for wounds.";
const LINE = "Dressed wounds on a surgical ward";
const BULLET = LINE;
const QUOTE = "Dressed wounds";
const AD = ["Ward helper at Imaginary Harbour Ltd", REQUIREMENT, "To apply, write to recruiter@example.org."].join("\n");
const EXTRACTION: ExtractedAd = {
  title: "Ward helper",
  company: "Imaginary Harbour Ltd",
  location: null,
  workMode: null,
  minYears: null,
  startDate: null,
  languages: [],
  otherConditions: [],
  requirements: [{ quote: REQUIREMENT, importance: "must", skills: [{ name: "Wound care" }] }],
};
const adAnswer = (): Answer => ({ json: { ...buildJob(EXTRACTION, AD, skills, { id: "pasted-ad", source: null }), extraction: EXTRACTION } });
const checkSays = (verdict: "met" | "partly"): Answer => ({ json: { answers: [{ requirement: 1, verdict, entry: 5, quote: QUOTE }], thrownAway: 0 } });
const written = { json: { bullets: [{ pair: 1, text: BULLET }], asked: 1, dropped: [] } };

const block = (page: Page) => page.locator(".bullets-block");
const nothing = (page: Page) => block(page).getByText(BULLETS_NOTHING_TO_WRITE);
const writeButton = (page: Page) => page.getByRole("button", { name: BULLETS_BUTTON_OPEN });
const card = (page: Page) => page.getByRole("region", { name: BULLETS_TITLE, exact: true });
const check = (page: Page) => page.getByRole("button", { name: CHECK_BUTTON(1) });

async function picture(page: Page, info: TestInfo, name: string) {
  const dir = join("e2e", "screenshots", "review-crops", "cr17");
  mkdirSync(dir, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  const b = (await block(page).boundingBox())!;
  await page.screenshot({ path: join(dir, `${info.project.name}-${name}.png`), fullPage: true, clip: b });
}

test("BB4: the only met row comes from the check: the button is there and sends exactly that pair; other answers take it away", async ({ page, api }, info) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  api.answer("/api/check", (_, n) => checkSays(n === 2 ? "partly" : "met"));
  api.answer("/api/bullets", () => written);
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page, AD);
  await expect(page.getByText(/^Fit: /)).toBeVisible();
  await openFullReport(page);

  // before a check: nothing is met, so nothing to write from
  await expect(nothing(page)).toBeVisible();
  await expect(writeButton(page)).toHaveCount(0);

  // the check judges the row met: the closed block with its button; the check sends nothing to the bullets route
  await check(page).click();
  await expect(writeButton(page)).toHaveAttribute("aria-expanded", "false");
  await expect(nothing(page)).toHaveCount(0);
  expect(api.of("/api/bullets")).toHaveLength(0);
  await snap(page, info, "20-bullets-check-met");
  await scan(page, info, "20-bullets-check-met");
  await picture(page, info, "check-met");

  // the press sends exactly that pair
  await writeButton(page).click();
  await expect(card(page).getByRole("listitem")).toHaveText([`${BULLET}${sourceLineOnly(5)}`]);
  expect(api.of("/api/bullets").map((c) => c.body)).toEqual([{ pairs: [{ id: 1, requirement: REQUIREMENT, line: LINE }] }]);
  await snap(page, info, "21-bullets-check-written");
  await scan(page, info, "21-bullets-check-written");
  await picture(page, info, "written");

  // a second check says partly: the bullets go with the answer they were written from
  await check(page).click();
  await expect(nothing(page)).toBeVisible();
  await expect(card(page)).toHaveCount(0);

  // a third check says met again: the block is closed; the old bullets do not come back without a press
  await check(page).click();
  await expect(writeButton(page)).toHaveAttribute("aria-expanded", "false");
  await expect(card(page)).toHaveCount(0);

  // the same ad read again: the check's answers go, and with them the pair
  await pasteAndReadAd(page, AD);
  await openFullReport(page); // a new reading starts with the short report again
  await expect(nothing(page)).toBeVisible();
  await expect(writeButton(page)).toHaveCount(0);
  expect(api.of("/api/bullets")).toHaveLength(1);
});
