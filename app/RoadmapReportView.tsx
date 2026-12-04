"use client";

import { useId, useState } from "react";
import { REPORT_BUTTON_CLOSE, REPORT_BUTTON_OPEN, REPORT_COPIED, REPORT_COPY, REPORT_COPY_FAILED } from "@/lib/saved/messages";
import { copyReport, reportAsText, shownCopyStatus, type CopyRecord, type CopyStatus, type ReportOutcome, type RoadmapReport } from "./roadmapReport";

// Step 8.1 (docs/PLAN-8.1.md sections 1 and 5): the roadmap report, drawn. The shell keeps the open or closed state and the record of the
// last copy attempt; the open body is a pure component. Every sentence comes from lib/saved/messages.ts or from the report's own lines;
// nothing is written here. The ONLY place the browser's clipboard is named is the function `onCopy` below, which a click calls: nothing
// is copied while drawing, nothing is downloaded, nothing is sent. Hiding the report resets the copy record.

export type { CopyStatus } from "./roadmapReport";

// CR-9: the ST-8 look (the shared classes and colour tokens of app/globals.css, so light and dark follow the page from its first drawing).
const quiet = "muted small";
const button = "btn btn-secondary";
const row = "border-t border-[var(--line-soft)] pt-3";
const subRow = `-mt-2 pl-4 ${quiet}`; // belongs to the line above it

// The open report: the title, one list of lines (a sub line is marked and indented), the copy button, and, after a copy, its status.
export function RoadmapReportOpen({ report, copyStatus, onCopy, id }: { report: RoadmapReport; copyStatus: CopyStatus; onCopy: () => void; id?: string }) {
  return (
    <section id={id} aria-label={report.title} className="card stack">
      <h2 className="section-title">{report.title}</h2>
      <ul className="flex flex-col gap-3">
        {report.lines.map((line, i) => (
          <li key={`${i}-${line.text}`} data-sub={line.sub ? "true" : undefined} className={line.sub ? subRow : row}>
            {line.text}
          </li>
        ))}
      </ul>
      {/* the status line is always there, empty until a copy, so that a screen reader hears it appear */}
      <div className="items-center gap-3 flex flex-wrap">
        <button className={button} onClick={onCopy}>
          {REPORT_COPY}
        </button>
        <p role="status" className={quiet}>
          {copyStatus === "copied" ? REPORT_COPIED : copyStatus === "failed" ? REPORT_COPY_FAILED : null}
        </p>
      </div>
    </section>
  );
}

// The shell the page mounts only while a report exists, so a report that goes away and comes back starts closed.
export default function RoadmapReportView({ outcome }: { outcome: ReportOutcome }) {
  const [open, setOpen] = useState(false);
  const [record, setRecord] = useState<CopyRecord | null>(null);
  const id = useId();

  if (outcome.kind === "none") {
    return null;
  }
  if (outcome.kind === "failed") {
    return <p className={quiet}>{outcome.line}</p>;
  }

  const report = outcome.report;
  const text = reportAsText(report);

  // The click handler: the only place the clipboard is written. It never throws: copyReport answers "failed" for a refusal or a
  // missing browser feature, and the answer is kept with the text it described.
  async function onCopy() {
    const status = await copyReport(text, (t) => navigator.clipboard.writeText(t));
    setRecord({ status, text });
  }

  return (
    <div className="flex flex-col gap-2">
      <div>
        <button
          className={button}
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => {
            if (open) setRecord(null); // hiding resets the status
            setOpen(!open);
          }}
        >
          {open ? REPORT_BUTTON_CLOSE : REPORT_BUTTON_OPEN}
        </button>
      </div>
      {open && <RoadmapReportOpen id={id} report={report} copyStatus={shownCopyStatus(record, text)} onCopy={onCopy} />}
    </div>
  );
}
