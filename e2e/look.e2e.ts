import type { Locator, Page } from "@playwright/test";
import { PAUSED_MESSAGE } from "../lib/ai/enabled";
import { CV_TICK } from "../lib/privacy/messages";
import { partProgress } from "../lib/cv/partMessages";
import { adAnswer, cvAnswer, emptyReading, LONG_CV } from "./material";
import { openFullReport, pasteAndReadAd, pasteAndSendCv, sendCv, cvBox } from "./steps";
import { expect, halfEmptyText, longestLine, test } from "./support";

// ST-6b: the look the owner asked for in the second round, measured. Sizes and places only; the words are guarded by e2e/text-baseline.json.

const style = (l: Locator, ...names: string[]) => l.evaluate((el, n) => n.map((x) => getComputedStyle(el).getPropertyValue(x)), names);
const phone = (page: Page) => page.viewportSize()!.width < 500;
const card = (page: Page, heading: string) => page.locator("section", { has: page.getByRole("heading", { name: heading, exact: true }) }).last();
const MUTED = "rgb(75, 81, 96)"; // CR-65: --ink-secondary #4b5160

async function toReport(page: Page, api: { answer: (p: string, f: () => ReturnType<typeof cvAnswer>) => void }) {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page);
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  await openFullReport(page);
}

// ST-8 (hand-updated with the owner's approval): the product name is larger on the first screen, 44px on a wide screen and 32px on a phone (before: 32 and 26).
// ST-8b (hand-updated with the owner's approval): the brand is shown once, in the top bar; the big title has no drawing.
test("L1: a header band across the screen with a big title and a lede, the drawn mark only in the top bar", async ({ page }) => {
  await page.goto("/");
  const header = page.locator("main > header");
  const box = (await header.boundingBox())!;
  expect([box.x, box.width]).toEqual([0, page.viewportSize()!.width]);
  expect(await style(header, "background-color", "border-bottom-width")).toEqual(["rgb(255, 255, 255)", "1px"]);
  const title = page.getByRole("heading", { level: 1, name: "Career Co-pilot" });
  expect(await style(title, "font-size", "font-weight")).toEqual([phone(page) ? "32px" : "44px", "700"]);
  await expect(title.locator("svg")).toHaveCount(0);
  await expect(page.locator(".topbar .brand svg[aria-hidden]")).toHaveCount(1);
  expect(await style(header.getByText("Add your CV, confirm your profile, paste a job ad, and see where you stand."), "font-size", "color")).toEqual(["18px", MUTED]);
});

test("L2: the type scale: card titles 20px, group titles and labels 16px, fine print 14px", async ({ page, api }) => {
  await toReport(page, api);
  for (const name of ["Your CV", "The job ad", "Confirm your profile"]) expect(await style(page.getByRole("heading", { name, exact: true }), "font-size", "font-weight"), name).toEqual(["20px", "600"]);
  expect(await style(page.getByRole("heading", { name: "Skills found in your CV" }), "font-size", "font-weight")).toEqual(["16px", "600"]);
  expect(await style(page.locator('label[for="cv-text"]'), "font-size")).toEqual(["16px"]);
  expect(await style(page.locator("label", { hasText: CV_TICK }), "font-size")).toEqual(["16px"]); // CR-32: the tick has new words
  // CR-26 (hand-updated with the owner's approval): the made-up CV notice is gone.
  await expect(page.getByText(/made-up CV for now/)).toHaveCount(0);
});

test("L3: the optional groups of the confirm box are quieter, each under a hairline", async ({ page, api }) => {
  await toReport(page, api);
  for (const name of ["Add a skill by hand", "Skills you are learning", "What the job should be judged against"]) {
    const h = page.getByRole("heading", { name, exact: true });
    expect(await style(h, "font-size", "font-weight", "color"), name).toEqual(["14px", "600", MUTED]);
    expect(await style(h.locator(".."), "border-top-width", "padding-top"), name).toEqual(["1px", "24px"]);
  }
  for (const name of ["Languages", "Cities you can work in (separate with commas)", "Work modes you accept", "Years of experience (total)", "Available from"]) {
    expect(await style(page.getByText(name, { exact: true }), "font-size", "font-weight", "color"), name).toEqual(["14px", "600", MUTED]);
  }
  expect(await style(page.getByRole("heading", { name: "From your wording, keep only if true" }), "font-size")).toEqual(["16px"]);
  // a title and the note under it never overlap, and stay close together
  for (const name of ["Add a skill by hand", "What the job should be judged against"]) {
    const h = page.getByRole("heading", { name, exact: true });
    const title = (await h.boundingBox())!;
    // CR-31: the note about a hand-added skill is a short notice (its line stands in the notice's box)
    const note = (await h.locator("xpath=following-sibling::*[1]/descendant-or-self::p[1]").boundingBox())!;
    const space = note.y - (title.y + title.height);
    expect(space, `${name}: space under the title`).toBeGreaterThanOrEqual(4);
    expect(space, `${name}: space under the title`).toBeLessThanOrEqual(12);
  }
});

// ST-8 (hand-updated with the owner's approval): on a wide screen the CV and job-ad cards stand side by side and the report spans both. At 1280 wide:
// the page is 70rem (1120) with 16px at each side, so 1088 from x 96; two columns with 24px between are 532 each, the second from x 652.
// On the phone there is one column: every card is 358 from x 16.
test("L4: the report: a band, rows under hairlines with the chip on the left (stacked on the phone), as wide as the cards above it", async ({ page, api }) => {
  await toReport(page, api);
  const report = card(page, "Boat shed helper, Imaginary Harbour Ltd");
  const [cvCard, adCard, whole] = [await card(page, "Your CV").boundingBox(), await card(page, "The job ad").boundingBox(), await report.boundingBox()];
  const across = (b: { x: number; width: number }) => [b.x, b.width];
  expect([across(cvCard!), across(adCard!), across(whole!)]).toEqual(phone(page) ? [[16, 358], [16, 358], [16, 358]] : [[96, 532], [652, 532], [96, 1088]]);
  if (!phone(page)) expect(adCard!.y).toBe(cvCard!.y);
  expect(whole!.y).toBeGreaterThan(adCard!.y + adCard!.height);
  const row = report.locator("li", { hasText: "You write SQL queries." });
  expect(await style(row, "border-left-width", "border-right-width", "border-bottom-width")).toEqual(["0px", "0px", "0px"]);
  const need = (await row.getByText("“You write SQL queries.”").boundingBox())!;
  const chip = (await row.getByText("Met", { exact: true }).boundingBox())!;
  const cited = row.getByText(/CV line 4/);
  if (phone(page)) expect(chip.y).toBeGreaterThan(need.y + need.height - 1);
  else expect(chip.x + chip.width).toBeLessThan(need.x);
  expect((await cited.boundingBox())!.y).toBeGreaterThan(need.y);
  expect(await style(cited, "border-left-width", "color")).toEqual(["2px", MUTED]);
});

test("L5: delete everything is a quiet red text action, in its place, 44px high, underlined when it has the focus", async ({ page }) => {
  await page.goto("/");
  const del = page.getByRole("button", { name: "Delete everything saved on this device" });
  await expect(del).toBeVisible();
  expect(await style(del, "border-top-width", "background-color", "color", "text-decoration-line")).toEqual(["0px", "rgba(0, 0, 0, 0)", "rgb(185, 28, 28)", "none"]);
  expect((await del.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await del.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  expect(await style(del, "text-decoration-line")).toEqual(["underline"]);
  await del.click();
  for (const name of ["Yes, delete everything", "Cancel"]) {
    const b = page.getByRole("button", { name });
    expect(await style(b, "border-top-width"), name).toEqual(["0px"]);
    expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test("L6: Send for reading is pale only when it really is disabled: no text yet; with text and no tick it looks and works enabled", async ({ page }) => {
  await page.goto("/");
  await expect(sendCv(page)).toBeDisabled();
  expect(await style(sendCv(page), "opacity")).toEqual(["0.55"]);
  await cvBox(page).fill("Wrote SQL queries for the weekly report");
  await expect(sendCv(page)).toBeEnabled();
  expect(await style(sendCv(page), "opacity", "background-color")).toEqual(["1", "rgb(15, 118, 110)"]);
  await sendCv(page).click();
  await expect(page.getByText("Tick the box before you send your CV.")).toBeVisible();
});

// ST-7a: text fills its box, in every state of the page; the longest line is printed for the report.
test("L7: no box holds a half-empty text column, in any state", async ({ page, api, guard }, info) => {
  let longest = 0;
  const look = async (state: string) => {
    expect(await halfEmptyText(page), state).toEqual([]);
    longest = Math.max(longest, await longestLine(page));
  };
  guard.expectStatus(503);
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", (_, n) => (n === 1 ? adAnswer() : { status: 503, json: { error: PAUSED_MESSAGE } }));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Delete everything saved on this device" })).toBeVisible();
  await look("start");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await page.getByRole("button", { name: "Save on this device" }).click();
  await look("confirm");
  await pasteAndReadAd(page);
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  await look("short report");
  await openFullReport(page);
  await page.getByRole("button", { name: "Save this ad" }).click();
  await expect(page.getByRole("button", { name: "Open" })).toBeVisible();
  await look("report, saved ad and what to learn");
  await page.getByRole("button", { name: "Read this ad" }).click();
  await expect(page.getByText(PAUSED_MESSAGE)).toBeVisible();
  await look("AI off");

  api.answer("/api/cv", (_, n) => (n === 2 ? emptyReading : { status: 502, json: { error: "Invented service error." } }));
  guard.expectStatus(502);
  await page.clock.install();
  await page.reload();
  await pasteAndSendCv(page, LONG_CV);
  await expect(page.getByText(partProgress(2, 3))).toBeVisible();
  await look("long CV, progress");
  await page.clock.fastForward(25_000);
  await expect(page.getByText("Invented service error.")).toBeVisible();
  await look("long CV, part failed");

  await page.goto("/demo");
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Open" }).first().click();
  await look("demo with a short report");
  await openFullReport(page);
  await look("demo with an open report");
  console.log(`longest | ${info.project.name} | ${longest} characters`);
});

test("L8: the check button is primary, like the other buttons that send to the AI, right under its notice", async ({ page, api }) => {
  await toReport(page, api);
  const check = page.getByRole("button", { name: /^Check \d+ requirement/ });
  expect(await style(check, "background-color", "color")).toEqual(["rgb(15, 118, 110)", "rgb(255, 255, 255)"]);
  expect(await check.evaluate((b) => b.parentElement!.previousElementSibling!.textContent)).toContain("When you press the check button");
});

test("L9: the report's band never cuts a word at its hyphen", async ({ page, api }) => {
  await toReport(page, api);
  const cut = await card(page, "Boat shed helper, Imaginary Harbour Ltd")
    .locator(".report-band")
    .evaluate((band) => {
      const words: string[] = [];
      const walker = document.createTreeWalker(band, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const match of node.textContent!.matchAll(/\S+-\S+/g)) {
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          if (range.getClientRects().length > 1) words.push(match[0]);
        }
      }
      return words;
    });
  expect(cut).toEqual([]);
});
