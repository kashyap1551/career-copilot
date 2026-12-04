import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// `npm run readme:shots`: the three pictures of the README (e2e/readme.shots.ts), written to docs/img/. Same server as the browser tests (the
// production build with the AI switched off); one light screen, 1280 wide. Not part of `npm run e2e`.
export default defineConfig({
  ...base,
  projects: [{ name: "readme", use: { browserName: "chromium", viewport: { width: 1280, height: 800 }, colorScheme: "light" } }],
  testMatch: "**/*.shots.ts",
  outputDir: "test-results/readme",
  reporter: [["list"]],
});
