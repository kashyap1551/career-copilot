import { defineConfig } from "@playwright/test";
import { onGitHub } from "./playwright.config";
import live from "./playwright.v2live.config";

// CR-69 C: a small set of the main pages on Safari's engine and on Firefox (e2e/smoke.engines.ts), against the same built server as the version 2 run. `npm run e2e:engines`; GitHub runs it as its own job,
// because the two browsers must be downloaded first (`npx playwright install webkit firefox`). On a computer that has only one of them: `npm run e2e:engines -- --project=webkit --project=webkit-phone`.

export default defineConfig({
  ...live,
  testMatch: "smoke.engines.ts",
  projects: [
    { name: "webkit", use: { browserName: "webkit", viewport: { width: 1280, height: 800 } } },
    { name: "webkit-phone", use: { browserName: "webkit", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    { name: "firefox", use: { browserName: "firefox", viewport: { width: 1280, height: 800 } } },
  ],
  reporter: [["list"], ["html", { outputFolder: "playwright-report/engines", open: "never" }], ...onGitHub],
  outputDir: "test-results/engines",
});
