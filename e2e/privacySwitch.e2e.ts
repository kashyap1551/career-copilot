import { CLAIM_C1, LINK_PRIVACY } from "../lib/privacy/messages";
import { V2_P1 } from "../lib/privacy/messagesV2";
import { expect, test } from "./support";

// CR-62 B: with the switch off (this run), /privacy is the page that is live today, and version 2's own address leads to it: none of version 2's words can be seen. The page's headings and its link back are
// checked by manual.e2e.ts (A1 to A4), its every word by tests/v2live/privacyPage.test.ts.
test("PS1: with the switch off, /privacy is version 1's page, also from version 2's own address", async ({ page, api }) => {
  for (const path of ["/privacy", "/privacy/v2"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.getByText(CLAIM_C1)).toBeVisible();
    await expect(page.getByText(V2_P1)).toHaveCount(0);
  }
  await page.goto("/");
  await page.locator(".topbar").getByRole("link", { name: LINK_PRIVACY }).click();
  await expect(page.getByText(CLAIM_C1)).toBeVisible();
  await expect(page.getByText(V2_P1)).toHaveCount(0);
  expect(api.calls).toEqual([]);
});
