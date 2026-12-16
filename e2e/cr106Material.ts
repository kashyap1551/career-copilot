import { runLiveCheck } from "../lib/v2/live/pipeline";
import { AD as HEADER_AD, MATCH as HEADER_MATCH, READ as HEADER_READ } from "../tests/cr106/material";
import { AD_READ, AD_TEXT, CV_FACTS, CV_LINES, standIn, type Script } from "../tests/v2live/standIns";

// CR-106: the reports of the browser tests, made by the REAL pipeline from stand-ins for the AI service. Invented CV and ad; nothing reaches a network.
const run = async (script: Script, adText: string) => {
  const { generate } = standIn({ script });
  return (await runLiveCheck({ lines: CV_LINES, adText }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-15T10:00:00Z") })).report;
};

export const HEADER_AD_TEXT = HEADER_AD;
// bug 1: an ad whose first line is its title; the reading wrongly gives that line as a requirement too; the check takes it out: 1 of 2
export const headerReport = () => run({ ad: HEADER_READ, match: HEADER_MATCH }, HEADER_AD);

// bug 2: the CV states only 5 to 10 hours a week, so the ad's "20 hours a week" is missing (logistics); the German C1 is missing as before (language)
const FEW_HOURS = { ...CV_FACTS, availability: [{ ...CV_FACTS.availability[0], hoursMin: 5, hoursMax: 10 }] };
export const bothReport = () => run({ cvfacts: FEW_HOURS }, AD_TEXT);
// only the logistics one: the ad asks for no language
export const logisticsOnlyReport = () =>
  run({ cvfacts: FEW_HOURS, ad: { ...AD_READ, requirements: AD_READ.requirements.filter((r) => r.type !== "language") }, match: { results: [{ requirement: "R1", status: "met", lines: ["L3"], quote: "Excel and SQL", reason: "Excel and SQL are used for the weekly reports." }] } }, AD_TEXT);
