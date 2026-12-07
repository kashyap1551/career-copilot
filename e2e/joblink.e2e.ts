import { NEED_CODE_MESSAGE } from "../lib/ai/accessMessages";
import { LINK_NEEDS_READING, LINK_READ_BUTTON, LINK_READ_PRIVACY, LINK_TEXT_READ, LINK_BLOCKED } from "../lib/joblink/messages";
import { adAnswer, cvAnswer } from "./material";
import { adBox, pasteAndSendCv, readAd } from "./steps";
import { expect, scan, snap, test } from "./support";

// CR-56 B10: a job link in the ad box of version 1, with every /api call answered here (no AI, no network): paste a link, see that nothing goes to the AI, press "Read this link", see the TEXT in the same box,
// edit it, and only then press "Read this ad". Invented text. Worked out by hand BEFORE the run:
//  - a link alone in the box shows the privacy sentence and the "Read this link" button, and "Read this ad" is off; nothing is sent by looking or by typing;
//  - "Read this link" makes ONE request, to /api/link, with the link as the body; the box then holds the text the server gave and the note says nothing has gone to the AI;
//  - after an edit the note goes; "Read this ad" sends the EDITED text to /api/read (one request) and the report appears;
//  - a link that cannot be read shows the server's sentence, keeps the link in the box and sends nothing to /api/read.

const LINK = "https://careers.example.org/jobs/line-cook";
const TEXT = ["Boat shed helper at Imaginary Harbour Ltd", "You write SQL queries.", "You can care for wounds.", "Requirements: two years on a quay."].join("\n");

test("JL-1: a link in the box is read into text first; the visitor sees and edits it; only then does the AI get anything", async ({ page, api }, info) => {
  api.answer("/api/link", () => ({ json: { text: TEXT, via: "page" } }));
  api.answer("/api/cv", () => cvAnswer());
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await pasteAndSendCv(page);
  await expect(page.getByText(/2 skills found/)).toBeVisible();

  await adBox(page).fill(LINK);
  await expect(page.getByText(LINK_READ_PRIVACY)).toBeVisible();
  await expect(page.getByRole("button", { name: LINK_READ_BUTTON, exact: true })).toBeVisible();
  await expect(readAd(page)).toBeDisabled();
  expect(api.of("/api/link")).toHaveLength(0);
  expect(api.of("/api/read")).toHaveLength(0);
  await snap(page, info, "jl-1-link-pasted");
  await scan(page, info, "jl-1-link-pasted");

  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(adBox(page)).toHaveValue(TEXT);
  await expect(page.getByText(LINK_TEXT_READ)).toBeVisible();
  expect(api.of("/api/link")).toHaveLength(1);
  expect(api.of("/api/link")[0].body).toEqual({ url: LINK });
  expect(api.of("/api/read")).toHaveLength(0); // nothing has reached the AI: the visitor has not yet seen the text
  await expect(page.getByRole("button", { name: LINK_READ_BUTTON, exact: true })).toHaveCount(0);
  await snap(page, info, "jl-2-text-read");
  await scan(page, info, "jl-2-text-read");

  const edited = `${TEXT}\nStart: as soon as possible.`;
  await adBox(page).fill(edited);
  await expect(page.getByText(LINK_TEXT_READ)).toHaveCount(0);
  await expect(readAd(page)).toBeEnabled();
  await readAd(page).click();
  await expect(page.getByText(/Boat shed helper/).first()).toBeVisible();
  expect(api.of("/api/read")).toHaveLength(1);
  expect(api.of("/api/read")[0].body).toEqual({ text: edited });
});

test("JL-2: a link that cannot be read keeps the link in the box, says why in one sentence, and sends nothing to the AI", async ({ page, api, guard }) => {
  guard.expectStatus(422);
  api.answer("/api/link", () => ({ status: 422, json: { error: LINK_BLOCKED, code: "blocked-site" } }));
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await adBox(page).fill("https://www.example.org/jobs/1");
  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: LINK_BLOCKED })).toBeVisible();
  await expect(adBox(page)).toHaveValue("https://www.example.org/jobs/1");
  expect(api.of("/api/read")).toHaveLength(0);
  expect(api.of("/api/link")).toHaveLength(1);
});

test("JL-3: ordinary pasted text is not treated as a link, and a link can never be sent to the AI by a click on 'Read this ad'", async ({ page, api }) => {
  api.answer("/api/link", () => ({ json: { text: TEXT, via: "page" } }));
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await adBox(page).fill(`${TEXT}\nMore: https://careers.example.org/more`);
  await expect(page.getByRole("button", { name: LINK_READ_BUTTON, exact: true })).toHaveCount(0);
  await expect(page.getByText(LINK_READ_PRIVACY)).toHaveCount(0);
  await expect(readAd(page)).toBeEnabled();
  await adBox(page).fill(LINK);
  await expect(readAd(page)).toBeDisabled(); // and its handler refuses a link too (LINK_NEEDS_READING), so a keyboard or script cannot get round it
  expect(LINK_NEEDS_READING).toContain("Read this link");
  expect(api.calls).toEqual([]);
});

test("JL-4: with no access code the link read shows the Access code box, like the other sends", async ({ page, api, guard }) => {
  guard.expectStatus(401);
  api.answer("/api/link", () => ({ status: 401, json: { error: "x" } }));
  await page.goto("/");
  await adBox(page).fill(LINK);
  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(page.getByText(NEED_CODE_MESSAGE).first()).toBeVisible();
  expect(api.of("/api/link")).toHaveLength(1);
  await expect(adBox(page)).toHaveValue(LINK);
});
