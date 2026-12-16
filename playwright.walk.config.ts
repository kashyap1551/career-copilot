import { defineConfig } from "@playwright/test";
import base, { onGitHub } from "./playwright.config";

// CR-108: a first-time job seeker's walk through the live flow with the three switches that need nothing else (the CV file check, interview prep, advice for the gaps) on, in a real browser, in the four views
// (computer and phone, light and dark). The AI is off in the server and every /api call is answered by the test with saved, invented answers: no paid call. The Market view stays off.
// `npm run e2e:walk`. Not part of `npm run e2e`, whose words a test pins (tests/ciSplit.test.ts). Runs e2e/walk.flow.ts (the walk) and e2e/cr108.flow.ts (the tests of the fixes the walk led to).

const PORT = 3108;

export default defineConfig({
  ...base,
  testMatch: ["walk.flow.ts", "cr108.flow.ts"],
  testIgnore: [],
  projects: base.projects?.map((project) => ({ ...project, testIgnore: [] })),
  reporter: [["list"], ["html", { outputFolder: "playwright-report/walk", open: "never" }], ...onGitHub],
  outputDir: "test-results/walk",
  use: { ...base.use, baseURL: `http://127.0.0.1:${PORT}`, contextOptions: { reducedMotion: "reduce" } },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { AI_ENABLED: "false", V2_ENABLED: "true", MARKET_ENABLED: "false", GAPS_ENABLED: "true", INTERVIEW_ENABLED: "true", ATS_ENABLED: "true" },
  },
});
