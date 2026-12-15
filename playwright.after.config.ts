import { defineConfig } from "@playwright/test";
import base, { onGitHub } from "./playwright.config";

// CR-101: advice for the gaps, interview prep and the CV file check, each switch alone and together, with and without the Market view, in a real browser. The AI is off in the server and every /api call
// is answered by the test. The site is built once for the sets without the Market view, and once more with it on (the top bar's link and the privacy page are fixed when the site is built, as they
// are on Vercel); one server per set of switches is started from a build (the check's page reads the switches when a page is asked for). AFTER_BUILD is "plain" or "market".
// Runs only e2e/after.flow.ts. `npm run e2e:after` runs both. Not part of `npm run e2e`, whose words a test pins (tests/ciSplit.test.ts).

export const build = process.env.AFTER_BUILD ?? "plain";
if (build !== "plain" && build !== "market") throw new Error("AFTER_BUILD must be plain or market");

export const SETS: Record<string, { port: number; env: Record<string, string> }> = {
  none: { port: 3120, env: { V2_ENABLED: "true" } },
  gaps: { port: 3121, env: { V2_ENABLED: "true", GAPS_ENABLED: "true" } },
  interview: { port: 3122, env: { V2_ENABLED: "true", INTERVIEW_ENABLED: "true" } },
  ats: { port: 3123, env: { V2_ENABLED: "true", ATS_ENABLED: "true" } },
  three: { port: 3124, env: { V2_ENABLED: "true", GAPS_ENABLED: "true", INTERVIEW_ENABLED: "true", ATS_ENABLED: "true" } },
  four: { port: 3125, env: { V2_ENABLED: "true", MARKET_ENABLED: "true", GAPS_ENABLED: "true", INTERVIEW_ENABLED: "true", ATS_ENABLED: "true" } },
};

// a switch that is not in the set is off, whatever a settings file of this computer says (a variable already set is not overridden by a file)
const off = { MARKET_ENABLED: "false", GAPS_ENABLED: "false", INTERVIEW_ENABLED: "false", ATS_ENABLED: "false" };

const used = Object.entries(SETS).filter(([name]) => (name === "four") === (build === "market"));

export default defineConfig({
  ...base,
  testMatch: "after.flow.ts",
  testIgnore: [],
  projects: base.projects?.map((project) => ({ ...project, testIgnore: [] })),
  reporter: [["list"], ["html", { outputFolder: "playwright-report/after", open: "never" }], ...onGitHub],
  outputDir: "test-results/after",
  use: { ...base.use, contextOptions: { reducedMotion: "reduce" } },
  webServer: used.map(([, { port, env }], i) => ({
    command: i === 0 ? `npm run build && npm run start -- -p ${port}` : `npm run start -- -p ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { AI_ENABLED: "false", ...off, ...env },
  })),
});
