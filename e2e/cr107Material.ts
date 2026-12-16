import { runLiveCheck } from "../lib/v2/live/pipeline";
import { AD_TEXT, CV_LINES, standIn } from "../tests/v2live/standIns";

// CR-107: the same invented check as the live material, but CV line L3 is a long line (over 120 characters, in the CV's own words), so the fit check cuts it and offers "Show the full line".
export const LONG_L3 = "Built weekly sales reports in Excel and SQL for the regional finance team and agreed a monthly reconciliation of those figures with the warehouse systems";
export const longLines = CV_LINES.map((l, i) => (i === 2 ? LONG_L3 : l));
export async function longLineReport() {
  const { generate } = standIn();
  return (await runLiveCheck({ lines: longLines, adText: AD_TEXT }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-08T10:00:00Z") })).report;
}
