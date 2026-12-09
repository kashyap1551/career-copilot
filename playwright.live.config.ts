import { defineConfig } from "@playwright/test";
import { LIVE_URL, LOCAL_PORT, LOCAL_URL } from "./smoke/targets";

// CR-76: one read-only run against the real site, and a verdict. NOT part of `npm run verify` or of GitHub's checks: it needs the network and runs only when called (`npm run smoke:live`). The page is
// opened by a headless browser; smoke/live.smoke.ts aborts every request that is not a read and every call to the site's own /api, so nothing can be written to the live site and no check can be made.
// The local build is only for the comparison of words ("same build"). Adapted from Pipefinch's PF-64.

export default defineConfig({
  testDir: "./smoke",
  testMatch: "**/*.smoke.ts",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  outputDir: "test-results/live",
  globalSetup: "./smoke/setup.ts",
  globalTeardown: "./smoke/verdict.ts",
  use: { baseURL: LIVE_URL, trace: "off" },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { browserName: "chromium", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${LOCAL_PORT}`,
    url: LOCAL_URL,
    reuseExistingServer: false,
    timeout: 300_000,
    // The switch of version 2 is on, as on the live site. The keys are set to empty, so that none can be read from a settings file of this computer (a variable already set is not overridden by a file):
    // the local build can never reach the AI service. The access code is an invented one, so that the local page has the same box as the live one; it opens nothing.
    env: { V2_ENABLED: "true", AI_ENABLED: "false", OPENROUTER_API_KEY: "", GROQ_API_KEY: "", ACCESS_CODE: "invented-smoke-access-code-000000" },
  },
});
