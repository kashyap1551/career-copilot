import type { Page } from "@playwright/test";
import { LINK_AD_PLACEHOLDER } from "../lib/joblink/messages";
import { CV_TICK } from "../lib/privacy/messages";
import { SEE_FULL_REPORT } from "../lib/shell/launchWording";
import { AD, CV } from "./material";

// The page's own visible texts, used the way a person uses them.
export const cvBox = (page: Page) => page.getByLabel("Your CV text (what was read from the file, or paste it here)");
export const adBox = (page: Page) => page.getByPlaceholder(LINK_AD_PLACEHOLDER);
export const tick = (page: Page) => page.getByRole("checkbox", { name: CV_TICK });
export const sendCv = (page: Page) => page.getByRole("button", { name: "Send for reading" });
export const readAd = (page: Page) => page.getByRole("button", { name: "Read this ad" });

export async function pasteAndSendCv(page: Page, cv = CV) {
  await cvBox(page).fill(cv);
  await tick(page).check();
  await sendCv(page).click();
}

export async function pasteAndReadAd(page: Page, ad = AD) {
  await adBox(page).fill(ad);
  await readAd(page).click();
}

// CR-31: the page shows the short report first; this opens the full one.
export const seeFull = (page: Page) => page.getByRole("button", { name: SEE_FULL_REPORT });
export const openFullReport = (page: Page) => seeFull(page).click();
