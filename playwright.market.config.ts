import { defineConfig } from "@playwright/test";
import base, { onGitHub } from "./playwright.config";

// CR-87: the market view in a real browser: both switches on, the AI off in the server, every /api call answered by the test. Runs only e2e/market.flow.ts, in the same four projects.
// `npm run e2e:market`. It is not yet part of `npm run e2e`: that command's words are pinned by a test (tests/ciSplit.test.ts), which this round does not edit.

const PORT = 3104;

export default defineConfig({
  ...base,
  testMatch: "market.flow.ts",
  testIgnore: [],
  projects: base.projects?.map((project) => ({ ...project, testIgnore: [] })),
  reporter: [["list"], ["html", { outputFolder: "playwright-report/market", open: "never" }], ...onGitHub],
  outputDir: "test-results/market",
  use: { ...base.use, baseURL: `http://127.0.0.1:${PORT}`, contextOptions: { reducedMotion: "reduce" } },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { AI_ENABLED: "false", V2_ENABLED: "true", MARKET_ENABLED: "true" },
  },
});
