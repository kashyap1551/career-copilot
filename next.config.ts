import type { NextConfig } from "next";

// CR-22: the browser test of the demo's bullets block (playwright.demo-bullets.config.ts) builds once with a small invented fixture in the place of the
// prepared file. CR-32: the same for the demo's interview pack. Nothing else sets this variable, and a build on Vercel ignores it.
const demoBulletsFixture = process.env.E2E_DEMO_BULLETS === "fixture" && !process.env.VERCEL;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    ...(demoBulletsFixture
      ? { resolveAlias: { "@/lib/demo/preparedBullets.json": "./e2e/fixtures/demoBullets.json", "@/lib/demo/preparedPacks.json": "./e2e/fixtures/demoPacks.json" } }
      : {}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
