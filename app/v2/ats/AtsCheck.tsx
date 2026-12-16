"use client";

// CR-89: choose a PDF, see what software reads out of it and seven checks. Everything happens here in the browser: the file is read into memory, never sent, never saved; leaving the page drops it.

import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import { MAX_CV_FILE_BYTES } from "@/lib/cv/limits";
import { LABEL_BACK_TO_APP } from "@/lib/privacy/messages";
import { checkPdf } from "@/lib/v2/ats/check";
import { AtsFileError, readPdf } from "@/lib/v2/ats/read";
import type { AtsReport, Status } from "@/lib/v2/ats/types";
import * as W from "@/lib/v2/ats/wording";
import ToneIcon from "../../ToneIcon";
import type { Tone } from "../../tone";

// the drawing beside the word, and the pill's colour (app/globals.css). Colour is never the only sign: the word says it.
const TONE: Record<Status, Tone> = { pass: "good", look: "part", problem: "gap", skipped: "unsure" };
const PILL: Record<Status, string | undefined> = { pass: "met", look: "partly", problem: "missing", skipped: undefined };

export default function AtsCheck() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [report, setReport] = useState<AtsReport | null>(null);
  const latest = useRef(0); // a slower earlier file never writes over a later one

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
      if (latest.current === mine) setReport(found);
    } catch (error) {
      // nothing from the file is logged: only which of the two sentences is shown
      if (latest.current === mine) setProblem(error instanceof AtsFileError && error.problem === "too-long" ? W.FILE_TOO_LONG : W.FILE_UNREADABLE);
    } finally {
      if (latest.current === mine) setReading(false);
    }
  }

  const count = (status: Status) => report?.checks.filter((c) => c.status === status).length ?? 0;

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

      {report && (
        <>
          <section aria-labelledby="ats-checks" className="card flex flex-col gap-3">
            <h2 id="ats-checks" className="section-title">
              {W.ATS_CHECKS_TITLE}
            </h2>
            <p role="status" className="font-medium">
              {W.ATS_COUNTS(count("pass"), count("look"), count("problem"))}
            </p>
            <ul className="flex flex-col gap-3" data-testid="ats-checks">
              {report.checks.map((c) => (
                <li key={c.id} data-check={c.id} data-status={c.status} className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{W.ATS_CHECK_TITLE[c.id]}</h3>
                    <span className="pill gap-1" data-tone={PILL[c.status]}>
                      <ToneIcon tone={TONE[c.status]} />
                      {W.ATS_STATUS[c.status]}
                    </span>
                  </div>
                  <p>{c.said}</p>
                  {/* not printed twice: the name's sentence already says the name, and a passed link is in the contact details */}
                  {c.found.length > 0 && c.id !== "name" && !(c.id === "links" && c.status === "pass") && (
                    <ul className="small muted break-all">
                      {c.found.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  )}
                  {c.fix && (
                    <p className="small">
                      <strong>{W.ATS_FIX}:</strong> {c.fix}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="ats-sees" className="card flex flex-col gap-3">
            <h2 id="ats-sees" className="section-title">
              {W.ATS_SEES_TITLE}
            </h2>
            {report.text ? (
              <>
                <p className="muted small">{W.ATS_SEES_NOTE}</p>
                <pre data-testid="ats-text" className="small whitespace-pre-wrap break-words">
                  {report.text}
                </pre>
              </>
            ) : (
              <p>{W.ATS_SEES_NOTHING}</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
