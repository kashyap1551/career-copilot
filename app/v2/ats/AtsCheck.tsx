"use client";

// CR-89: choose a PDF, see what software reads out of it and seven checks. Everything happens here in the browser: the file is read into memory, never sent, never saved; leaving the page drops it.

import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import { MAX_CV_FILE_BYTES } from "@/lib/cv/limits";
import { LABEL_BACK_TO_APP } from "@/lib/privacy/messages";
import { checkPdf } from "@/lib/v2/ats/check";
import { AtsFileError, readPdf } from "@/lib/v2/ats/read";
import type { AtsReport } from "@/lib/v2/ats/types";
import { CHECK_UNREACHABLE } from "@/lib/cv/checkWording";
import * as W from "@/lib/v2/ats/wording";
import AtsReportView from "./AtsReportView";
import RepairCard, { type Before } from "./RepairCard";

export default function AtsCheck() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [report, setReport] = useState<AtsReport | null>(null);
  const latest = useRef(0); // a slower earlier file never writes over a later one
  // CR-133: the last file that was read, kept in this page only (never stored), to say what changed with the next one
  const [before, setBefore] = useState<Before | null>(null);
  const last = useRef<Before | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // the same file can be chosen again after it was fixed
    if (!file) return;
    const mine = ++latest.current;
    setFileName(file.name);
    setReport(null);
    setProblem(null);
    setReading(false);
    if (!file.name.toLowerCase().endsWith(".pdf")) return setProblem(W.NOT_A_PDF);
    if (file.size > MAX_CV_FILE_BYTES) return setProblem(W.FILE_TOO_BIG);
    setReading(true);
    try {
      const found = checkPdf(await readPdf(new Uint8Array(await file.arrayBuffer())));
      if (latest.current === mine) {
        setBefore(last.current);
        last.current = { file: file.name, report: found };
        setReport(found);
      }
    } catch (error) {
      // nothing from the file is logged: only which of the two sentences is shown
      // CR-132 (finding F56): without a connection the reader itself cannot load
      if (latest.current === mine) setProblem(error instanceof AtsFileError && error.problem === "too-long" ? W.FILE_TOO_LONG : navigator.onLine === false ? CHECK_UNREACHABLE : W.FILE_UNREADABLE);
    } finally {
      if (latest.current === mine) setReading(false);
    }
  }

  return (
    <div className="page flex flex-col gap-4">
      {/* CR-108 (F1): this page has no top bar; a way back to the app, in the privacy page's own words */}
      <Link href="/v2" prefetch={false} className="link inline-flex min-h-11 items-center self-start">
        {LABEL_BACK_TO_APP}
      </Link>
      <h1 className="title">{W.ATS_TITLE}</h1>
      <section className="card flex flex-col gap-3">
        <p>{W.ATS_INTRO}</p>
        <p className="muted small">{W.ATS_PRIVATE}</p>
        <div className="flex flex-wrap items-center gap-3">
          <input id="ats-file" type="file" accept=".pdf,application/pdf" onChange={onFile} className="peer sr-only" />
          <label htmlFor="ats-file" className="btn btn-secondary cursor-pointer peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent)]">
            {W.ATS_CHOOSE}
          </label>
          <span className="muted small min-w-0 break-all">{fileName ?? W.ATS_NO_FILE}</span>
        </div>
        <p className="muted small">{W.ATS_LIMITS}</p>
        {reading && (
          <p role="status" className="muted small">
            {W.ATS_READING}
          </p>
        )}
        {problem && (
          <p role="alert" className="callout callout-error">
            {problem}
          </p>
        )}
      </section>

      {report && <RepairCard report={report} before={before} />}
      {report && <AtsReportView report={report} />}
    </div>
  );
}
