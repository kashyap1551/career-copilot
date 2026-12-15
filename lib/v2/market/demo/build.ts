// CR-87: the demo's market view, made by the live check's own code from the prepared answers of data.ts, with a stand-in where the AI would be. No AI and no network. THE GATE: a requirement that is not
// in its ad, a "met" or "partly" that code cannot prove from the invented CV, or advice the checker would leave out, throws, so the page cannot be built with it.

import type { Generate } from "../../callModel";
import { runLiveCheck } from "../../live/pipeline";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F } from "../../promptsF";
import { toLogical } from "../../readCvV2";
import { cvFactsSchemaE } from "../../schemasE";
import { gapTargets } from "../gap";
import { checkGapPlan, type GapItem } from "../gapCheck";
import { applyMapping } from "../mapping";
import { rowsOfReport, type MarketAd } from "../types";
import { DEMO_MARKET_ADS, DEMO_MARKET_ADVICE, DEMO_MARKET_CV, type DemoMarketAd } from "./data";

export type MarketPlan = { items: GapItem[]; rejected: number };

const CV_READ = {
  location: { text: "Exampleville", lines: ["L1"] },
  languages: [
    { language: "English", level: "native", lines: ["L11"] },
    { language: "German", level: "B2", lines: ["L11"] },
  ],
  education: [],
  experience: [
    { role: "Operations Analyst", organisation: "Imaginary Logistics Ltd", dates: "2022-2026", lines: ["L2"] },
    { role: "Customer Service Assistant", organisation: "Pretend Bakery Ltd", dates: "2020-2022", lines: ["L7"] },
  ],
  projects: [],
  skills: [
    { name: "SQL", group: "tool", lines: ["L3"] },
    { name: "Tableau", group: "tool", lines: ["L4"] },
    { name: "Excel", group: "tool", lines: ["L5"] },
  ],
};
const CV_FACTS = { place: { city: "Exampleville", region: null, country: null, lines: ["L1"] }, availability: [], permits: [] };

const prepared = (ad: DemoMarketAd): Generate => async ({ system, schema }) => {
  const reading = { title: ad.title, company: ad.company, requirements: ad.requirements.map((r) => ({ group: r.group, type: r.type, quote: r.quote, summary: r.quote, logistics: null })) };
  const matching = { results: ad.requirements.map((r, i) => ({ requirement: `R${i + 1}`, status: r.says, lines: r.line ? [r.line] : [], quote: r.cvQuote, reason: r.reason })) };
  const output = system === CV_INSTRUCTIONS_F ? (schema === cvFactsSchemaE ? CV_FACTS : CV_READ) : system === AD_INSTRUCTIONS_F ? reading : matching;
  return { output, usage: { inputTokens: 0, outputTokens: 0 }, finishReason: "stop" };
};

export async function buildDemoMarket(): Promise<{ cvLines: string[]; ads: MarketAd[]; plans: Record<string, MarketPlan> }> {
  const lines = toLogical(DEMO_MARKET_CV).map((l) => ({ id: l.id, text: l.text }));
  const ads: MarketAd[] = [];
  const plans: Record<string, MarketPlan> = {};
  for (const demo of DEMO_MARKET_ADS) {
    const { report } = await runLiveCheck({ lines: DEMO_MARKET_CV, adText: demo.text }, { generate: prepared(demo), modelId: "prepared", clock: () => 0 });
    const unproven = report.rows.filter((r) => r.status === "unconfirmed" || r.typo !== undefined || ((r.status === "met" || r.status === "partly") && r.lines.length === 0));
    if (report.dropped > 0 || report.rows.length !== demo.requirements.length || unproven.length > 0) throw new Error(`The market demo's result for ${demo.id} is not proven.`);
    // the check numbers the requirements in the order they were read, so row i is requirement i
    const rows = applyMapping(rowsOfReport(report), report.rows.map((r, i) => ({ id: r.id, skill: demo.requirements[i].skill })));
    ads.push({ id: demo.id, title: demo.title, company: demo.company, checkedAt: "2026-12-11T00:00:00Z", rows });

    const targets = gapTargets(rows);
    if (targets.length === 0) continue;
    const answer = {
      items: targets.map((t) => {
        const skill = rows.find((r) => r.id === t.id)!.skill!;
        return { requirement: t.id, heading: t.summary, ...DEMO_MARKET_ADVICE[skill] };
      }),
    };
    const plan = checkGapPlan(answer, targets, lines);
    if (plan.rejected > 0) throw new Error(`The market demo's gap plan for ${demo.id} does not pass the checker.`);
    plans[demo.id] = plan;
  }
  return { cvLines: DEMO_MARKET_CV, ads, plans };
}
