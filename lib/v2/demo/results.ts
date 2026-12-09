// CR-73: the demo's ten results, made by the live check's own code (lib/v2/live/pipeline.ts) from the prepared answers of lib/v2/demo/data.ts: the same checks, rules and verdict as a real check, with a
// stand-in where the AI service would be. No AI and no network. THE GATE: a prepared "met" or "partly" that code cannot prove from the made-up CV, or a requirement that is not in its ad, throws, so the
// page cannot be built with it (and tests/demoV2.test.ts fails).

import { DEMO_CV_LINES } from "@/lib/demo/data";
import type { Generate } from "@/lib/v2/callModel";
import { runLiveCheck, type LiveReport } from "@/lib/v2/live/pipeline";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F } from "@/lib/v2/promptsF";
import { cvFactsSchemaE } from "@/lib/v2/schemasE";
import { DEMO_V2_ADS, type DemoV2Ad } from "./data";

// what a reading of the made-up CV says. It states no country, no hours and no permit, so none is given.
const CV_READ = {
  location: { text: "Exampleville", lines: ["L1"] },
  languages: [
    { language: "English", level: "native", lines: ["L8"] },
    { language: "German", level: "B2", lines: ["L8"] },
  ],
  education: [],
  experience: [
    { role: "Reporting Analyst", organisation: "Imaginary Logistics Ltd", dates: "2022-2025", lines: ["L2"] },
    { role: "Junior Assistant", organisation: "Pretend Bakery Ltd", dates: "2020-2022", lines: ["L6"] },
  ],
  projects: [],
  skills: [
    { name: "SQL", group: "tool", lines: ["L3"] },
    { name: "Tableau", group: "tool", lines: ["L4"] },
    { name: "Excel", group: "tool", lines: ["L5"] },
  ],
};
const CV_FACTS = { place: { city: "Exampleville", region: null, country: null, lines: ["L1"] }, availability: [], permits: [] };

const prepared = (ad: DemoV2Ad): Generate => async ({ system, schema }) => {
  const reading = {
    title: ad.title,
    company: ad.company,
    requirements: ad.requirements.map((r) => ({ group: r.group, type: r.type, quote: r.quote, summary: r.quote, logistics: r.logistics ?? null })),
  };
  const matching = { results: ad.requirements.map((r, i) => ({ requirement: `R${i + 1}`, status: r.says, lines: r.lines, quote: r.cvQuote, reason: r.reason })) };
  const output = system === CV_INSTRUCTIONS_F ? (schema === cvFactsSchemaE ? CV_FACTS : CV_READ) : system === AD_INSTRUCTIONS_F ? reading : matching;
  return { output, usage: { inputTokens: 0, outputTokens: 0 }, finishReason: "stop" };
};

function gate(ad: DemoV2Ad, report: LiveReport): void {
  // CR-75: the live check forgives a misspelling in a CV line (row.typo); a prepared result never does: its quote must be in the line word for word
  const bad = report.rows.filter((r) => r.status === "unconfirmed" || r.typo !== undefined || ((r.status === "met" || r.status === "partly") && r.lines.length === 0)).map((r) => r.quote);
  if (report.dropped > 0 || bad.length > 0) throw new Error(`The demo's result for ${ad.title} is not proven (${report.dropped} requirements not in the ad; ${bad.join(", ") || "none"} without proof).`);
}

export async function buildDemoChecks(ads: DemoV2Ad[] = DEMO_V2_ADS): Promise<LiveReport[]> {
  const checks: LiveReport[] = [];
  for (const ad of ads) {
    const { report } = await runLiveCheck({ lines: DEMO_CV_LINES, adText: ad.text }, { generate: prepared(ad), modelId: "prepared", clock: () => 0 });
    gate(ad, report);
    // no AI wrote these reasons, so none carries that label; what code wrote keeps its own
    checks.push({ ...report, rows: report.rows.map((r) => (r.reasonBy === "ai" ? { ...r, reasonBy: null } : r)) });
  }
  return checks;
}
