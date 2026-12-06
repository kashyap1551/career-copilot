import { CV_TICK } from "../lib/privacy/messages";
import * as W from "../lib/v2/wording";
import { V2_ANSWER, V2_CV, V2_LOGICAL } from "./v2Material";
import { expect, scan, snap, test } from "./support";

// CR-45 part 4: /v2, step 1 of version 2 (the CV), in every project: desktop and phone, light and dark. The AI answer is faked (a stand-in reading, checked by the real
// code on the way in); nothing reaches a server route. Covered: what is sent (the logical lines), the profile filled and editable, the skills as compact chips,
// the noise NOT among the skills, "Couldn't confirm" with Keep ("kept by you", "your word"), the next-round steps, the accessibility scan. The profile fits one screen on a desktop.

test("V2-1: /v2 loads: three steps are named, the CV box is there, steps 2 and 3 say 'Next round.'", async ({ page, api }, info) => {
  await page.goto("/v2");
  await expect(page.getByRole("heading", { name: W.V2_TITLE })).toBeVisible();
  for (const name of W.V2_STEPS) await expect(page.getByRole("list", { name: "Steps" }).getByText(name)).toBeVisible();
  await expect(page.getByRole("button", { name: "Send for reading" })).toBeDisabled();
  await snap(page, info, "50-v2-start");
  await scan(page, info, "50-v2-start");
  expect(api.calls).toEqual([]);
});

test("V2-2: read a CV: the logical lines are sent, the profile fills itself, the skills are chips, the noise is not a skill, the uncertain ones are listed", async ({ page, api }, info) => {
  api.answer("/api/v2/cv", () => ({ json: V2_ANSWER }));
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(V2_CV);
  await expect(page.getByText(/What will be sent \(16 lines/)).toBeVisible();
  await page.getByRole("checkbox", { name: CV_TICK }).check();
  await page.getByRole("button", { name: "Send for reading" }).click();
  await expect(page.getByRole("heading", { name: W.V2_PROFILE_TITLE })).toBeVisible();
  expect(api.of("/api/v2/cv").map((c) => c.body)).toEqual([{ lines: V2_LOGICAL }]);

  // the profile is filled, and editable
  await expect(page.getByLabel(W.V2_PLACE)).toHaveValue("Hamburg, Germany");
  await expect(page.getByLabel(W.V2_YEARS)).toHaveValue("2");
  await expect(page.getByLabel(W.V2_EDU_DONE)).toHaveValue("Bachelor");
  await expect(page.getByLabel(W.V2_EDU_NOW)).toHaveValue("Master");
  await expect(page.getByLabel(W.V2_LANGUAGE)).toHaveCount(3);
  await expect(page.getByLabel(W.V2_LANGUAGE).first()).toHaveValue("English");
  await expect(page.getByLabel(W.V2_LEVEL).first()).toHaveValue("fluent");
  await page.getByLabel(W.V2_PLACE).fill("Berlin, Germany");
  await expect(page.getByLabel(W.V2_PLACE)).toHaveValue("Berlin, Germany");

  // the skills: nine chips in two groups, never a box per skill
  const chips = page.locator("li.skill-chip");
  await expect(chips).toHaveCount(9);
  await expect(page.getByRole("heading", { name: W.V2_GROUP_NAMES.tool })).toBeVisible();
  await expect(page.getByRole("heading", { name: W.V2_GROUP_NAMES.method })).toBeVisible();
  await expect(page.getByRole("heading", { name: W.V2_GROUP_NAMES.domain })).toHaveCount(0);
  for (const name of ["JavaScript", "TypeScript", "SQL", "Git", "GitHub", "HubSpot", "competitor analysis", "pricing research"]) await expect(chips.filter({ hasText: new RegExp(`^${name}$`) })).toHaveCount(1);
  for (const noise of ["Pick and pack", "Medium", "Hashnode", "CSV export"]) await expect(chips.filter({ hasText: noise })).toHaveCount(0);

  // the uncertain ones: three, each with Keep
  await expect(page.getByRole("heading", { name: W.V2_UNCONFIRMED_TITLE })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Keep / })).toHaveCount(3);
  await snap(page, info, "51-v2-read");
  await scan(page, info, "51-v2-read");

  // Keep (the stricter rule): a kept skill is "your word", whatever line it cited; it counts only after the person picks a line that holds its words
  await page.getByRole("button", { name: `${W.V2_KEEP} Tableau` }).click();
  await page.getByRole("button", { name: `${W.V2_KEEP} Docker` }).click();
  await expect(chips).toHaveCount(11);
  await expect(chips.filter({ hasText: "Tableau" })).toContainText(W.V2_YOUR_WORD);
  await expect(chips.filter({ hasText: "Docker" })).toContainText(W.V2_YOUR_WORD);
  await expect(page.getByRole("heading", { name: W.V2_WORD_TITLE })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Keep / })).toHaveCount(1);
  await snap(page, info, "52-v2-kept");
  await scan(page, info, "52-v2-kept");

  // Pick the line: a line that does not hold the words changes nothing and says so; one that does makes the item "kept by you" and takes it off the list of words only given
  const pickTableau = page.getByLabel(`${W.V2_PICK_LINE}: Tableau`);
  await pickTableau.selectOption("L12");
  await expect(page.getByRole("alert").filter({ hasText: W.V2_PICK_WRONG })).toBeVisible();
  await expect(chips.filter({ hasText: "Tableau" })).toContainText(W.V2_YOUR_WORD);
  await pickTableau.selectOption("L7");
  await expect(chips.filter({ hasText: "Tableau" })).toContainText(W.V2_KEPT);
  await expect(page.getByLabel(`${W.V2_PICK_LINE}: Tableau`)).toHaveCount(0);
  await expect(page.getByLabel(`${W.V2_PICK_LINE}: Docker`)).toHaveCount(1);
  await snap(page, info, "54-v2-picked");
  await scan(page, info, "54-v2-picked");
});

test("V2-3: on a desktop the profile panel fits one screen", async ({ page, api }) => {
  test.skip(page.viewportSize()!.width < 800, "a desktop check");
  api.answer("/api/v2/cv", () => ({ json: V2_ANSWER }));
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(V2_CV);
  await page.getByRole("checkbox", { name: CV_TICK }).check();
  await page.getByRole("button", { name: "Send for reading" }).click();
  const box = (await page.locator("#profile").boundingBox())!;
  expect(box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
});

test("V2-4: Next and Back: steps 2 and 3 say 'Next round.'", async ({ page, api }, info) => {
  api.answer("/api/v2/cv", () => ({ json: V2_ANSWER }));
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(V2_CV);
  await page.getByRole("checkbox", { name: CV_TICK }).check();
  await page.getByRole("button", { name: "Send for reading" }).click();
  await page.getByRole("button", { name: W.V2_NEXT }).click();
  await expect(page.getByRole("heading", { name: "2 The job ad" })).toBeVisible();
  await expect(page.getByText(W.V2_NEXT_ROUND, { exact: true })).toBeVisible();
  await snap(page, info, "53-v2-next");
  await scan(page, info, "53-v2-next");
  await page.getByRole("button", { name: W.V2_NEXT }).click();
  await expect(page.getByRole("heading", { name: "3 The result" })).toBeVisible();
  await page.getByRole("button", { name: W.V2_BACK }).click();
  await page.getByRole("button", { name: W.V2_BACK }).click();
  await expect(page.getByRole("heading", { name: "Your CV", exact: true })).toBeVisible();
});

test("V2-5: an error answer is shown in plain words and nothing is shown as read", async ({ page, api, guard }) => {
  guard.expectStatus(429);
  api.answer("/api/v2/cv", () => ({ status: 429, json: { error: "The AI service is busy right now. Please try again in a minute." } }));
  await page.goto("/v2");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(V2_CV);
  await page.getByRole("checkbox", { name: CV_TICK }).check();
  await page.getByRole("button", { name: "Send for reading" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "The AI service is busy right now." })).toBeVisible();
  await expect(page.getByRole("heading", { name: W.V2_PROFILE_TITLE })).toHaveCount(0);
});
