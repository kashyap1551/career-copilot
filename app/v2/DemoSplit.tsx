"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import MailtoText from "../MailtoText";
import CvPlanView, { CvPlanOffer, useCvPlan } from "./CvPlanView";
import ResultView from "./ResultView";
import AtsReportView from "./ats/AtsReportView";
import InterviewView from "./market/InterviewView";
import PlanView from "./market/PlanView";
import * as D from "@/lib/v2/demo/wording";
import { DEMO2_BY_HAND, DEMO2_HAS_AFTER } from "@/lib/v2/demo/helpWording";
import { V2_STEPS } from "@/lib/v2/wording";
import { blockerWhyOf } from "@/lib/v2/live/blocker";
import { AFTER_GAPS_TITLE } from "@/lib/v2/afterCheckWording";
import type { AtsReport } from "@/lib/v2/ats/types";
import type { DemoAfter } from "@/lib/v2/demo/after";
import * as IW from "@/lib/v2/interview/wording";
import * as MW from "@/lib/v2/market/wording";
import { levelTone } from "@/lib/v2/live/cards";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import WordsHelp from "./WordsHelp";

// CR-73: the version 2 demo as a split view: the ten checks on the left, the chosen one's whole result on the right, drawn by the live result's own components. Under 1024px the list fills the screen and a
// result is a full-screen panel over it. A click always shows its result where the visitor is looking. Which ad is open is in the address (/demo?ad=3), so Back and a link work; the browser is only told,
// nothing is requested, sent or kept.

const ADDRESS = "demo:address"; // said after the address is changed here, which the browser does not announce
const WIDE = "(min-width: 1024px)";

function onAddress(tell: () => void) {
  window.addEventListener("popstate", tell);
  window.addEventListener(ADDRESS, tell);
  return () => {
    window.removeEventListener("popstate", tell);
    window.removeEventListener(ADDRESS, tell);
  };
}
function onWidth(tell: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
}
function setAddress(how: "pushState" | "replaceState", url: string, pushedHere: boolean) {
  window.history[how](pushedHere ? { demoAd: true } : null, "", url);
  window.dispatchEvent(new Event(ADDRESS));
}

const adIn = (search: string, count: number): number | null => {
  const n = Number(new URLSearchParams(search).get("ad"));
  return Number.isInteger(n) && n >= 1 && n <= count ? n : null;
};

// CR-120: `ats` is the CV file check run in advance on the invented CV as a PDF; `after` is, for each check, its prepared advice and interview prep, or null. Both are data: nothing is asked here. Both are optional, so an older caller shows what it showed before.
// CR-132: `ads` are the made-up ads' own texts, in the order of the checks
export default function DemoSplit({ checks, cv, ats = null, after = [], ads = [] }: { checks: LiveReport[]; cv: string[]; ats?: AtsReport | null; after?: (DemoAfter | null)[]; ads?: string[] }) {
  const search = useSyncExternalStore(onAddress, () => window.location.search, () => "");
  const wide = useSyncExternalStore(onWidth, () => window.matchMedia(WIDE).matches, () => true);
  const named = adIn(search, checks.length);
  const selected = named ?? 1; // beside the list the first result is there from the start
  const panel = !wide && named !== null;
  const plan = useCvPlan(); // CR-141: the plan of the open ad stands in place of its result
  const cvLines = cv.map((text, i) => ({ id: `L${i + 1}`, text }));

  const [seen, setSeen] = useState<number[]>([]); // the ads the visitor has had in front of them since their first click
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const pane = useRef<HTMLElement>(null);
  const heading = useRef<HTMLElement | null>(null);
  const holdHeading = useCallback((h: HTMLElement | null) => {
    heading.current = h;
  }, []);
  const moved = useRef(false); // true once the visitor has chosen or gone back: at page load the focus stays where the browser put it
  const before = useRef<number | null>(null);

  useEffect(() => {
    const goneBack = () => {
      moved.current = true;
    };
    window.addEventListener("popstate", goneBack);
    return () => window.removeEventListener("popstate", goneBack);
  }, []);

  // a result starts at its top and takes the focus; closing the panel gives the focus back to the same row
  useEffect(() => {
    if (pane.current) pane.current.scrollTop = 0; // the panel of a phone scrolls by itself
    // CR-81: beside the list the page scrolls: a result the visitor has scrolled past is brought back to the top of the screen
    // CR-132: on Back the browser puts its old scroll position back after this has run, so the check is made a frame later
    const frame = requestAnimationFrame(() => {
      if (wide && moved.current && pane.current && pane.current.getBoundingClientRect().top < 72) pane.current.scrollIntoView({ block: "start" });
    });
    if (!wide && named === null) {
      if (before.current !== null) rows.current[before.current - 1]?.focus();
    } else if (moved.current || !wide) {
      heading.current?.focus({ preventScroll: true });
    }
    before.current = named;
    return () => cancelAnimationFrame(frame);
  }, [named, wide]);

  function open(n: number) {
    plan.drop();
    moved.current = true;
    setSeen((s) => [...new Set([...s, ...(wide ? [selected] : []), n])]);
    if (n === named) {
      // CR-86: the open ad again changes no address, so the effect above does not run: its result is brought back to the top here
      if (wide && pane.current && pane.current.getBoundingClientRect().top < 72) pane.current.scrollIntoView({ block: "start" });
      heading.current?.focus({ preventScroll: true });
    } else if (wide && n === selected) setAddress("replaceState", `?ad=${n}`, false); // already shown: the address only, no extra step back
    else setAddress("pushState", `?ad=${n}`, true);
  }

  // the panel's button and Escape do what Back does; a link that opened the panel has no step to go back to here
  const close = useCallback(() => {
    if (window.history.state?.demoAd) window.history.back();
    else setAddress("replaceState", window.location.pathname, false);
  }, []);
  useEffect(() => {
    if (!panel) return;
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [panel, close]);

  function onArrows(e: KeyboardEvent) {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    const at = rows.current.indexOf(document.activeElement as HTMLButtonElement);
    if (step === 0 || at < 0) return;
    e.preventDefault();
    rows.current[at + step]?.focus();
  }

  return (
    <main className="demo-split">
      <div className="demo-head">
        <h1 className="demo-title">{D.DEMO2_TITLE}</h1>
        <p className="muted small">{D.DEMO2_PREPARED}</p>
        {seen.length < 2 && (
          <ol className="demo-guide" aria-label={D.DEMO2_GUIDE_NAME}>
            {D.DEMO2_GUIDE.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        )}
      </div>
      <div className="demo-panes">
        <div className="demo-side">
          <details className="demo-cv">
            <summary>{D.DEMO2_CV}</summary>
            <ul>
              {cv.map((line, i) => (
                <li key={line}>
                  <span className="muted">L{i + 1}:</span> {line}
                </li>
              ))}
            </ul>
          </details>
          <WordsHelp />
          {/* CR-133: the check on the invented CV stands under the ten ads; this, above them, leads there */}
          {ats && (
            <button type="button" className="link min-h-11 self-start text-left" onClick={() => document.getElementById("demo-ats-title")?.scrollIntoView({ block: "start" })}>
              {D.DEMO2_ATS_TITLE}
            </button>
          )}
          <h2 className="sr-only">{D.DEMO2_LIST}</h2>
          <ul className="demo-list" onKeyDown={onArrows}>
            {checks.map((c, i) => (
              <li key={c.company}>
                <button
                  type="button"
                  ref={(b) => {
                    rows.current[i] = b;
                  }}
                  className="demo-row"
                  aria-current={i + 1 === selected && (wide || named !== null) ? "true" : undefined}
                  onClick={() => open(i + 1)}
                >
                  <span className="demo-row-job">{c.title}</span>
                  <span className="muted small">{c.company}</span>
                  <span className="pill" data-tone={levelTone(c.verdict.level)}>
                    {c.verdict.level}
                  </span>
                  <span className="small">{D.DEMO2_LINE(c.verdict)}</span>
                  {after[i] && <span className="small muted">{DEMO2_HAS_AFTER}</span>}
                  {/* CR-120: why two ads with the same count can have different labels */}
                  {blockerWhyOf(c) && (
                    <span className="small muted" data-testid="demo-row-why">
                      {blockerWhyOf(c)}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {/* CR-132 (finding F46): who wrote the readings */}
          <p className="muted small">{DEMO2_BY_HAND}</p>
        </div>
        <section ref={pane} className="demo-result app-main" aria-label={D.DEMO2_RESULT} data-open={panel} role={panel ? "dialog" : undefined} aria-modal={panel || undefined}>
          {/* CR-141: with the plan open its own "Back to the result" is the one way back */}
          {!plan.open && (
            <button type="button" className="btn btn-secondary demo-back" onClick={close}>
              {D.DEMO2_BACK}
            </button>
          )}
          <div key={selected} className="demo-fade">
            {plan.open && <CvPlanView report={checks[selected - 1]} lines={cvLines} ad={ads[selected - 1]} onBack={plan.hide} level={2} />}
            <div className="contents" hidden={plan.open}>
              <ResultView report={checks[selected - 1]} headingLevel={2} headlineRef={holdHeading} demo ad={ads[selected - 1]} cvLines={cvLines} />
              {after[selected - 1] && (
                <div className="flex flex-col gap-4" data-testid="demo-after">
                  <p className="muted small">{D.DEMO2_AFTER_NOTE}</p>
                  <section aria-labelledby="demo-after-gaps" className="card flex flex-col items-start gap-3">
                    <h2 id="demo-after-gaps" className="section-title">
                      {AFTER_GAPS_TITLE}
                    </h2>
                    <PlanView plan={after[selected - 1]!.plan} label={MW.MARKET_ADVICE_LABEL} />
                  </section>
                  <section aria-labelledby="demo-after-interview" className="card flex flex-col items-start gap-3">
                    <h2 id="demo-after-interview" className="section-title">
                      {IW.INTERVIEW_TITLE}
                    </h2>
                    <InterviewView prep={after[selected - 1]!.prep} label={IW.INTERVIEW_LABEL} level="h3" />
                  </section>
                </div>
              )}
              <div className="card demo-own">
                <Link href="/" prefetch={false} className="btn btn-primary">
                  {D.DEMO2_OWN}
                </Link>
                {/* CR-141: after the way to one's own CV, so that the keyboard's way from the headline to it stays clear */}
                <CvPlanOffer onOpen={plan.show} />
                <p className="muted small">
                  <MailtoText text={D.DEMO2_ACCESS} />
                </p>
              </div>
              {/* CR-132 (finding F45): the ad that was checked, in its own words; last, so it stands in no one's way on the keyboard */}
              {ads[selected - 1] && (
                <details className="from-cv">
                  <summary>{V2_STEPS[1]}</summary>
                  <p className="whitespace-pre-line small">{ads[selected - 1]}</p>
                </details>
              )}
            </div>
          </div>
        </section>
      </div>
      {/* CR-120: the CV file check, run in advance on the invented CV as a PDF (no AI) */}
      {ats && (
        <section aria-labelledby="demo-ats-title" className="demo-ats flex max-w-2xl flex-col gap-3" data-testid="demo-ats">
          <h2 id="demo-ats-title" className="section-title">
            {D.DEMO2_ATS_TITLE}
          </h2>
          <p className="muted small">{D.DEMO2_ATS_NOTE}</p>
          <AtsReportView report={ats} level="h3" announce={false} />
        </section>
      )}
    </main>
  );
}
