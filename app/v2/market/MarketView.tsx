"use client";

// CR-87: the market view of the ads this browser has saved. The figures are counted here, by code. The only requests are the advice for one ad's gaps and, with its switch on (CR-90), the interview
// questions for one ad, each after the tick, when its button is pressed.

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import AccessBox from "../../AccessBox";
import BackLink from "../../BackLink";
import { forgetConsent, getConsentServerSnapshot, getConsentSnapshot, giveConsent, sendIfAcknowledged, subscribeConsent } from "../../consent";
import { LINK_PRIVACY } from "@/lib/privacy/messages";
import { interviewTargets } from "@/lib/v2/interview/plan";
import * as IW from "@/lib/v2/interview/wording";
import { LIVE_TICK, LIVE_TICK_NEEDED } from "@/lib/v2/live/wording";
import { gapTargets } from "@/lib/v2/market/gap";
import { skillTable } from "@/lib/v2/market/count";
import { typeReplySchema } from "@/lib/v2/market/typeGroup";
import { addNote, groupBody, moveRow, notGrouped, parseMarket, removeAd, renameGroup, setGrouping, setInterview, setPlan, type MarketData, type MarketInterview, type MarketPlan } from "@/lib/v2/market/saved";
import type { MarketAd } from "@/lib/v2/market/types";
import * as W from "@/lib/v2/market/wording";
import { askMarket } from "./askMarket";
import { forgetMarket, marketServerSnapshot, marketSnapshot, marketWipes, saveMarket, subscribeMarket } from "./browserStore";
import { focusIfLost } from "./focusIfLost";
import InterviewView from "./InterviewView";
import MarketDashboard, { adName } from "./MarketDashboard";
import PlanView from "./PlanView";
import WrongNote from "./WrongNote";

export default function MarketView({ interview = false }: { interview?: boolean }) {
  const raw = useSyncExternalStore(subscribeMarket, marketSnapshot, marketServerSnapshot);
  const { data, unreadable } = useMemo(() => parseMarket(raw ?? null), [raw]);
  const acknowledged = useSyncExternalStore(subscribeConsent, getConsentSnapshot, getConsentServerSnapshot);
  const [busy, setBusy] = useState<string | null>(null);
  const [asked, setAsked] = useState<string | null>(null); // the button pressed last (ad and what): the access code box and a failure appear beside it
  const [problem, setProblem] = useState<{ at: string; message: string } | null>(null);
  const [clearing, setClearing] = useState(false);
  const [prepared, setPrepared] = useState<string | null>(null); // the ad whose questions have just come: the keyboard goes to them
  const [grouped, setGrouped] = useState(false); // the grouping has just come: the keyboard goes to what it says

  // every change starts from what is saved NOW, not from what was on screen when a request left
  function change(next: (now: MarketData) => MarketData): boolean {
    const now = parseMarket(marketSnapshot()).data;
    return now ? saveMarket(next(now)) : false;
  }

  // one request about one saved ad, after the tick; what comes back is saved with the ad, unless it was removed or everything was cleared while it was asked
  async function request<T>(ad: MarketAd, what: "gap" | "interview", body: object, keep: (now: MarketData, got: T) => MarketData, unusable?: (got: T) => string | null) {
    const at = `${ad.id} ${what}`;
    if (busy !== null) return;
    setAsked(at);
    const gated = await sendIfAcknowledged(async () => {
      setBusy(at);
      setProblem(null);
      const wipes = marketWipes();
      const got = await askMarket<T>(what, body);
      setBusy(null);
      if (wipes !== marketWipes()) return; // cleared while it was asked
      if (!got.ok) {
        if (got.message) setProblem({ at, message: got.message });
        // the access code box opens under the button that was pressed, which can be below the fold: bring it onto the screen, once it is drawn
        else requestAnimationFrame(() => document.getElementById("access-code-check")?.scrollIntoView({ block: "nearest" }));
        return;
      }
      const refused = unusable?.(got.data);
      if (refused) return setProblem({ at, message: refused }); // nothing is saved, so the button stays
      if (!change((now) => (now.ads.some((a) => a.id === ad.id) ? keep(now, got.data) : now))) setProblem({ at, message: W.MARKET_NOT_SAVED });
      else if (what === "interview") setPrepared(ad.id);
    });
    if (!gated.sent) setProblem({ at, message: LIVE_TICK_NEEDED });
  }

  // CR-100: ONE request for the skills of all the saved ads, after the tick. What comes back is checked by code on the server and read again here before anything is saved.
  async function group() {
    const at = "group";
    if (busy !== null) return;
    setAsked(at);
    const gated = await sendIfAcknowledged(async () => {
      setBusy(at);
      setProblem(null);
      const wipes = marketWipes();
      const got = await askMarket<unknown>("skills", groupBody(parseMarket(marketSnapshot()).data?.ads ?? []));
      setBusy(null);
      if (wipes !== marketWipes()) return; // cleared while it was asked
      if (!got.ok) {
        if (got.message) setProblem({ at, message: got.message });
        else requestAnimationFrame(() => document.getElementById("access-code-check")?.scrollIntoView({ block: "nearest" }));
        return;
      }
      const reply = typeReplySchema.safeParse(got.data);
      if (!reply.success) return setProblem({ at, message: W.MARKET_UNREACHED });
      if (!change((now) => setGrouping(now, reply.data.items, reply.data.problems, new Date().toISOString()))) setProblem({ at, message: W.MARKET_NOT_SAVED });
      else setGrouped(true);
    });
    if (!gated.sent) setProblem({ at, message: LIVE_TICK_NEEDED });
  }

  const advise = (ad: MarketAd, cvLines: string[]) =>
    request<MarketPlan>(ad, "gap", { lines: cvLines, targets: gapTargets(ad.rows) }, (now, got) => setPlan(now, ad.id, { items: got.items, rejected: got.rejected }));
  const prepare = (ad: MarketAd, cvLines: string[]) =>
    request<MarketInterview>(ad, "interview", { title: ad.title?.slice(0, 300) ?? null, lines: cvLines, targets: interviewTargets(ad.rows).map((t) => ({ ...t, quote: t.quote.slice(0, 1000), summary: t.summary.slice(0, 1000) })) }, (now, got) =>
      setInterview(now, ad.id, { items: got.items, asked: got.asked, dropped: got.dropped, rejected: got.rejected }),
      (got) => (got.items.length === 0 ? IW.INTERVIEW_NONE : null),
    );

  // what happened to a press, beside the button that was pressed
  const after = (at: string) => (
    <>
      {problem?.at === at && (
        <p role="alert" className="callout callout-error">
          {problem.message}
        </p>
      )}
      {asked === at && <AccessBox source="check" />}
    </>
  );

  const note = (about: string, text: string) => change((now) => addNote(now, about, text, new Date().toISOString()));
  const ads = data?.ads ?? [];
  const waiting = data ? notGrouped(data) : [];

  return (
    <div className="page flex flex-col gap-4">
      <BackLink />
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
          {waiting.length > 0 || data.grouping ? (
            <section aria-label={W.MARKET_GROUP_BUTTON} className="card flex flex-col items-start gap-3">
              {data.grouping && (
                <p role="status" tabIndex={-1} ref={grouped ? focusIfLost : undefined}>
                  {W.MARKET_GROUP_DONE(data.grouping.adIds.length, skillTable(ads).length)}
                </p>
              )}
              {data.grouping && W.MARKET_GROUP_LEFT_OUT(data.grouping.problems) && <p className="callout callout-warn small">{W.MARKET_GROUP_LEFT_OUT(data.grouping.problems)}</p>}
              {data.grouping && data.grouping.problems.unknown > 0 && <p className="muted small">{W.MARKET_GROUP_IGNORED(data.grouping.problems.unknown)}</p>}
              {waiting.length > 0 && (
                <>
                  <p className="muted small">
                    {W.MARKET_GROUP_WAITING(waiting.length)} {W.MARKET_GROUP_SENDS}
                  </p>
                  {/* stays enabled while it waits, so that it keeps the keyboard's place */}
                  <button type="button" className="btn btn-primary" aria-disabled={busy !== null} onClick={group}>
                    {busy === "group" ? W.MARKET_GROUP_BUSY : W.MARKET_GROUP_BUTTON}
                  </button>
                </>
              )}
              {after("group")}
            </section>
          ) : null}
          <MarketDashboard
            ads={ads}
            skills={data.grouping !== undefined || waiting.length === 0}
            edit={{
              move: (adId, rowId, skill) => void change((now) => moveRow(now, adId, rowId, skill) ?? now),
              rename: (from, to) => {
                const now = parseMarket(marketSnapshot()).data;
                const next = now && renameGroup(now, from, to);
                return next ? saveMarket(next) : false;
              },
            }}
          />

          <section aria-labelledby="market-ads" className="card flex flex-col gap-3">
            <h2 id="market-ads" className="section-title">
              {W.MARKET_ADS_TITLE}
            </h2>
            <p className="muted small">{W.MARKET_GAP_SENDS}</p>
            <label className="tick-row flex items-center gap-3">
              <input type="checkbox" checked={acknowledged} onChange={(e) => (e.target.checked ? giveConsent() : forgetConsent())} />
              <span className="tick-text">{LIVE_TICK}</span>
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
                        {busy === `${ad.id} gap` ? W.MARKET_GAP_BUSY : W.MARKET_GAP_BUTTON}
                      </button>
                    )}
                    {after(`${ad.id} gap`)}
                    {interview && (
                      <section aria-label={IW.INTERVIEW_TITLE} className="flex w-full flex-col items-start gap-3 border-t border-[var(--border-subtle)] pt-3">
                        <h3 className="font-medium" tabIndex={-1} ref={prepared === ad.id ? focusIfLost : undefined}>
                          {IW.INTERVIEW_TITLE}
                        </h3>
                        {data.interviews?.[ad.id] ? (
                          <InterviewView prep={data.interviews[ad.id]} label={IW.INTERVIEW_LABEL} under={(q) => <WrongNote about={`${ad.id} ${q}`} notes={data.notes} onSave={note} />} />
                        ) : interviewTargets(ad.rows).length === 0 ? (
                          <p className="muted small">{IW.INTERVIEW_NOTHING}</p>
                        ) : (
                          <>
                            <p className="muted small">{IW.INTERVIEW_SENDS}</p>
                            {/* stays enabled while it waits, so that it keeps the keyboard's place */}
                            <button type="button" className="btn btn-primary" aria-disabled={busy !== null} onClick={() => prepare(ad, data.cvLines)}>
                              {busy === `${ad.id} interview` ? IW.INTERVIEW_BUSY : IW.INTERVIEW_BUTTON}
                            </button>
                          </>
                        )}
                        {after(`${ad.id} interview`)}
                      </section>
                    )}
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
              <p>{interview ? IW.INTERVIEW_CLEAR_ASK : W.MARKET_CLEAR_ASK}</p>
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
