import type { Locator, Page } from "@playwright/test";
import { PAUSED_MESSAGE, PAUSED_STATUS } from "../lib/ai/enabled";
import { notReadMessage, partProgress, UNCITED_HOW, uncitedIntro } from "../lib/cv/partMessages";
import { splitIntoParts } from "../lib/cv/parts";
import { CV_TICK, LINK_PRIVACY } from "../lib/privacy/messages";
import { UNCITED_SHORT } from "../lib/shell/launchWording";
import { AD, adAnswer, CV, cvAnswer, emptyReading, LONG_AD, LONG_CV, longAdAnswer, partAnswer, sentLines } from "./material";
import { adBox, cvBox, openFullReport, pasteAndReadAd, pasteAndSendCv, readAd, seeFull, sendCv, tick } from "./steps";
import { expect, goodLayout, scan, snap, storageNames, test } from "./support";

// AU-4: the six flows of the whole page, with every AI answer faked.

test("1: the page loads: the four steps are named, the CV box and the ad box are there", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Career Co-pilot" })).toBeVisible();
  await expect(page.getByText("Add your CV, confirm your profile, paste a job ad, and see where you stand.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your CV" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The job ad" })).toBeVisible();
  // Steps two and four (confirm, report) are drawn only after a reading.
  await expect(page.getByRole("heading", { name: "Confirm your profile" })).toHaveCount(0);
  await expect(sendCv(page)).toBeDisabled();
  await expect(readAd(page)).toBeDisabled();
  await snap(page, info, "01-start");
  await scan(page, info, "01-start");
});

test("2: paste a CV, see what will be sent, read it, confirm: named skills ticked, skills from the wording not", async ({ page, context, api }, info) => {
  api.answer("/api/cv", () => cvAnswer());
  await page.goto("/");
  await cvBox(page).fill(CV);
  await expect(page.getByText(/What will be sent \(5 lines, \d+ characters\)/)).toBeVisible();
  await expect(page.locator("pre").first()).toContainText("2: Email: [email removed]");
  await snap(page, info, "02-cv-preview");
  await scan(page, info, "02-cv-preview");

  await tick(page).check();
  await sendCv(page).click();
  await expect(page.getByText(/2 skills found\. Confirm them below\./)).toBeVisible();
  expect(api.of("/api/cv").map((c) => c.body)).toEqual([{ lines: sentLines(CV) }]);

  await expect(page.getByRole("heading", { name: "Skills found in your CV" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "From your wording, keep only if true" })).toBeVisible();
  const sql = page.getByRole("checkbox", { name: /SQL \(CV line 4/ });
  const wound = page.getByRole("checkbox", { name: /Wound care \(CV line 5/ });
  await expect(sql).toBeChecked();
  await expect(wound).not.toBeChecked();
  await snap(page, info, "03-confirm");
  await scan(page, info, "03-confirm");

  await wound.check();
  await expect(wound).toBeChecked();
  await sql.uncheck();
  await expect(sql).not.toBeChecked();
  await sql.check();
  await snap(page, info, "04-ticked");
  await scan(page, info, "04-ticked");
  console.log(`storage | ${info.project.name} | after flow 2 | ${JSON.stringify(await storageNames(page, context))}`);
});

test("2b: the preview of what will be sent, which scrolls on a phone, can be reached with Tab", async ({ page }) => {
  await page.goto("/");
  await cvBox(page).fill(LONG_CV);
  // This chromium focuses a scrolling box by itself; other browsers do not, so the box must say it can be focused.
  await expect(page.locator("pre").first()).toHaveAttribute("tabindex", "0");
  await tabTo(page, page.locator("pre").first(), 20);
});

test("3a: a long CV is read in parts: progress, then done", async ({ page, api }, info) => {
  expect(splitIntoParts(sentLines(LONG_CV))).toHaveLength(3);
  api.answer("/api/cv", (call) => partAnswer(call));
  await page.clock.install();
  await page.goto("/");
  await pasteAndSendCv(page, LONG_CV);
  await expect(page.getByText(partProgress(2, 3))).toBeVisible();
  await snap(page, info, "05-long-progress");
  await scan(page, info, "05-long-progress");
  await page.clock.fastForward(25_000);
  await expect(page.getByText(partProgress(3, 3))).toBeVisible();
  await page.clock.fastForward(25_000);
  await expect(page.getByText(/3 skills found\. Confirm them below\./)).toBeVisible();
  expect(api.of("/api/cv").map((c) => c.body.firstLine)).toEqual([undefined, 2, 3]);
  await snap(page, info, "06-long-done");
  await scan(page, info, "06-long-done");
});

test("3b: part 2 fails: the lines not read are named, the list line that gave nothing too, and nothing is tried again", async ({ page, api, guard }, info) => {
  guard.expectStatus(502);
  api.answer("/api/cv", (_, n) => (n === 1 ? emptyReading : { status: 502, json: { error: "Invented service error." } }));
  await page.clock.install();
  await page.goto("/");
  await pasteAndSendCv(page, LONG_CV);
  await expect(page.getByText(partProgress(2, 3))).toBeVisible();
  await page.clock.fastForward(25_000);
  await expect(page.getByText("Invented service error.")).toBeVisible();
  await expect(page.getByText(notReadMessage(2, 3, 2, 3))).toBeVisible();
  await expect(page.getByText(uncitedIntro([1]))).toBeVisible();
  await expect(page.getByText(UNCITED_SHORT)).toBeVisible(); // CR-31: the full advice is under Details
  await expect(page.getByText(UNCITED_HOW)).toBeHidden();
  await page.clock.fastForward(120_000);
  expect(api.of("/api/cv")).toHaveLength(2);
  await snap(page, info, "07-long-failed");
  await scan(page, info, "07-long-failed");
});

test("3c: removing the tick during a long read stops it before the next part", async ({ page, api }) => {
  api.answer("/api/cv", (call) => partAnswer(call));
  await page.clock.install();
  await page.goto("/");
  await pasteAndSendCv(page, LONG_CV);
  await expect(page.getByText(partProgress(2, 3))).toBeVisible();
  await tick(page).uncheck();
  await page.clock.fastForward(25_000);
  await expect(page.getByText(notReadMessage(2, 3, 2, 3))).toBeVisible();
  await page.clock.fastForward(120_000);
  expect(api.of("/api/cv")).toHaveLength(1);
});

test("3d: leaving the first screen during a long read stops it before the next part", async ({ page, api }) => {
  api.answer("/api/cv", (call) => partAnswer(call));
  await page.clock.install();
  await page.goto("/");
  await pasteAndSendCv(page, LONG_CV);
  await expect(page.getByText(partProgress(2, 3))).toBeVisible();
  await page.locator("footer").getByRole("link", { name: LINK_PRIVACY }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await page.clock.fastForward(25_000);
  await page.clock.fastForward(120_000);
  await page.goBack();
  await expect(page.getByText(notReadMessage(2, 3, 2, 3))).toBeVisible();
  expect(api.of("/api/cv")).toHaveLength(1);
});

test("4: paste an ad: the requirements and the report", async ({ page, context, api }, info) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page);
  await openFullReport(page); // CR-31: the short report comes first
  await expect(page.getByRole("heading", { name: "Boat shed helper, Imaginary Harbour Ltd" })).toBeVisible();
  await expect(page.getByText(/^Fit: /)).toHaveCount(2); // the short report and the full one
  await expect(page.getByRole("heading", { name: "Must-haves" })).toBeVisible();
  await expect(page.locator(".report li", { hasText: "You write SQL queries." }).first()).toContainText("Met");
  await expect(page.locator(".report li", { hasText: "You can care for wounds." }).first()).toContainText("Could not judge");
  expect(api.of("/api/read").map((c) => c.body)).toEqual([{ text: AD }]);
  expect(api.of("/api/check")).toHaveLength(0); // the check runs only on its own click
  await snap(page, info, "08-ad-report");
  await scan(page, info, "08-ad-report");
  console.log(`storage | ${info.project.name} | after flow 4 | ${JSON.stringify(await storageNames(page, context))}`);
});

test("4b: very long names wrap: nothing runs off the screen, in the report, the saved ad and the roadmap", async ({ page, api }) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => longAdAnswer());
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await pasteAndReadAd(page, LONG_AD);
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  await goodLayout(page, "long short report");
  await openFullReport(page);
  await goodLayout(page, "long report");
  await page.getByRole("button", { name: "Save this ad" }).click();
  await expect(page.getByRole("button", { name: "Open" })).toBeVisible();
  await page.getByText("The checked reading as JSON").press("Enter"); // opened with the keyboard: no wait for the screen to settle
  await goodLayout(page, "long saved ad");
});

test("5: the AI is switched off: the friendly message, for the CV and for the ad", async ({ page, api, guard }, info) => {
  guard.expectStatus(PAUSED_STATUS, 2);
  const paused = { status: PAUSED_STATUS, json: { error: PAUSED_MESSAGE } };
  api.answer("/api/cv", () => paused);
  api.answer("/api/read", () => paused);
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(PAUSED_MESSAGE)).toHaveCount(1);
  await pasteAndReadAd(page);
  await expect(page.getByText(PAUSED_MESSAGE)).toHaveCount(2);
  await snap(page, info, "09-ai-off");
  await scan(page, info, "09-ai-off");
});

// Presses Tab until the element has the focus.
async function tabTo(page: Page, target: Locator, limit = 120) {
  for (let i = 0; i < limit; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`not reached with Tab: ${target}`);
}

// Marks every button that can be pressed now, tabs through the page and returns the names of those never focused.
async function neverReached(page: Page): Promise<{ marked: number; missing: string[] }> {
  const marked = await page.evaluate(() => {
    const all = [...document.querySelectorAll<HTMLElement>("button, input[type=file]")].filter(
      (el) => !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0,
    );
    all.forEach((el, i) => el.setAttribute("data-tab", String(i)));
    (document.activeElement as HTMLElement | null)?.blur();
    return all.map((el) => el.textContent?.trim() || el.id);
  });
  const seen = new Set<string>();
  for (let i = 0; i < 250 && seen.size < marked.length; i++) {
    await page.keyboard.press("Tab");
    const at = await page.evaluate(() => document.activeElement?.getAttribute("data-tab") ?? null);
    if (at !== null) seen.add(at);
  }
  return { marked: marked.length, missing: marked.filter((_, i) => !seen.has(String(i))) };
}

// Tabs once round the whole page. For everything that takes the focus: is there a ring at least 2px wide (the file chooser shows it on its label),
// and does the focus go down the page in the order of the document?
async function walkFocus(page: Page) {
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0);
  });
  const without = new Set<string>();
  let steps = 0;
  let backwards = 0;
  for (let i = 0; i < 200; i++) {
    await page.keyboard.press("Tab");
    const at = await page.evaluate(() => {
      const el = document.activeElement as (HTMLElement & { __seen?: boolean }) | null;
      if (!el || el === document.body) return null;
      const w = window as Window & { __last?: Element };
      const again = el.__seen === true && w.__last !== el; // a date field keeps the focus for several presses
      const back = w.__last !== undefined && w.__last !== el && Boolean(w.__last.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
      el.__seen = true;
      w.__last = el;
      const shown = el.id === "cv-file" ? (el.nextElementSibling as HTMLElement) : el;
      const s = getComputedStyle(shown);
      const ring = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2;
      return { again, back, ring, name: `${el.tagName} ${(el as HTMLInputElement).type ?? ""} ${el.id || el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.textContent?.trim().slice(0, 30)}`, positive: el.tabIndex > 0 };
    });
    if (!at) continue;
    if (at.again) break; // round once
    steps++;
    if (at.back) backwards++;
    if (!at.ring) without.add(at.name);
    expect(at.positive, `a hand-set tab order on ${at.name}`).toBe(false);
  }
  return { steps, backwards, without: [...without] };
}

test("7: reduced motion is respected, and no change of colour takes longer than 150 ms", async ({ page }) => {
  await page.goto("/");
  const motion = () =>
    page.evaluate(() => {
      const all = [...document.querySelectorAll("body *")].map((el) => getComputedStyle(el));
      const seconds = (v: string) => Math.max(0, ...v.split(",").map((x) => parseFloat(x) * (x.trim().endsWith("ms") ? 0.001 : 1)));
      return {
        longest: Math.max(0, ...all.map((s) => seconds(s.transitionDuration))),
        animated: all.filter((s) => s.animationName !== "none").length,
      };
    });
  const usual = await motion();
  expect(usual.longest).toBeLessThanOrEqual(0.15);
  expect(usual.animated).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await motion()).toEqual({ longest: 0, animated: 0 });
});

test("6: the keyboard alone: through the main flow, and every button can be reached", async ({ page, api }, info) => {
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await expect(cvBox(page)).toBeVisible();
  await tabTo(page, cvBox(page));
  await page.keyboard.type(CV);
  await tabTo(page, page.getByRole("checkbox", { name: CV_TICK }));
  await page.keyboard.press("Space");
  await tabTo(page, sendCv(page));
  await page.keyboard.press("Enter");
  await expect(page.getByText(/2 skills found/)).toBeVisible();
  await tabTo(page, adBox(page));
  await page.keyboard.type(AD);
  await tabTo(page, readAd(page));
  await page.keyboard.press("Enter");
  await expect(page.getByText(/^Fit: /)).toBeVisible();
  await tabTo(page, seeFull(page)); // CR-31
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Must-haves" })).toBeVisible();
  const reach = await neverReached(page);
  console.log(`keyboard | ${info.project.name} | buttons and file chooser: ${reach.marked}, never reached: ${reach.missing.length}`);
  expect(reach.marked).toBeGreaterThanOrEqual(6);
  expect(reach.missing).toEqual([]);
  await snap(page, info, "10-keyboard");
  await scan(page, info, "10-keyboard");
  const walk = await walkFocus(page);
  console.log(`focus | ${info.project.name} | stops ${walk.steps} | backwards ${walk.backwards} | without a ring ${walk.without.length} ${walk.without.join("; ")}`);
  expect(walk.steps).toBeGreaterThanOrEqual(20);
  expect(walk.without).toEqual([]);
  expect(walk.backwards).toBeLessThanOrEqual(1); // at most the one step from the end of the page back to its start
});
