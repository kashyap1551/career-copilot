import { defineConfig } from "@playwright/test";
import base, { onGitHub } from "./playwright.config";

// CR-90: interview prep in a real browser: the three switches on, the AI off in the server, every /api call answered by the test. Runs only e2e/interview.flow.ts, in the same four projects.
// `npm run e2e:interview`. Not part of `npm run e2e`, whose words a test pins (tests/ciSplit.test.ts).

const PORT = 3107;

export default defineConfig({
  ...base,
  testMatch: "interview.flow.ts",
  testIgnore: [],
  projects: base.projects?.map((project) => ({ ...project, testIgnore: [] })),
  reporter: [["list"], ["html", { outputFolder: "playwright-report/interview", open: "never" }], ...onGitHub],
  outputDir: "test-results/interview",
  use: { ...base.use, baseURL: `http://127.0.0.1:${PORT}`, contextOptions: { reducedMotion: "reduce" } },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { AI_ENABLED: "false", V2_ENABLED: "true", MARKET_ENABLED: "true", INTERVIEW_ENABLED: "true" },
  },
});
