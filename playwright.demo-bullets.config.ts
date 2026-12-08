import { defineConfig } from "@playwright/test";
import base, { onGitHub } from "./playwright.config";

// CR-22: the demo's bullets block in a real browser, with a planted bad bullet that the real file never holds: this run builds the page with the small
// invented fixture e2e/fixtures/demoBullets.json in place of lib/demo/preparedBullets.json (next.config.ts, E2E_DEMO_BULLETS) and runs only e2e/demoBullets.fixture.ts,
// in the same four projects. `npm run e2e` runs it FIRST: the normal run that follows builds the page again, so no fixture build is left behind.

const PORT = 3101;

export default defineConfig({
  ...base,
  testMatch: "demoBullets.fixture.ts",
  reporter: [["list"], ["html", { outputFolder: "playwright-report/demo-bullets", open: "never" }], ...onGitHub],
  outputDir: "test-results/demo-bullets",
  use: { ...base.use, baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { AI_ENABLED: "false", E2E_DEMO_BULLETS: "fixture" },
  },
});
