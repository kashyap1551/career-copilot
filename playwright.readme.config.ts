import { defineConfig } from "@playwright/test";
import base from "./playwright.v2live.config";

// `npm run readme:shots`: the three pictures of the README (e2e/readme.shots.ts), written to docs/img/. CR-71: the same server as version 2's browser tests (the production build, the AI a stand-in);
// one light screen, 1280 wide (the phone picture sets its own size). Not part of `npm run e2e`.
export default defineConfig({
  ...base,
  projects: [{ name: "readme", use: { browserName: "chromium", viewport: { width: 1280, height: 800 }, colorScheme: "light" } }],
  testMatch: "**/*.shots.ts",
  outputDir: "test-results/readme",
  reporter: [["list"]],
});
