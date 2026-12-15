import { defineConfig } from "@playwright/test";
import base, { onGitHub } from "./playwright.config";

// CR-89: the CV file check in a real browser: both switches on, the AI off in the server. The files are the invented ones of fixtures/ats/. Runs only e2e/ats.flow.ts, in the same four projects.
// `npm run e2e:ats`. Like e2e:market it is not yet part of `npm run e2e`: that command's words are pinned by a test (tests/ciSplit.test.ts), which this round does not edit.

const PORT = 3105;

export default defineConfig({
  ...base,
  testMatch: "ats.flow.ts",
  testIgnore: [],
  projects: base.projects?.map((project) => ({ ...project, testIgnore: [] })),
  reporter: [["list"], ["html", { outputFolder: "playwright-report/ats", open: "never" }], ...onGitHub],
  outputDir: "test-results/ats",
  use: { ...base.use, baseURL: `http://127.0.0.1:${PORT}`, contextOptions: { reducedMotion: "reduce" } },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { AI_ENABLED: "false", V2_ENABLED: "true", ATS_ENABLED: "true" },
  },
});
