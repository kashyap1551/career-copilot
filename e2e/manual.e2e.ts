import type { Page } from "@playwright/test";
import { DELETE_ALL_DONE } from "../app/deleteAll";
import { CODE_KEPT_MESSAGE, ACCESS_LABEL, FORGET_CODE_LABEL, NEED_CODE_MESSAGE, USE_CODE_LABEL } from "../lib/ai/accessMessages";
import { DEMO_ENTRY } from "../lib/demo/messages";
import { FACTS } from "../lib/privacy/facts";
import {
  AD_INFO_LINE, CV_INFO_LINE, CV_TICK_NEEDED, HEADING_CONTROLS, HEADING_COOKIES, HEADING_DEMO, HEADING_LEAVES, HEADING_LOGGED, HEADING_NOT_CONFIRMED,
  HEADING_PROCESSORS, HEADING_STORED, LABEL_BACK_TO_APP, LABEL_TO_DEMO, LINK_PRIVACY, LINK_PRIVACY_NOTICE, NOT_CONFIRMED_POINTER,
} from "../lib/privacy/messages";
import { SAVE_NOTICE, SAVED_OK } from "../lib/saved/messages";
import { AD_SHORT, CV_SHORT, SAVE_SHORT } from "../lib/shell/launchWording";
import { AD, adAnswer, CV, cvAnswer, noCode, sentLines } from "./material";
import { cvBox, pasteAndReadAd, pasteAndSendCv, readAd, sendCv, tick } from "./steps";
import { expect, scan, snap, test } from "./support";

// AU-4: the owner's manual check of step 9.3 (docs/MANUAL-CHECK-9.3.md), as far as a script can. The letters and numbers are the steps of that file;
// docs/E2E.md says which are covered. The access code is the fake "test-only-code", the AI answers are faked, and the invented CV is e2e/material.ts.

const FAKE_CODE = "test-only-code";
const deleteAll = (page: Page) => page.getByRole("button", { name: "Delete everything saved on this device" });
const yesDelete = (page: Page) => page.getByRole("button", { name: "Yes, delete everything" });
const forgetCode = (page: Page) => page.getByRole("button", { name: FORGET_CODE_LABEL }).first();

// The records of one store of the saved-data database. (The tab's session storage is never opened.)
const records = (page: Page, store: "profile" | "jobs") =>
  page.evaluate(
    (name) =>
      new Promise<unknown[]>((resolve, reject) => {
        const open = indexedDB.open("career-copilot");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const done = (v: unknown[]) => {
            db.close();
            resolve(v);
          };
          if (!db.objectStoreNames.contains(name)) return done([]);
          const all = db.transaction(name).objectStore(name).getAll();
          all.onsuccess = () => done(all.result as unknown[]);
          all.onerror = () => reject(all.error);
        };
      }),
    store,
  );

test("A1 to A4: the privacy page", async ({ page, context, api }, info) => {
  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: LINK_PRIVACY }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    HEADING_LEAVES, HEADING_STORED, HEADING_LOGGED, HEADING_PROCESSORS, HEADING_COOKIES, HEADING_CONTROLS, HEADING_DEMO,
  ]); // CR-16: no fact is open, so there is no "Not confirmed yet" section
  // ST-4: a readable article, about 42rem wide; a quotation stands as a block of its own and keeps its quotation marks (the q element).
  expect((await page.locator("main:visible").boundingBox())!.width).toBeLessThanOrEqual(672);
  const quotes = page.locator("main:visible q");
  await expect(quotes).toHaveCount(3); // CR-14: U1, U2a and U3 are quotations
  for (const quote of await quotes.all()) await expect(quote).toHaveCSS("display", "block");
  const open = FACTS.filter((f) => f.status === "not-confirmed");
  expect(open).toHaveLength(0); // CR-16: U3b and U4c are confirmed
  await expect(page.getByText(HEADING_NOT_CONFIRMED)).toHaveCount(0);
  await expect(page.getByText(NOT_CONFIRMED_POINTER)).toHaveCount(0);
  const text = await page.locator("main:visible").innerText(); // Next keeps the first screen in the page, hidden
  expect(text).not.toMatch(/Impressum|[\w.+-]+@[\w-]+\.\w+|\+\d{2}[ \d]{6,}/);
  await expect(page.getByRole("link", { name: LABEL_TO_DEMO })).toBeVisible();
  await snap(page, info, "11-privacy");
  await scan(page, info, "11-privacy");
  expect(api.calls).toEqual([]);

  await page.getByRole("link", { name: LABEL_BACK_TO_APP }).click();
  await cvBox(page).fill(CV);
  const [other] = await Promise.all([context.waitForEvent("page"), page.getByRole("link", { name: LINK_PRIVACY_NOTICE }).first().click()]);
  await expect(other).toHaveURL(/\/privacy$/);
  await expect(cvBox(page)).toHaveValue(CV);
});

test("B1 to B8 and C1: the tick in the CV box, and what leaves the browser", async ({ page, context, api, guard }) => {
  guard.expectStatus(401, 2);
  api.answer("/api/cv", () => noCode);
  await page.goto("/");
  await cvBox(page).fill(CV);
  await expect(page.getByText(CV_SHORT)).toBeVisible(); // B1 (CR-31: the full notice is under Details)
  await expect(page.getByText(CV_INFO_LINE)).toBeHidden();
  await expect(tick(page)).not.toBeChecked();
  await expect(page.locator("pre").first()).toContainText("2: Email: [email removed]"); // B2
  await expect(page.locator("pre").first()).toContainText("3: Phone: [phone removed]");

  await sendCv(page).click(); // B3
  await expect(page.getByText(CV_TICK_NEEDED)).toBeVisible();
  expect(api.calls).toHaveLength(0);

  await tick(page).check(); // B4, C1
  await expect(page.getByText(CV_TICK_NEEDED)).toHaveCount(0);
  await sendCv(page).click();
  await expect(page.getByText(NEED_CODE_MESSAGE)).toBeVisible();
  expect(api.of("/api/cv")).toHaveLength(1);
  const sent = JSON.stringify(api.of("/api/cv")[0].body);
  expect(api.of("/api/cv")[0].body).toEqual({ lines: sentLines(CV) });
  expect(sent).not.toContain("jane.sample@example.com");
  expect(sent).not.toContain("+49 30 0000000");
  expect(sent).toContain("Alex Example"); // the name is not removed, as the notice says

  await page.reload(); // B5
  await expect(cvBox(page)).toHaveValue("");
  await expect(tick(page)).toBeChecked();
  await cvBox(page).fill(CV); // B6
  await sendCv(page).click();
  await expect(page.getByText(NEED_CODE_MESSAGE)).toBeVisible();
  expect(api.of("/api/cv")).toHaveLength(2);

  const second = await context.newPage(); // B7
  await second.goto("/");
  await expect(tick(second)).not.toBeChecked();
  await page.close(); // B8
  const third = await context.newPage();
  await third.goto("/");
  await expect(tick(third)).not.toBeChecked();
});

test("C2 to C4: the ad goes as it is and needs no tick; a chosen file stays on the device", async ({ page, api, guard }) => {
  guard.expectStatus(401);
  api.answer("/api/read", () => noCode);
  await page.goto("/");
  await expect(page.getByText(AD_SHORT)).toBeVisible(); // CR-31: the full notice is under Details
  await expect(page.getByText(AD_INFO_LINE)).toBeHidden();
  await expect(page.getByRole("checkbox")).toHaveCount(1); // C3: only the CV box's tick
  await pasteAndReadAd(page); // C2
  await expect(page.getByText(NEED_CODE_MESSAGE)).toBeVisible();
  expect(api.of("/api/read").map((c) => c.body)).toEqual([{ text: AD }]);
  expect(AD).toContain("recruiter@example.org");

  await page.locator("#cv-file").setInputFiles({ name: "invented.txt", mimeType: "text/plain", buffer: Buffer.from(CV) }); // C4
  await expect(cvBox(page)).toHaveValue(CV);
  expect(api.calls).toHaveLength(1);
});

test("D1 to D6: the access code and delete everything", async ({ page, api, guard }) => {
  guard.expectStatus(401, 2);
  api.answer("/api/cv", () => noCode);
  await page.goto("/");
  await pasteAndSendCv(page); // D1
  await expect(page.getByText(NEED_CODE_MESSAGE)).toBeVisible();
  await page.getByLabel(ACCESS_LABEL, { exact: true }).first().fill(FAKE_CODE); // D2
  await page.getByRole("button", { name: USE_CODE_LABEL }).first().click();
  await expect(page.getByText(CODE_KEPT_MESSAGE)).toBeVisible();
  await expect(forgetCode(page)).toBeVisible();
  expect(api.calls).toHaveLength(1);

  await deleteAll(page).click(); // D3
  await expect(page.getByText("Delete the saved profile, the saved ads, the applications board and everything else saved on this device?")).toBeVisible();
  await yesDelete(page).click();
  await expect(page.getByText(DELETE_ALL_DONE)).toBeVisible();
  await expect(tick(page)).not.toBeChecked();
  await expect(page.getByText(CODE_KEPT_MESSAGE)).toHaveCount(0); // D4
  await expect(page.getByLabel(ACCESS_LABEL, { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: FORGET_CODE_LABEL })).toHaveCount(0); // D5

  await sendCv(page).click(); // D6
  await expect(page.getByText(CV_TICK_NEEDED)).toBeVisible();
  expect(api.calls).toHaveLength(1);
  await tick(page).check();
  await sendCv(page).click();
  await expect(page.getByText(NEED_CODE_MESSAGE)).toBeVisible();
  expect(api.calls).toHaveLength(2);
  expect(api.calls[1].headers["x-access-code"]).toBeUndefined();
});

test("E1 to E7 (with faked AI answers): save, cancel, delete", async ({ page, api, guard }) => {
  guard.expectStatus(401);
  api.answer("/api/cv", (_, n) => (n === 1 ? noCode : cvAnswer()));
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await pasteAndSendCv(page); // E1: a 401 brings the code box
  await page.getByLabel(ACCESS_LABEL, { exact: true }).first().fill(FAKE_CODE);
  await page.getByRole("button", { name: USE_CODE_LABEL }).first().click();
  await sendCv(page).click();
  await expect(page.getByText(/2 skills found\. Confirm them below\./)).toBeVisible();
  expect(api.calls[1].headers["x-access-code"]).toBe(FAKE_CODE);
  await expect(page.getByText(SAVE_SHORT).first()).toBeVisible(); // CR-31
  await expect(page.getByText(SAVE_NOTICE).first()).toBeHidden();

  await page.getByRole("button", { name: "Save on this device" }).click(); // E2
  await expect(page.getByText(SAVED_OK).first()).toBeVisible();
  const profile = await records(page, "profile");
  expect(profile).toHaveLength(1);
  const kept = JSON.stringify(profile[0]);
  expect(kept).toContain("Wrote SQL queries for the weekly report");
  for (const not of ["Email:", "Phone:", "Alex Example", "Dressed wounds"]) expect(kept).not.toContain(not);
  expect(kept).toContain("savedAt");

  await pasteAndReadAd(page); // E3
  await page.getByRole("button", { name: "Save this ad" }).click();
  await expect.poll(async () => (await records(page, "jobs")).length).toBe(1);
  expect(JSON.stringify((await records(page, "jobs"))[0])).toContain("recruiter@example.org");

  await deleteAll(page).click(); // E4
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(tick(page)).toBeChecked();
  await expect(forgetCode(page)).toBeVisible();
  expect([(await records(page, "profile")).length, (await records(page, "jobs")).length]).toEqual([1, 1]);

  await deleteAll(page).click(); // E5
  await yesDelete(page).click();
  await expect(page.getByText(DELETE_ALL_DONE)).toBeVisible();
  await expect(page.getByText("Saved ads", { exact: true })).toHaveCount(0);
  await expect(tick(page)).not.toBeChecked();
  await expect(page.getByRole("button", { name: FORGET_CODE_LABEL })).toHaveCount(0);

  await page.reload(); // E6
  await expect(tick(page)).not.toBeChecked();
  expect([(await records(page, "profile")).length, (await records(page, "jobs")).length]).toEqual([0, 0]);

  await deleteAll(page).click(); // E7
  await yesDelete(page).click();
  await expect(page.getByText(DELETE_ALL_DONE)).toBeVisible();
});

test("F1 to F3: no cookie, and nothing is loaded from another host", async ({ page, context, baseURL }) => {
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await context.cookies()).toEqual([]);
  const here = new URL(baseURL!).origin;
  expect(asked.length).toBeGreaterThan(0);
  expect(asked.filter((u) => !u.startsWith("data:") && new URL(u).origin !== here)).toEqual([]);
  expect(asked.filter((u) => /insights|analytics|gtag/i.test(u))).toEqual([]);
  await expect(readAd(page)).toBeDisabled();
});

test("G1 to G3: the demo needs no server answer and offers no saving", async ({ page, api }, info) => {
  await page.goto("/");
  await page.getByRole("link", { name: DEMO_ENTRY }).click(); // G1
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByRole("button", { name: "Open" }).first()).toBeVisible();
  await expect(page.locator("textarea:visible")).toHaveCount(0); // G2 (the first screen stays in the page, hidden)
  for (const name of ["Save on this device", "Save this ad", "Delete everything saved on this device"]) await expect(page.getByRole("button", { name })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Delete/ })).toHaveCount(0);
  await snap(page, info, "12-demo");
  await scan(page, info, "12-demo");

  const first = page.getByRole("checkbox").first(); // G3
  await first.uncheck();
  await page.getByRole("button", { name: "Open" }).first().click();
  await expect(page.getByText(/^Fit: /).first()).toBeVisible();
  await first.check();
  expect(api.calls).toEqual([]);
});
