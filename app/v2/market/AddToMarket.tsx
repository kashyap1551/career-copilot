"use client";

// CR-87: "Add to Market view", under the result of a check. Whether it can be added is looked at first, so that nothing is spent on an ad that would be refused. Then ONE request names the skills.

import Link from "next/link";
import { useState } from "react";
import AccessBox from "../../AccessBox";
import { sendIfAcknowledged } from "../../consent";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import { LIVE_TICK_NEEDED } from "@/lib/v2/live/wording";
import { MAX_REQUIREMENTS } from "@/lib/v2/market/config";
import { applyMapping, mappable, type SkillMapAnswer } from "@/lib/v2/market/mapping";
import { addAd, parseMarket } from "@/lib/v2/market/saved";
import { rowsOfReport, type MarketAd } from "@/lib/v2/market/types";
import * as W from "@/lib/v2/market/wording";
import { askMarket } from "./askMarket";
import { focusIfLost } from "./focusIfLost";
import { marketSnapshot, marketWipes, saveMarket } from "./browserStore";
import { useMarketOn } from "./MarketSwitch";

export default function AddToMarket({ report, lines }: { report: LiveReport; lines: string[] }) {
  const on = useMarketOn();
  const [state, setState] = useState<"idle" | "busy" | "added">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  if (!on) return null;

  // why it cannot be added to what is saved now, or the market view with it added
  function withAd(ad: MarketAd) {
    const saved = parseMarket(marketSnapshot());
    if (saved.unreadable) return { ok: false as const, message: W.MARKET_UNREADABLE };
    const added = addAd(saved.data, lines, ad);
    return added.ok ? added : { ok: false as const, message: added.why === "full" ? W.MARKET_FULL : W.MARKET_OTHER_CV };
  }

  async function add() {
    if (state === "busy") return; // the button stays enabled while it waits, so that it keeps the keyboard's place (CR-88)
    setProblem(null);
    const rows = rowsOfReport(report);
    const ad: MarketAd = { id: `job-${Date.now().toString(36)}`, title: report.title, company: report.company, checkedAt: new Date().toISOString(), rows };
    const first = withAd(ad);
    if (!first.ok) return setProblem(first.message);
    const requirements = rows.filter(mappable).slice(0, MAX_REQUIREMENTS).map((r) => ({ id: r.id, type: r.type, quote: r.quote.slice(0, 1000), summary: r.summary.slice(0, 1000) }));

    const gated = await sendIfAcknowledged(async () => {
      setState("busy");
      const wipes = marketWipes();
      let items: SkillMapAnswer["items"] = [];
      if (requirements.length > 0) {
        const got = await askMarket<SkillMapAnswer>("skills", { requirements });
        if (!got.ok) {
          setState("idle");
          setProblem(got.message);
          return;
        }
        items = got.data.items;
      }
      if (wipes !== marketWipes()) return setState("idle"); // everything was deleted while it was asked
      const added = withAd({ ...ad, rows: applyMapping(rows, items) });
      if (!added.ok || !saveMarket(added.data)) {
        setState("idle");
        setProblem(added.ok ? W.MARKET_NOT_SAVED : added.message);
        return;
      }
      setState("added");
    });
    if (!gated.sent) setProblem(LIVE_TICK_NEEDED);
  }

  return (
    <section className="card flex flex-col items-start gap-3" aria-label={W.MARKET_TITLE}>
      {state === "added" ? (
        <p role="status">
          {W.MARKET_ADDED}{" "}
          <Link href="/v2/market" prefetch={false} className="link" ref={focusIfLost}>
            {W.MARKET_SEE}
          </Link>
        </p>
      ) : (
        <>
          <p className="muted small">{W.MARKET_ADD_SENDS}</p>
          <button type="button" className="btn btn-secondary" aria-disabled={state === "busy"} onClick={add}>
            {state === "busy" ? W.MARKET_ADDING : W.MARKET_ADD}
          </button>
        </>
      )}
      <AccessBox source="check" />
      {problem && (
        <p role="alert" className="callout callout-error">
          {problem}
        </p>
      )}
    </section>
  );
}
