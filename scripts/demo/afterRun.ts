import { DEMO_CV_LINES } from "../../lib/demo/data";
import { DEMO_V2_ADS } from "../../lib/v2/demo/data";
import { DEMO_AFTER_TITLES, checkPrepared, type PreparedAfter } from "../../lib/v2/demo/after";
import { buildDemoChecks } from "../../lib/v2/demo/results";
import type { HardPair } from "../../fixtures/hard-cases/pairs";
import { hardMain, type HardDeps, type RunConfig } from "../hard/hardMain";

// CR-120: the prepared advice and interview prep of 2 demo ads (docs/rounds/CR-120.md, bars P1 to P4). NO AI CALL is made by anyone but the owner, who types the command:
//   npm run demo:after -- --dry          the two ads, the most it can cost and the cap. No call, no settings file read, no network.
//   DEMO_AFTER_GO=yes npm run demo:after the real run (cap US$0.30), typed by the owner. The same command goes on where a stopped run left off.
// It is the hard-cases runner (scripts/hard/hardMain.ts) with a run of its own: the app's own doors (handleGap, handleInterview) answer for the invented demo CV and an ad's text, from the demo's OWN prepared fit result
// (made by code, with no AI), so the advice is about exactly the requirements the demo page shows. The fit result is written into the run's folder first (no AI, no money).
// After the run: `npm run demo:after-build` (free) turns the saved answers into lib/v2/demo/preparedAfter.json, which the owner reads first.

const ID_OF: Record<(typeof DEMO_AFTER_TITLES)[number], string> = { "BI Engineer": "D4", "Management Reporting Lead": "D8" };

export const DEMO_AFTER_PAIRS: HardPair[] = DEMO_AFTER_TITLES.map((title) => {
  const ad = DEMO_V2_ADS.find((a) => a.title === title)!;
  return { id: ID_OF[title], hard: "a demo ad", cvLines: DEMO_CV_LINES, adText: ad.text, key: [] };
});

export const DEMO_AFTER_DIR = "local-data/demo-after";
export const DEMO_AFTER_RUN: RunConfig = {
  label: "CR-120 demo",
  dir: DEMO_AFTER_DIR,
  fitDir: DEMO_AFTER_DIR,
  go: "DEMO_AFTER_GO",
  capUsd: 0.3,
  skipFit: true,
  resultPage: "private/demo-after-result.md",
  ratingSheet: "private/demo-after-rating-sheet.md",
  command: "npm run demo:after",
  pairs: DEMO_AFTER_PAIRS,
  fitOrder: [],
  prepOrder: DEMO_AFTER_PAIRS.map((p) => p.id),
};

// the demo's own prepared fit result of each ad, written where the runner reads a saved fit check (no AI, no money: usage 0)
async function seedFits(d: HardDeps): Promise<void> {
  const checks = await buildDemoChecks();
  for (const p of DEMO_AFTER_PAIRS) {
    const title = DEMO_V2_ADS.find((a) => a.text === p.adText)!.title;
    const path = `${DEMO_AFTER_DIR}/fit-${p.id}.json`;
    if (d.read(path) !== null) continue;
    d.write(path, `${JSON.stringify({ report: checks.find((c) => c.title === title)!, usage: { inputTokens: 0, outputTokens: 0 } })}\n`);
  }
}

export async function demoAfterMain(d: HardDeps): Promise<number> {
  await seedFits(d);
  return hardMain({ ...d, run: DEMO_AFTER_RUN });
}

// the saved answers of the run, as the file the demo page reads. An ad with only one of the two answers is left out.
export function buildPrepared(read: (path: string) => string | null): PreparedAfter {
  const ads: PreparedAfter["ads"] = [];
  for (const p of DEMO_AFTER_PAIRS) {
    const advice = read(`${DEMO_AFTER_DIR}/advice-${p.id}.json`);
    const interview = read(`${DEMO_AFTER_DIR}/interview-${p.id}.json`);
    if (advice === null || interview === null) continue;
    const plan = JSON.parse(advice) as { items: PreparedAfter["ads"][number]["plan"]["items"]; rejected: number };
    const prep = JSON.parse(interview) as PreparedAfter["ads"][number]["prep"];
    ads.push({
      title: DEMO_V2_ADS.find((a) => a.text === p.adText)!.title,
      plan: { items: plan.items, rejected: plan.rejected },
      prep: { items: prep.items, asked: prep.asked, dropped: prep.dropped, rejected: prep.rejected },
    });
  }
  return { ads };
}

export async function problemsOf(prepared: PreparedAfter): Promise<string[]> {
  return checkPrepared(prepared, await buildDemoChecks(), DEMO_CV_LINES);
}
