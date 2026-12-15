// CR-90: the demo's interview prep: three of the market demo's ads, the slots code plans for them, and the prepared answers of data.ts through the checker of a real answer. No AI and no network. THE
// GATE: a question or a point the checker would leave out, or a missing answer, throws, so the page cannot be built with it.

import { toLogical } from "../../readCvV2";
import { buildDemoMarket } from "../../market/demo/build";
import { DEMO_MARKET_ADS, DEMO_MARKET_CV } from "../../market/demo/data";
import type { MarketAd } from "../../market/types";
import { checkInterview, type InterviewResult } from "../check";
import { interviewTargets, planSlots } from "../plan";
import { DEMO_INTERVIEW } from "./data";

const DEMO_ADS = ["demo-1", "demo-2", "demo-3"];

export async function buildDemoInterview(): Promise<{ cvLines: string[]; ads: { ad: MarketAd; prep: InterviewResult }[] }> {
  const lines = toLogical(DEMO_MARKET_CV).map((l) => ({ id: l.id, text: l.text }));
  const market = await buildDemoMarket();
  const ads = DEMO_ADS.map((id) => {
    const ad = market.ads.find((a) => a.id === id)!;
    const prepared = DEMO_MARKET_ADS.find((a) => a.id === id)!;
    const slots = planSlots(interviewTargets(ad.rows));
    const answer = {
      items: slots.map((slot, i) => {
        // the check numbers the requirements in the order they were read, so row i is requirement i
        const skill = prepared.requirements[ad.rows.findIndex((r) => r.id === slot.requirement)].skill;
        const time = slots.slice(0, i).filter((s) => s.requirement === slot.requirement).length;
        const said = DEMO_INTERVIEW[skill]?.[time];
        if (!said) throw new Error(`The interview demo has no answer for ${id} ${slot.id}.`);
        return { slot: slot.id, ...said };
      }),
    };
    const prep = checkInterview(answer, slots, lines, ad.title);
    if (prep.dropped > 0 || prep.rejected > 0) throw new Error(`The interview demo for ${id} does not pass the checker.`);
    return { ad, prep };
  });
  return { cvLines: DEMO_MARKET_CV, ads };
}
