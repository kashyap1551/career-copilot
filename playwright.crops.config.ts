import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// `npm run e2e:crops`: the review pictures at real size (e2e/review.crops.ts). Same server and sizes as the browser tests; not part of them.
export default defineConfig({ ...base, testMatch: "**/*.crops.ts", outputDir: "test-results/crops", reporter: [["list"]], globalSetup: "./e2e/cropsSetup.ts", globalTeardown: "./e2e/cropsTeardown.ts" });
