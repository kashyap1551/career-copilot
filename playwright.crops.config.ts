import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// `npm run e2e:crops`: the review pictures at real size (e2e/review.crops.ts). Same server and sizes as the browser tests; not part of them.
// ST-8: only the two screen sizes (the pictures' file names are theirs); E2E_SCHEME=dark takes the same pictures with a dark system.
const colorScheme = process.env.E2E_SCHEME === "dark" ? ("dark" as const) : ("light" as const);
const projects = base.projects!.filter((p) => !p.name!.endsWith("-dark")).map((p) => ({ ...p, use: { ...p.use, colorScheme } }));

export default defineConfig({ ...base, projects, testMatch: "**/*.crops.ts", outputDir: "test-results/crops", reporter: [["list"]], globalSetup: "./e2e/cropsSetup.ts", globalTeardown: "./e2e/cropsTeardown.ts" });
