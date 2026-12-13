import { defineConfig } from "@playwright/test";
import base from "./playwright.v2live.config";

// SHOWCASE-1: `npm run showcase:pictures`, the three pictures of e2e/showcase.pictures.ts, light theme. The command runs this twice, each on its own build: first with version 2 alone, as the live site is,
// then with the Market view on for its picture (the top bar's links are read when the site is built). Not part of `npm run e2e`.
const market: Record<string, string> = process.env.SHOWCASE_MARKET === "yes" ? { MARKET_ENABLED: "true" } : {};
const server = base.webServer as { command: string; url: string; reuseExistingServer: boolean; timeout: number; env: Record<string, string> };

export default defineConfig({
  ...base,
  projects: [{ name: "showcase", use: { browserName: "chromium", colorScheme: "light" } }],
  testMatch: "showcase.pictures.ts",
  outputDir: "test-results/showcase",
  reporter: [["list"]],
  webServer: { ...server, env: { ...server.env, ...market } },
});
