"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import AccessBox from "../AccessBox";
import LiveRowView from "./LiveRowView";
import { postJson } from "../accessFetch";
import { readLinkText } from "../linkRead";
import { SavedDeleteAll, SavedStatus } from "../SavedControls";
import { useSaved } from "../useSaved";
import { isJobLink } from "@/lib/joblink/linkUrl";
import { LINK_AD_PLACEHOLDER, LINK_NEEDS_READING, LINK_READ_BUTTON, LINK_READ_PRIVACY, LINK_READING, LINK_TEXT_READ } from "@/lib/joblink/messages";
import { forgetConsent, getConsentServerSnapshot, getConsentSnapshot, giveConsent, sendIfAcknowledged, subscribeConsent } from "../consent";
import { fileToText } from "@/lib/cv/fileToText";
import { MAX_CV_LINES, MAX_LINE_CHARS } from "@/lib/cv/limits";
import { LINK_PRIVACY_NOTICE } from "@/lib/privacy/messages";
import { cvLogicalLines } from "@/lib/v2/cvLines";
import { V2_MAX_AD_CHARS, V2_MAX_CV_CHARS } from "@/lib/v2/live/config";
import { lineChars, V2_CV_FILE_LIMIT } from "@/lib/v2/live/cvFile";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import { V2_BACK, V2_STEPS } from "@/lib/v2/wording";

// CR-54 part C: version 2 in the app, shown only when the switch V2_ENABLED is on (app/v2/page.tsx, app/page.tsx through proxy.ts). Three steps: your CV, the job ad, the result. Nothing is sent
// until "Check my fit", and only after the tick. The check is ONE request (POST /api/v2/check): the server reads the CV, reads the ad, matches; plain code decides what it may and counts the verdict.
// Nothing is saved here. All words are in lib/v2/live/wording.ts (DRAFT until the owner approves them).
// CR-60: "Delete everything saved on this device" is version 1's own control (the same words and confirmation), because with the switch on "/" is this page and version 1's saved profile and ads are
// still in the browser. It also drops the report held here.

class Refused extends Error {
  shown: string | null;
  constructor(shown: string | null) {
    super("not checked");
    this.shown = shown;
  }
}

function Report({ report }: { report: LiveReport }) {
  const v = report.verdict;
  const qualities = report.rows.filter((r) => r.type === "quality");
  const others = report.rows.filter((r) => r.type !== "quality");
  return (
    <>
      <section id="verdict" className="card flex flex-col gap-2">
        <h2 className="section-title">{L.LIVE_VERDICT_TITLE}</h2>
        {(report.title || report.company) && <p className="muted small">{[report.title, report.company].filter(Boolean).join(", ")}</p>}
        <p className="text-xl font-semibold" data-testid="verdict-level">
          {v.level}
        </p>
        <p>{L.LIVE_VERDICT_LINE(v)}</p>
        {v.blocker && <p className="small">{L.LIVE_BLOCKER}</p>}
        {report.dropped > 0 && <p className="muted small">{L.LIVE_DROPPED(report.dropped)}</p>}
      </section>
      <section id="requirements" className="flex flex-col gap-3">
        <h2 className="section-title">{L.LIVE_REQUIREMENTS_TITLE}</h2>
        <ul className="flex flex-col gap-3">
          {others.map((r) => (
            <LiveRowView key={r.id} row={r} />
          ))}
        </ul>
      </section>
      {qualities.length > 0 && (
        <section id="qualities" className="card flex flex-col gap-3">
          <h2 className="section-title">{L.LIVE_QUALITIES_TITLE}</h2>
          <p className="muted small">{L.LIVE_QUALITIES_NOTE}</p>
          <ul className="flex flex-col gap-3">
            {qualities.map((q) => (
              <li key={q.id} className="flex flex-col gap-1" data-status={q.status}>
                <p className="font-medium">{q.quote}</p>
                {q.hints.length > 0 && (
                  <>
                    <p className="muted small">{L.LIVE_HINTS}</p>
                    <ul className="flex flex-col gap-1">
                      {q.hints.map((h) => (
                        <li key={h.id} className="small">
                          <span className="muted">{h.id}:</span> {h.text}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function V2Live() {
  const [step, setStep] = useState(0);
  const [cvText, setCvText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [adText, setAdText] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LiveReport | null>(null);
  const [tickNeeded, setTickNeeded] = useState(false);
  // CR-56: a job link in the ad box is read by our server into TEXT for the box; the visitor checks and edits it, and only then does "Check my fit" send anything to the AI.
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkNote, setLinkNote] = useState<string | null>(null);
  const acknowledged = useSyncExternalStore(subscribeConsent, getConsentSnapshot, getConsentServerSnapshot);
  const saved = useSaved(); // CR-60: only reads; the delete runs from its own click
  const generation = useRef(0); // raised by a delete: an answer asked for before it changes nothing. Read only in handlers.

  // CR-60: "Yes, delete everything": the report held in the page's memory goes at once (as version 1's check answers do).
  function dropReport() {
    generation.current += 1;
    setReport(null);
    setStep((s) => (s === 2 ? 1 : s));
  }

  const lines = useMemo(() => cvLogicalLines(cvText).lines.map((l) => l.text), [cvText]);
  const sentChars = lineChars(lines);
  const cvProblem =
    lines.length === 0
      ? "Add your CV text first."
      : sentChars > V2_MAX_CV_CHARS
        ? L.LIVE_CV_TOO_LONG(sentChars)
        : lines.length > MAX_CV_LINES
          ? `Too many lines: ${lines.length} of ${MAX_CV_LINES}.`
          : lines.some((l) => l.length > MAX_LINE_CHARS)
            ? `A line is longer than ${MAX_LINE_CHARS.toLocaleString("en-US")} characters; split it.`
            : null;
  const adProblem = adText.trim() === "" ? L.LIVE_AD_PROBLEM : adText.trim().length > V2_MAX_AD_CHARS ? L.LIVE_AD_TOO_LONG : null;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setReading(true);
    setMessage(null);
    const r = await fileToText(file, V2_CV_FILE_LIMIT); // CR-62 C: version 2's limit and words, not version 1's 12,000
    setReading(false);
    if (r.ok) {
      setCvText(r.text);
      setFileName(file.name);
    } else {
      setFileName(null);
      setMessage(r.message);
    }
    input.value = "";
  }

  function onTick(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.checked) giveConsent();
    else forgetConsent();
  }

  const adIsLink = isJobLink(adText);

  // CR-56: the one click that reads a link. No tick is needed and no AI is called: nothing but the link goes to our server, and the text read comes back into the box.
  async function readTheLink() {
    setLinkLoading(true);
    setError(null);
    setLinkNote(null);
    const out = await readLinkText(adText, "check");
    setLinkLoading(false);
    if (out.kind === "text") {
      setAdText(out.text);
      setLinkNote(LINK_TEXT_READ);
    } else if (out.kind === "problem") {
      setError(out.message);
    }
  }

  async function check() {
    if (isJobLink(adText)) {
      setError(LINK_NEEDS_READING); // a link is never sent to the AI: it is read into text first, and the visitor sees that text
      return;
    }
    const gated = await sendIfAcknowledged(async () => {
      setChecking(true);
      setError(null);
      setReport(null);
      const asked = generation.current;
      try {
        const sent = await postJson("/api/v2/check", { lines, adText }, { source: "check" });
        if (sent.kind === "access") return; // the Access code box says it
        const data = await sent.res.json().catch(() => null);
        if (asked !== generation.current) return; // deleted while the check ran
        if (!sent.res.ok) throw new Refused(typeof data?.error === "string" ? data.error : `The server returned an error (${sent.res.status}).`);
        if (!data?.report) throw new Error("no answer");
        setReport(data.report as LiveReport);
        setStep(2);
      } catch (e) {
        setError(e instanceof Refused ? e.shown : "Could not reach the server. Check your connection and try again.");
      } finally {
        setChecking(false);
      }
    });
    setTickNeeded(!gated.sent);
  }

  const notice = (
    <div className="notice muted small">
      <p>{L.LIVE_INFO}</p>
      <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="link">
        {LINK_PRIVACY_NOTICE}
      </Link>
    </div>
  );

  return (
    <>
      <header className="hero">
        <div className="shell flex flex-col gap-5">
          <h1 className="title">{L.LIVE_TITLE}</h1>
          <p className="lede">{L.LIVE_LEDE}</p>
          <ol className="steps steps-3" aria-label="Steps">
            {V2_STEPS.map((name, i) => (
              <li key={name} aria-current={i === step ? "step" : undefined}>
                <span>
                  {i + 1} {name}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </header>

      <div className="page">
        {step === 0 && (
          <section id="cv" className="card flex flex-col gap-3">
            <h2 className="section-title">Your CV</h2>
            <p className="font-medium">Choose a PDF, Word (.docx) or .txt file, or paste the text below</p>
            <div className="flex flex-wrap items-center gap-3">
              <input id="cv-file" type="file" accept=".pdf,.docx,.txt" onChange={onFile} disabled={reading} className="peer sr-only" />
              <label
                htmlFor="cv-file"
                className="btn btn-secondary cursor-pointer peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent)] peer-disabled:opacity-55"
              >
                Choose file
              </label>
              <span className="muted small min-w-0 break-all">{fileName ?? "No file chosen"}</span>
            </div>
            <p className="muted small">The file is read on your device. Your CV is not sent until you press &ldquo;{L.LIVE_CHECK}&rdquo;.</p>
            {reading && <p className="muted small">Reading the file…</p>}
            {message && (
              <p role="alert" className="callout callout-error">
                {message}
              </p>
            )}
            <label htmlFor="cv-text" className="font-medium">
              Your CV text (what was read from the file, or paste it here)
            </label>
            <textarea id="cv-text" value={cvText} onChange={(e) => setCvText(e.target.value)} placeholder="Your CV text appears here…" rows={8} className="cv-text w-full" />
            {lines.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="font-medium">
                  What will be sent ({lines.length} lines, {sentChars.toLocaleString("en-US")} characters)
                </p>
                <pre tabIndex={0} className="code-box max-h-48 overflow-auto">
                  {lines.map((l, i) => `${i + 1}: ${l}`).join("\n")}
                </pre>
              </div>
            )}
            <div>
              <button onClick={() => setStep(1)} disabled={cvProblem !== null} className="btn btn-primary">
                {L.LIVE_NEXT_AD}
              </button>
              {cvProblem && lines.length > 0 && <span className="small error-text ml-3">{cvProblem}</span>}
            </div>
          </section>
        )}

        {step === 1 && (
          <section id="job" className="card flex flex-col gap-3">
            <h2 className="section-title">The job ad</h2>
            <label htmlFor="job-text" className="font-medium">
              {L.LIVE_AD_LABEL}
            </label>
            <textarea
              id="job-text"
              value={adText}
              onChange={(e) => {
                setAdText(e.target.value);
                setLinkNote(null);
              }}
              placeholder={LINK_AD_PLACEHOLDER}
              rows={12}
              className="w-full"
            />
            {adIsLink && (
              <>
                <p className="muted small">{LINK_READ_PRIVACY}</p>
                <div>
                  <button onClick={readTheLink} disabled={linkLoading} className="btn btn-primary">
                    {linkLoading ? LINK_READING : LINK_READ_BUTTON}
                  </button>
                </div>
              </>
            )}
            {linkNote && (
              <p role="status" className="muted small">
                {linkNote}
              </p>
            )}
            {notice}
            <label className="tick-row flex items-center gap-3">
              <input type="checkbox" checked={acknowledged} onChange={onTick} />
              {L.LIVE_TICK}
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button className="btn btn-secondary" onClick={() => setStep(0)}>
                {V2_BACK}
              </button>
              <button onClick={check} disabled={checking || adIsLink || adProblem !== null} className="btn btn-primary">
                {checking ? L.LIVE_CHECKING : L.LIVE_CHECK}
              </button>
              {adProblem && adText.length > 0 && <span className="small error-text">{adProblem}</span>}
              {tickNeeded && !acknowledged && (
                <span role="alert" className="small error-text">
                  {L.LIVE_TICK_NEEDED}
                </span>
              )}
            </div>
            <AccessBox source="check" />
            {error && (
              <p role="alert" className="callout callout-error">
                {error}
              </p>
            )}
          </section>
        )}

        {step === 2 && report && (
          <>
            <Report report={report} />
            <div>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setReport(null);
                  setAdText("");
                  setStep(1);
                }}
              >
                {L.LIVE_AGAIN}
              </button>
            </div>
          </>
        )}

        <SavedDeleteAll saved={saved} onForget={() => {}} onWipe={dropReport} />
        <SavedStatus saved={saved} currentKey={null} />
      </div>
    </>
  );
}
