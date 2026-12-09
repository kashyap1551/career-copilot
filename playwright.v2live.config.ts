import { defineConfig } from "@playwright/test";
import base, { onGitHub } from "./playwright.config";

// CR-54 part C: version 2 in the app with the switch on. This run builds the page and starts the server with V2_ENABLED=true (the switch is read at request time) and runs only e2e/v2live.e2e.ts, in the
// same four projects. The AI service is a stand-in: every /api call is answered by the test (e2e/support.ts) and the server's routes are never reached. `npm run e2e` runs it LAST.

const PORT = 3102;

export default defineConfig({
  ...base,
  testMatch: ["v2live.e2e.ts", "sweep.e2e.ts"], // CR-74: the dead-click sweep walks the switched-on site too
  testIgnore: [],
  projects: base.projects?.map((project) => ({ ...project, testIgnore: [] })), // the dark projects of the main run ignore look.e2e.ts and this file: here they run this file
  reporter: [["list"], ["html", { outputFolder: "playwright-report/v2live", open: "never" }], ...onGitHub],
  outputDir: "test-results/v2live",
  // CR-66: the pictures, the stored words and the scans are taken with motion stopped (nothing half faded in); V2L-19 turns motion on again to see it run
  use: { ...base.use, baseURL: `http://127.0.0.1:${PORT}`, contextOptions: { reducedMotion: "reduce" } },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { AI_ENABLED: "false", V2_ENABLED: "true" },
  },
});
