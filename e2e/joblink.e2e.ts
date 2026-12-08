import { adAnswer } from "./material";
import { adBox, readAd } from "./steps";
import { LINK_READ_BUTTON, LINK_READ_PRIVACY } from "../lib/joblink/messages";
import { expect, test } from "./support";

// CR-62b B: with the switch off (this run) version 1 is what main serves, job links included: the job link reader and version 2's CV step are not there. With the switch on, the link reader is tested in
// e2e/v2live.e2e.ts. Invented address. Worked out by hand BEFORE the run:
//  - the ad box has main's placeholder (e2e/steps.ts adBox); a link alone in it shows no notice and no button, "Read this ad" is on, and pressing it sends the link as the ad's text to /api/read, as main does;
//  - the server itself (page.request is not answered by the test) says 404 to POST /api/link, POST /api/v2/cv and /v2.

const LINK = "https://careers.example.org/jobs/line-cook";

test("JL-1: with the switch off, a link in the ad box is only text: no notice, no 'Read this link', and 'Read this ad' sends it as before", async ({ page, api }) => {
  api.answer("/api/read", () => adAnswer());
  await page.goto("/");
  await adBox(page).fill(LINK);
  await expect(readAd(page)).toBeEnabled();
  await expect(page.getByText(LINK_READ_PRIVACY)).toHaveCount(0);
  await expect(page.getByRole("button", { name: LINK_READ_BUTTON, exact: true })).toHaveCount(0);
  expect(api.calls).toEqual([]);
  await readAd(page).click();
  await expect(page.getByText(/Boat shed helper/).first()).toBeVisible();
  expect(api.calls.map((c) => c.path)).toEqual(["/api/read"]);
  expect(api.calls[0].body).toEqual({ text: LINK });
});

test("JL-2: with the switch off, the server answers 404 for the link reader and for version 2's CV step", async ({ page, api }) => {
  // an address of a refused site: even a route that answered would request nothing
  expect((await page.request.post("/api/link", { data: { url: "https://www.linkedin.com/jobs/view/1" } })).status()).toBe(404);
  expect((await page.request.post("/api/v2/cv", { data: { lines: ["a made-up line"] } })).status()).toBe(404);
  expect((await page.request.get("/v2")).status()).toBe(404);
  expect(api.calls).toEqual([]);
});
