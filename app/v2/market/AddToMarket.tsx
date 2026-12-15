"use client";

// CR-87: "Add to Market view", under the result of a check. CR-100: it only saves; no request is made.

import Link from "next/link";
import { useState } from "react";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import { addAd, parseMarket } from "@/lib/v2/market/saved";
import { rowsOfReport, type MarketAd } from "@/lib/v2/market/types";
import * as W from "@/lib/v2/market/wording";
import { focusIfLost } from "./focusIfLost";
import { marketSnapshot, saveMarket } from "./browserStore";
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

  // CR-100: adding sends nothing. The ad is saved with the check's result in this browser; the AI groups the skills of all saved ads together, when the button of Market view is pressed.
  function add() {
    if (state === "busy") return;
    setProblem(null);
    const ad: MarketAd = { id: `job-${Date.now().toString(36)}`, title: report.title, company: report.company, checkedAt: new Date().toISOString(), rows: rowsOfReport(report) };
    const added = withAd(ad);
    if (!added.ok || !saveMarket(added.data)) return setProblem(added.ok ? W.MARKET_NOT_SAVED : added.message);
    setState("added");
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
      {problem && (
        <p role="alert" className="callout callout-error">
          {problem}
        </p>
      )}
    </section>
  );
}
