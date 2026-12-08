import { runLiveCheck } from "../lib/v2/live/pipeline";
import { AD_TEXT, CV_LINES, standIn } from "../tests/v2live/standIns";

// CR-54 part C: the report of the live check in the browser test. It is made by the REAL pipeline (lib/v2/live/pipeline.ts: the checks, the code rules, the verdict) from a stand-in for the AI service; the
// CV and the ad are invented. Nothing reaches a network.
export const LIVE_CV = CV_LINES.join("\n");
export const LIVE_AD = AD_TEXT;
export const LIVE_LINES = CV_LINES;

export async function liveReport() {
  const { generate } = standIn();
  return (await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-08T10:00:00Z") })).report;
}
