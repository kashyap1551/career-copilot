import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { marketEnabled } from "@/lib/v2/market/config";
import { buildDemoMarket } from "@/lib/v2/market/demo/build";
import * as W from "@/lib/v2/market/wording";
import BackLink from "@/app/BackLink";
import MarketDashboard, { adName } from "../MarketDashboard";
import PlanView from "../PlanView";

export const metadata: Metadata = { title: `${W.MARKET_TITLE} demo · Career Co-pilot` };

// CR-87: the market view on invented data: an invented CV and 8 invented ads through the check's own code. No AI, no request from the page, nothing saved. Behind the same switches as the real one.
async function Demo() {
  await connection();
  if (!marketEnabled()) notFound();
  const { cvLines, ads, plans } = await buildDemoMarket();
  return (
    <div className="page flex flex-col gap-4">
      <BackLink />
      <h1 className="title">{W.MARKET_TITLE}</h1>
      <p className="callout callout-warn">{W.MARKET_DEMO_NOTE}</p>
      <details className="card">
        <summary className="cursor-pointer font-medium">{W.MARKET_DEMO_CV}</summary>
        <ul className="small pt-2">
          {cvLines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </details>
      <MarketDashboard ads={ads} />
      <section aria-labelledby="market-ads" className="card flex flex-col gap-3">
        <h2 id="market-ads" className="section-title">
          {W.MARKET_DEMO_ADS_TITLE}
        </h2>
        {ads.map((ad) => (
          <details key={ad.id} className="border-t border-[var(--border-subtle)] pt-3">
            <summary className="cursor-pointer py-1 font-medium">{adName(ad)}</summary>
            <div className="pt-2">{plans[ad.id] ? <PlanView plan={plans[ad.id]} label={W.MARKET_ADVICE_DEMO} /> : <p className="muted small">{W.MARKET_NO_GAPS}</p>}</div>
          </details>
        ))}
      </section>
    </div>
  );
}

export default function MarketDemoPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <Demo />
      </Suspense>
    </main>
  );
}
