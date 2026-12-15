import { defineConfig } from "@playwright/test";
import base, { onGitHub } from "./playwright.config";

// CR-98: every page scanned for accessibility, once for each set of switches (A11Y_SET), on a computer and a phone, light and dark. `npm run e2e:a11y` runs all the sets one after another.
// The AI is off in the server and every /api call is answered by the test.

const PORT = 3110;

export const SWITCHES: Record<string, Record<string, string>> = {
  off: {},
  v2: { V2_ENABLED: "true" },
  market: { V2_ENABLED: "true", MARKET_ENABLED: "true" },
  interview: { V2_ENABLED: "true", MARKET_ENABLED: "true", INTERVIEW_ENABLED: "true" },
  ats: { V2_ENABLED: "true", ATS_ENABLED: "true" },
  single: { V2_ENABLED: "true", GAPS_ENABLED: "true", INTERVIEW_ENABLED: "true", ATS_ENABLED: "true" }, // CR-101: advice, questions and the link under one result, without the Market view
  all: { V2_ENABLED: "true", MARKET_ENABLED: "true", INTERVIEW_ENABLED: "true", ATS_ENABLED: "true" },
};
const set = process.env.A11Y_SET ?? "off";
if (!(set in SWITCHES)) throw new Error(`A11Y_SET must be one of ${Object.keys(SWITCHES).join(", ")}`);

// a switch that is not in the set is off, whatever a settings file of this computer says (a variable already set is not overridden by a file)
const off = { V2_ENABLED: "false", MARKET_ENABLED: "false", GAPS_ENABLED: "false", INTERVIEW_ENABLED: "false", ATS_ENABLED: "false" };

export default defineConfig({
  ...base,
  testMatch: "a11y.flow.ts",
  testIgnore: [],
  projects: base.projects?.map((project) => ({ ...project, testIgnore: [] })),
  reporter: [["list"], ...onGitHub],
  outputDir: `test-results/a11y-${set}`,
  use: { ...base.use, baseURL: `http://127.0.0.1:${PORT}`, contextOptions: { reducedMotion: "reduce" } },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { AI_ENABLED: "false", ...off, ...SWITCHES[set] },
  },
});
