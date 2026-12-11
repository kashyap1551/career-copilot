"use client";

// CR-87: the market view of the ads this browser has saved. The figures are counted here, by code. The only request is the advice for one ad's gaps, after the tick, when its button is pressed.

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import AccessBox from "../../AccessBox";
import { forgetConsent, getConsentServerSnapshot, getConsentSnapshot, giveConsent, sendIfAcknowledged, subscribeConsent } from "../../consent";
import { LINK_PRIVACY } from "@/lib/privacy/messages";
import { LIVE_TICK, LIVE_TICK_NEEDED } from "@/lib/v2/live/wording";
import { gapTargets } from "@/lib/v2/market/gap";
import { addNote, parseMarket, removeAd, setPlan, type MarketData, type MarketPlan } from "@/lib/v2/market/saved";
import type { MarketAd } from "@/lib/v2/market/types";
import * as W from "@/lib/v2/market/wording";
import { askMarket } from "./askMarket";
import { forgetMarket, marketServerSnapshot, marketSnapshot, marketWipes, saveMarket, subscribeMarket } from "./browserStore";
import MarketDashboard, { adName } from "./MarketDashboard";
import PlanView from "./PlanView";
import WrongNote from "./WrongNote";

export default function MarketView() {
  const raw = useSyncExternalStore(subscribeMarket, marketSnapshot, marketServerSnapshot);
  const { data, unreadable } = useMemo(() => parseMarket(raw ?? null), [raw]);
  const acknowledged = useSyncExternalStore(subscribeConsent, getConsentSnapshot, getConsentServerSnapshot);
  const [busy, setBusy] = useState<string | null>(null);
  const [asked, setAsked] = useState<string | null>(null); // the ad whose button was pressed last: the access code box opens there
  const [problem, setProblem] = useState<{ ad: string; message: string } | null>(null);
  const [clearing, setClearing] = useState(false);

  // every change starts from what is saved NOW, not from what was on screen when a request left
  function change(next: (now: MarketData) => MarketData): boolean {
    const now = parseMarket(marketSnapshot()).data;
    return now ? saveMarket(next(now)) : false;
  }

  async function advise(ad: MarketAd, cvLines: string[]) {
    setAsked(ad.id);
    const gated = await sendIfAcknowledged(async () => {
      setBusy(ad.id);
      setProblem(null);
      const wipes = marketWipes();
      const got = await askMarket<MarketPlan>("gap", { lines: cvLines, targets: gapTargets(ad.rows) });
      setBusy(null);
      if (wipes !== marketWipes()) return; // cleared while it was asked
      if (!got.ok) {
        if (got.message) setProblem({ ad: ad.id, message: got.message });
        return;
      }
      if (!change((now) => (now.ads.some((a) => a.id === ad.id) ? setPlan(now, ad.id, { items: got.data.items, rejected: got.data.rejected }) : now))) setProblem({ ad: ad.id, message: W.MARKET_NOT_SAVED });
    });
    if (!gated.sent) setProblem({ ad: ad.id, message: LIVE_TICK_NEEDED });
  }

  const note = (about: string, text: string) => change((now) => addNote(now, about, text, new Date().toISOString()));
  const ads = data?.ads ?? [];

  return (
    <div className="page flex flex-col gap-4">
      <h1 className="title">{W.MARKET_TITLE}</h1>
      <p>{W.MARKET_PRIVATE}</p>
      {raw === undefined ? null : unreadable ? (
        <div className="card flex flex-col items-start gap-3">
          <p role="alert" className="callout callout-error">
            {W.MARKET_UNREADABLE}
          </p>
          <button type="button" className="btn btn-secondary" onClick={forgetMarket}>
            {W.MARKET_CLEAR}
          </button>
        </div>
      ) : !data || ads.length === 0 ? (
        <div className="card flex flex-col items-start gap-3">
          <p>{W.MARKET_EMPTY}</p>
          <Link href="/" className="btn btn-primary">
            {W.MARKET_CHECK_AD}
          </Link>
        </div>
      ) : (
        <>
          <p className="muted small">{W.MARKET_INTRO(ads.length)}</p>
          <MarketDashboard ads={ads} />

          <section aria-labelledby="market-ads" className="card flex flex-col gap-3">
            <h2 id="market-ads" className="section-title">
              {W.MARKET_ADS_TITLE}
            </h2>
            <p className="muted small">{W.MARKET_GAP_SENDS}</p>
            <label className="tick-row flex items-center gap-3">
              <input type="checkbox" checked={acknowledged} onChange={(e) => (e.target.checked ? giveConsent() : forgetConsent())} />
              {LIVE_TICK}
            </label>
            <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="link small inline-block py-1">
              {LINK_PRIVACY}
            </Link>
            {ads.map((ad) => {
              const plan = data.plans[ad.id];
              return (
                <details key={ad.id} className="border-t border-[var(--border-subtle)] pt-3">
                  <summary className="cursor-pointer py-1 font-medium">{adName(ad)}</summary>
                  <div className="flex flex-col items-start gap-3 pt-2">
                    {plan ? (
                      <PlanView plan={plan} label={W.MARKET_ADVICE_LABEL} under={(id) => <WrongNote about={`${ad.id} ${id}`} notes={data.notes} onSave={note} />} />
                    ) : gapTargets(ad.rows).length === 0 ? (
                      <p className="muted small">{W.MARKET_NO_GAPS}</p>
                    ) : (
                      <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => advise(ad, data.cvLines)}>
                        {busy === ad.id ? W.MARKET_GAP_BUSY : W.MARKET_GAP_BUTTON}
                      </button>
                    )}
                    {problem?.ad === ad.id && (
                      <p role="alert" className="callout callout-error">
                        {problem.message}
                      </p>
                    )}
                    {asked === ad.id && <AccessBox source="check" />}
                    <WrongNote about={ad.id} notes={data.notes} onSave={note} />
                    <button type="button" className="link small py-2" onClick={() => change((now) => removeAd(now, ad.id))}>
                      {W.MARKET_REMOVE}
                    </button>
                  </div>
                </details>
              );
            })}
          </section>

          {!clearing ? (
            <div>
              <button type="button" className="btn btn-secondary" onClick={() => setClearing(true)}>
                {W.MARKET_CLEAR}
              </button>
            </div>
          ) : (
            <div className="card flex flex-col gap-3">
              <p>{W.MARKET_CLEAR_ASK}</p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setClearing(false);
                    forgetMarket();
                  }}
                >
                  {W.MARKET_CLEAR_YES}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setClearing(false)}>
                  {W.MARKET_CLEAR_NO}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
