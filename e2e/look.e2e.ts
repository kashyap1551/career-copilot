import type { Locator, Page } from "@playwright/test";
import { adAnswer, cvAnswer } from "./material";
import { pasteAndReadAd, pasteAndSendCv, sendCv, cvBox } from "./steps";
import { expect, test } from "./support";

// ST-6b: the look the owner asked for in the second round, measured. Sizes and places only; the words are guarded by e2e/text-baseline.json.

const style = (l: Locator, ...names: string[]) => l.evaluate((el, n) => n.map((x) => getComputedStyle(el).getPropertyValue(x)), names);
const phone = (page: Page) => page.viewportSize()!.width < 500;
const card = (page: Page, heading: string) => page.locator("section", { has: page.getByRole("heading", { name: heading, exact: true }) }).last();
const MUTED = "rgb(85, 82, 76)";

async function toReport(page: Page, api: { answer: (p: string, f: () => ReturnType<typeof cvAnswer>) => void }) {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page);
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
}

test("L1: a header band across the screen with a drawn mark, a big title and a lede", async ({ page }) => {
  await page.goto("/");
  const header = page.locator("main > header");
  const box = (await header.boundingBox())!;
  expect([box.x, box.width]).toEqual([0, page.viewportSize()!.width]);
  expect(await style(header, "background-color", "border-bottom-width")).toEqual(["rgb(255, 255, 255)", "1px"]);
  const title = page.getByRole("heading", { level: 1, name: "Career Co-pilot" });
  expect(await style(title, "font-size", "font-weight")).toEqual([phone(page) ? "26px" : "32px", "700"]);
  await expect(title.locator("svg[aria-hidden]")).toHaveCount(1);
  expect(await style(header.getByText("Add your CV, confirm your profile, paste a job ad, and see where you stand."), "font-size", "color")).toEqual(["18px", MUTED]);
});

test("L2: the type scale: card titles 20px, group titles and labels 16px, fine print 14px", async ({ page, api }) => {
  await toReport(page, api);
  for (const name of ["Your CV", "The job ad", "Confirm your profile"]) expect(await style(page.getByRole("heading", { name, exact: true }), "font-size", "font-weight"), name).toEqual(["20px", "600"]);
  expect(await style(page.getByRole("heading", { name: "Skills found in your CV" }), "font-size", "font-weight")).toEqual(["16px", "600"]);
  expect(await style(page.locator('label[for="cv-text"]'), "font-size")).toEqual(["16px"]);
  expect(await style(page.locator("label", { hasText: "I have read this" }), "font-size")).toEqual(["16px"]);
  expect(await style(page.getByText("Testing only: use a made-up CV for now, not a real one."), "font-size")).toEqual(["14px"]);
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
    const note = (await h.locator("xpath=following-sibling::p[1]").boundingBox())!;
    const space = note.y - (title.y + title.height);
    expect(space, `${name}: space under the title`).toBeGreaterThanOrEqual(4);
    expect(space, `${name}: space under the title`).toBeLessThanOrEqual(12);
  }
});

test("L4: the report: a band, rows under hairlines with the chip on the left (stacked on the phone), wider on a desktop", async ({ page, api }) => {
  await toReport(page, api);
  const report = card(page, "Boat shed helper, Imaginary Harbour Ltd");
  const width = (await report.boundingBox())!.width;
  if (phone(page)) expect(width).toBeLessThanOrEqual(390 - 32);
  else expect(Math.round(width)).toBe(896);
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
  expect(await style(del, "border-top-width", "background-color", "color", "text-decoration-line")).toEqual(["0px", "rgba(0, 0, 0, 0)", "rgb(146, 43, 32)", "none"]);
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
