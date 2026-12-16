// CR-120: advice for the gaps and interview prep, prepared in advance for 2 of the demo's 10 ads, on the invented demo CV, by the live code path (`npm run demo:after`, typed by the owner; scripts/demo/afterRun.ts).
// This file only says what a prepared set is and checks one. Nothing is asked of an AI here, and nothing is made up: lib/v2/demo/preparedAfter.json holds what the app's own doors answered (and their own checks passed).
// The file stays empty until the owner's run has been rated and `npm run demo:after-build` has written it, so until then the demo shows no advice and no questions.

import type { LiveReport } from "../live/pipeline";
import type { MarketInterview, MarketPlan } from "../market/saved";

// the two ads the reviewer named: the same count (2 of 4 must-haves met), two different labels
export const DEMO_AFTER_TITLES = ["BI Engineer", "Management Reporting Lead"] as const;

export type DemoAfter = { title: string; plan: MarketPlan; prep: MarketInterview };
export type PreparedAfter = { ads: DemoAfter[] };

// the prepared set of each of the checks, by the ad's title; null for an ad that has none
export const afterFor = (checks: LiveReport[], prepared: PreparedAfter): (DemoAfter | null)[] => checks.map((c) => prepared.ads.find((a) => a.title === c.title) ?? null);

// What is wrong with a prepared set, in ids and positions only (never a word of an ad or a CV): an ad that is not one of the checks, twice, a requirement the ad does not have, a CV line that is not a line of the CV.
export function checkPrepared(prepared: PreparedAfter, checks: LiveReport[], cvLines: string[]): string[] {
  const problems: string[] = [];
  const isLine = (l: { id: string; text: string }) => /^L\d+$/.test(l.id) && cvLines[Number(l.id.slice(1)) - 1] === l.text;
  const seen = new Set<string>();
  for (const ad of prepared.ads) {
    const check = checks.find((c) => c.title === ad.title);
    if (!check) {
      problems.push(`"${ad.title}" is not one of the demo's ads.`);
      continue;
    }
    if (seen.has(ad.title)) problems.push(`"${ad.title}" is there twice.`);
    seen.add(ad.title);
    const rows = new Set(check.rows.map((r) => r.id));
    for (const item of ad.plan.items) {
      if (!rows.has(item.id)) problems.push(`${ad.title}: advice for ${item.id}, which the ad does not have.`);
      if (item.closest && !isLine(item.closest)) problems.push(`${ad.title}: the advice for ${item.id} shows a CV line (${item.closest.id}) that is not a line of the demo CV.`);
    }
    for (const q of ad.prep.items) {
      if (!rows.has(q.requirement)) problems.push(`${ad.title}: a question about ${q.requirement}, which the ad does not have.`);
      for (const l of q.outline) if (!isLine(l)) problems.push(`${ad.title}: a point of ${q.id} shows a CV line (${l.id}) that is not a line of the demo CV.`);
    }
  }
  return problems;
}
