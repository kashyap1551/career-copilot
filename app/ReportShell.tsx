"use client";

import { useId, useState } from "react";
import {
  citeText,
  HIDE_FULL_REPORT,
  mustsMetLine,
  SEE_FULL_REPORT,
  SUMMARY_MET,
  SUMMARY_MISSING,
  SUMMARY_NONE_MET,
  SUMMARY_NONE_MISSING,
  SUMMARY_PARTLY,
  SUMMARY_TITLE,
} from "@/lib/shell/launchWording";
import BundleOffer from "./BundleOffer";
import type { ReportViewData } from "./ReportView";
import { couldNotJudgeCounts } from "./reportText";
import { topPicks, type SummaryPick } from "./summary";
import { toneOfLabel } from "./tone";
import ToneIcon from "./ToneIcon";

// CR-31 A: the short report. First a small card (the fit label, the must-have count, the top met and missing requirements), then "See full report",
// which shows the full report exactly as it was: it is whatever the page hands in as `children`. CR-32: "See full report" and the page's interview pack
// button (`main`, its notice above, the place where the pack opens below) are the two main buttons; the bundle button is quieter, under them. The full report is drawn the first time it is asked
// for and only hidden after that, so a check that is running or bullets already written are not lost by closing it. A new ad reading (`resetOn`)
// starts closed again. Display only: nothing here judges or sends.

function Picks({ title, none, picks, source }: { title: string; none: string; picks: SummaryPick[]; source: "cv" | "list" }) {
  return (
    <div className="stack">
      <h3 className="font-semibold">{title}</h3>
      {picks.length === 0 ? (
        <p className="muted small">{none}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {picks.map((p, i) => {
            const cite = citeText(p.lines, source);
            const note = p.state === "partly" ? [SUMMARY_PARTLY, cite].filter(Boolean).join(", ") : cite;
            return (
              <li key={i} className="summary-pick">
                <p>&ldquo;{p.quote}&rdquo;</p>
                {note && <p className="muted small">{note}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function SummaryCard({ title, report, source, people }: { title: string; report: ReportViewData; source: "cv" | "list"; people?: React.ReactNode }) {
  const headingId = useId();
  const top = topPicks(report.picks ?? []);
  const unjudged = couldNotJudgeCounts(report.couldNotJudge?.musts ?? 0, report.couldNotJudge?.nices ?? 0);
  const tone = toneOfLabel(report.fitLabel);
  return (
    <section aria-labelledby={headingId} className="card summary-card flex flex-col gap-4">
      <div className="stack">
        <h2 id={headingId} className="section-title">
          {SUMMARY_TITLE}
        </h2>
        <p>{title}</p>
        <p className="font-semibold">
          Fit:{" "}
          <span className={`chip tone-${tone}`}>
            <ToneIcon tone={tone} />
            {report.fitLabel}
          </span>
        </p>
        <p>{mustsMetLine(report.counts.mustsMet, report.counts.mustsTotal)}</p>
        {report.namedReason && <p className="small">{report.namedReason}</p>}
        {unjudged && <p className="muted small">{unjudged}</p>}
      </div>
      <Picks title={SUMMARY_MET} none={SUMMARY_NONE_MET} picks={top.met} source={source} />
      <Picks title={SUMMARY_MISSING} none={SUMMARY_NONE_MISSING} picks={top.missing} source={source} />
      {people}
    </section>
  );
}

export default function ReportShell({
  title,
  report,
  source,
  resetOn,
  people,
  notice,
  main,
  panel,
  after,
  children,
}: {
  title: string;
  report: ReportViewData;
  source: "cv" | "list";
  resetOn: object; // the ad reading on screen: another one starts closed
  people?: React.ReactNode; // CR-36: at the foot of the short report, the LinkedIn link (off in the demo)
  notice?: React.ReactNode; // above the two main buttons (what the second one sends)
  main?: React.ReactNode; // the second main button
  panel?: React.ReactNode; // under the buttons: where the second button's result opens
  after?: React.ReactNode; // between the buttons and the full report (the page's save button)
  children: React.ReactNode; // the full report
}) {
  const fullId = useId();
  const [view, setView] = useState({ of: resetOn, open: false, drawn: false, reading: 0 });
  // a new reading: start closed, the bundle's note too (React's "adjust state while drawing")
  if (view.of !== resetOn) setView({ of: resetOn, open: false, drawn: false, reading: view.reading + 1 });
  const { open, drawn } = view.of === resetOn ? view : { open: false, drawn: false };

  return (
    <>
      <div className="summary-zone">
        <SummaryCard title={title} report={report} source={source} people={people} />
        {notice}
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-primary" aria-expanded={open} aria-controls={fullId} onClick={() => setView({ of: resetOn, open: !open, drawn: true, reading: view.reading })}>
            {open ? HIDE_FULL_REPORT : SEE_FULL_REPORT}
          </button>
          {main}
        </div>
        <BundleOffer key={view.reading} />
        {panel}
        {after}
      </div>
      <div id={fullId} className="report-full" hidden={!open}>
        {drawn && children}
      </div>
    </>
  );
}
