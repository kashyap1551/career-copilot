import { defineConfig } from "@playwright/test";

// AU-4: the whole page in a real browser. The PRODUCTION build is served on port 3100 (3000 is the owner's own `npm run dev`), with the AI switched
// off in the server, and every /api call is answered by the test itself (e2e/support.ts), so no AI and no key is ever used. The specs are
// e2e/*.e2e.ts: vitest only looks in tests/, so it never picks them up. docs/E2E.md says what they cover.

const PORT = 3100;

// CR-67: on GitHub the failing test and its error are also put on the check itself, where they can be read without opening the log.
export const onGitHub: [["github"]] | [] = process.env.CI ? [["github"]] : [];

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  testIgnore: ["**/v2live.e2e.ts", "**/sweep.e2e.ts"], // CR-54: the live v2 check needs the switch on: playwright.v2live.config.ts runs it
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }], ...onGitHub],
  outputDir: "test-results",
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { browserName: "chromium", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    // ST-8: the same specs with a dark system. look.e2e.ts pins the light colours, so it runs in the light projects only.
    { name: "desktop-dark", testIgnore: ["**/look.e2e.ts", "**/v2live.e2e.ts", "**/sweep.e2e.ts"], use: { browserName: "chromium", viewport: { width: 1280, height: 800 }, colorScheme: "dark" } },
    { name: "phone-dark", testIgnore: ["**/look.e2e.ts", "**/v2live.e2e.ts", "**/sweep.e2e.ts"], use: { browserName: "chromium", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: "dark" } },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { AI_ENABLED: "false" },
  },
});
