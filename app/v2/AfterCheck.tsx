"use client";

// CR-101: advice for the gaps and interview prep under the result of ONE checked ad, each with its own switch and neither needing the Market view (with the Market view on they are asked in it instead). The requests, the checks by code and the
// instructions are the Market view's own (/api/v2/market/gap, /api/v2/interview). What comes back is held in this component only: nothing is saved, in the browser or anywhere else.

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import AccessBox from "../AccessBox";
import { forgetConsent, getConsentServerSnapshot, getConsentSnapshot, giveConsent, sendIfAcknowledged, subscribeConsent } from "../consent";
import { LINK_PRIVACY } from "@/lib/privacy/messages";
import { AFTER_GAPS_TITLE, AFTER_NOT_SAVED } from "@/lib/v2/afterCheckWording";
import { ATS_TITLE } from "@/lib/v2/ats/wording";
import { interviewTargets } from "@/lib/v2/interview/plan";
import * as IW from "@/lib/v2/interview/wording";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import { LIVE_AFTER_TICK_LEADIN, LIVE_ATS_NEW_TAB, LIVE_TICK, LIVE_TICK_NEEDED } from "@/lib/v2/live/wording";
import { gapTargets } from "@/lib/v2/market/gap";
import type { MarketInterview, MarketPlan } from "@/lib/v2/market/saved";
import { rowsOfReport } from "@/lib/v2/market/types";
import * as W from "@/lib/v2/market/wording";
import { askMarket } from "./market/askMarket";
import { focusIfLost } from "./market/focusIfLost";
import InterviewView from "./market/InterviewView";
import { useSwitches } from "./market/MarketSwitch";
import PlanView from "./market/PlanView";
import { withCheckLines, withCheckPoints } from "@/lib/v2/live/proofFallback";

type Which = "gap" | "interview";

export default function AfterCheck({ report, lines }: { report: LiveReport; lines: string[] }) {
  const on = useSwitches();
  // with the Market view on, advice and questions are asked there, from the ads saved in it; under a result they are only for the check without the Market view
  const gaps = on.gaps && !on.market;
  const interview = on.interview && !on.market;
  const ats = on.ats;
  const acknowledged = useSyncExternalStore(subscribeConsent, getConsentSnapshot, getConsentServerSnapshot);
  const [busy, setBusy] = useState<Which | null>(null);
  const [asked, setAsked] = useState<Which | null>(null); // the button pressed last: the access code box and a failure appear beside it
  const [problem, setProblem] = useState<{ at: Which; message: string } | null>(null);
  const [plan, setPlan] = useState<MarketPlan | null>(null);
  const [prep, setPrep] = useState<MarketInterview | null>(null);
  const tickBox = useRef<HTMLInputElement>(null); // CR-108 (F3): a missing tick takes the focus here
  const [arrived, setArrived] = useState<Which | null>(null); // what has just come: the keyboard goes to its heading

  const tickMissing = !acknowledged && problem?.message === LIVE_TICK_NEEDED; // CR-108 (F3): the refusal is about this box
  const rows = rowsOfReport(report);
  const gapRows = gapTargets(rows);
  const askRows = interviewTargets(rows);
  if (!gaps && !interview && !ats) return null;

  async function request<T>(at: Which, body: object, keep: (got: T) => void, unusable?: (got: T) => string | null) {
    if (busy !== null) return;
    setAsked(at);
    const gated = await sendIfAcknowledged(async () => {
      setBusy(at);
      setProblem(null);
      const got = await askMarket<T>(at, body);
      setBusy(null);
      if (!got.ok) {
        if (got.message) setProblem({ at, message: got.message });
        // the access code box opens under the button that was pressed, which can be below the fold: bring it onto the screen, once it is drawn
        else requestAnimationFrame(() => document.getElementById("access-code-check")?.scrollIntoView({ block: "nearest" }));
        return;
      }
      const refused = unusable?.(got.data);
      if (refused) return setProblem({ at, message: refused }); // nothing is shown, so the button stays
      keep(got.data);
      setArrived(at);
    });
    if (!gated.sent) {
      setProblem({ at, message: LIVE_TICK_NEEDED });
      tickBox.current?.focus();
    }
  }

  const advise = () => request<MarketPlan>("gap", { lines, targets: gapRows }, (got) => setPlan({ items: withCheckLines(got.items, report.rows), rejected: got.rejected }));
  const prepare = () =>
    request<MarketInterview>(
      "interview",
      { title: report.title?.slice(0, 300) ?? null, lines, targets: askRows.map((t) => ({ ...t, quote: t.quote.slice(0, 1000), summary: t.summary.slice(0, 1000) })) },
      (got) => setPrep({ items: withCheckPoints(got.items, report.rows), asked: got.asked, dropped: got.dropped, rejected: got.rejected }),
      (got) => (got.items.length === 0 ? IW.INTERVIEW_NONE : null),
    );

  const after = (at: Which) => (
    <>
      {problem?.at === at && (
        <p id={`after-problem-${at}`} role="alert" className="callout callout-error">
          {problem.message}
        </p>
      )}
      {asked === at && <AccessBox source="check" />}
    </>
  );

  return (
    <>
      {(gaps || interview) && (
        <div role="group" aria-labelledby="after-tick-leadin" className="card flex flex-col items-start gap-3">
          {/* CR-108 (F5): what this box covers, before the box */}
          <p id="after-tick-leadin" className="small font-medium">
            {LIVE_AFTER_TICK_LEADIN}
          </p>
          <label className="tick-row flex items-center gap-3">
            <input
              ref={tickBox}
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => (e.target.checked ? giveConsent() : forgetConsent())}
              aria-invalid={tickMissing ? true : undefined}
              aria-describedby={tickMissing ? `after-problem-${problem.at}` : undefined}
            />
            <span className="tick-text">{LIVE_TICK}</span>
          </label>
          <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="link small inline-block py-1">
            {LINK_PRIVACY}
          </Link>
          <p className="muted small">{AFTER_NOT_SAVED}</p>
        </div>
      )}
      {gaps && (
        <section aria-labelledby="after-gaps" className="card flex flex-col items-start gap-3">
          <h2 id="after-gaps" className="section-title" tabIndex={-1} ref={arrived === "gap" ? focusIfLost : undefined}>
            {AFTER_GAPS_TITLE}
          </h2>
          {plan ? (
            <PlanView plan={plan} label={W.MARKET_ADVICE_LABEL} />
          ) : gapRows.length === 0 ? (
            <p className="muted small">{W.MARKET_NO_GAPS}</p>
          ) : (
            <>
              <p className="muted small">{W.MARKET_GAP_SENDS}</p>
              <button type="button" className="btn btn-primary" aria-disabled={busy !== null} onClick={advise}>
                {busy === "gap" ? W.MARKET_GAP_BUSY : W.MARKET_GAP_BUTTON}
              </button>
            </>
          )}
          {after("gap")}
        </section>
      )}
      {interview && (
        <section aria-labelledby="after-interview" className="card flex flex-col items-start gap-3">
          <h2 id="after-interview" className="section-title" tabIndex={-1} ref={arrived === "interview" ? focusIfLost : undefined}>
            {IW.INTERVIEW_TITLE}
          </h2>
          {prep ? (
            <InterviewView prep={prep} label={IW.INTERVIEW_LABEL} level="h3" />
          ) : askRows.length === 0 ? (
            <p className="muted small">{IW.INTERVIEW_NOTHING}</p>
          ) : (
            <>
              <p className="muted small">{IW.INTERVIEW_SENDS}</p>
              <button type="button" className="btn btn-primary" aria-disabled={busy !== null} onClick={prepare}>
                {busy === "interview" ? IW.INTERVIEW_BUSY : IW.INTERVIEW_BUTTON}
              </button>
            </>
          )}
          {after("interview")}
        </section>
      )}
      {ats && (
        <p>
          {/* CR-108 (F1): a new tab, so that the result and the advice, which live only on this page, are not lost */}
          <Link href="/v2/ats" target="_blank" rel="noopener noreferrer" prefetch={false} className="link inline-flex min-h-11 items-center gap-1">
            {ATS_TITLE} <span className="muted small">{LIVE_ATS_NEW_TAB}</span>
          </Link>
        </p>
      )}
    </>
  );
}
