"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import AccessBox, { AccessWhere } from "../AccessBox";
import AfterCheck from "./AfterCheck";
import CvPlanView, { useCvPlan } from "./CvPlanView";
import AddToMarket from "./market/AddToMarket";
import Hero from "./Hero";
import LeaveGuard from "./LeaveGuard";
import ResultNav from "./ResultNav";
import ResultView, { headlineOf } from "./ResultView";
import SiteSections from "./SiteSections";
import { postJson } from "../accessFetch";
import { useSwitches } from "./market/MarketSwitch";
import { CHECK_SLOW_NOTE, CLEAR_CV, LAST_AD, LAST_CV_NOTE } from "@/lib/v2/live/frontWording";
import type { Check } from "@/lib/v2/ats/types";
import { ATS_TITLE } from "@/lib/v2/ats/wording";
import { readLinkText } from "../linkRead";
import { SavedDeleteAll, SavedStatus } from "../SavedControls";
import { useSaved } from "../useSaved";
import { isJobLink } from "@/lib/joblink/linkUrl";
import { LINK_AD_PLACEHOLDER, LINK_LEFT_OUT, LINK_NEEDS_READING, LINK_READ_BUTTON, LINK_READ_PRIVACY, LINK_READING, LINK_TEXT_READ } from "@/lib/joblink/messages";
import { forgetConsent, getConsentServerSnapshot, getConsentSnapshot, giveConsent, sendIfAcknowledged, subscribeConsent } from "../consent";
import { fileToText } from "@/lib/cv/fileToText";
import { isReport } from "@/lib/v2/live/reportShape";
import { MAX_CV_LINES, MAX_LINE_CHARS } from "@/lib/cv/limits";
import { LINK_PRIVACY_NOTICE } from "@/lib/privacy/messages";
import { cvLogicalLines } from "@/lib/v2/cvLines";
import { seemsLikeJobAd } from "@/lib/v2/live/adWarning";
import { V2_MAX_AD_CHARS, V2_MAX_CV_CHARS } from "@/lib/v2/live/config";
import { lineChars, V2_CV_FILE_LIMIT } from "@/lib/v2/live/cvFile";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import { V2_BACK, V2_STEPS } from "@/lib/v2/wording";

// CR-132: the server gives up after 240 seconds (app/api/v2/check/route.ts), so the page waits a little longer and then says it has no answer
const CHECK_WAIT_MS = 250_000;

// CR-54 part C: version 2 in the app, shown only when the switch V2_ENABLED is on (app/v2/page.tsx, app/page.tsx through proxy.ts). Three steps: your CV, the job ad, the result. Nothing is sent
// until "Check my fit", and only after the tick. The check is ONE request (POST /api/v2/check): the server reads the CV, reads the ad, matches; plain code decides what it may and counts the verdict.
// Nothing is saved here. All words are in lib/v2/live/wording.ts (DRAFT until the owner approves them).
// CR-65: the look of the approved mockups (docs/design/). Steps 1 and 2 are the site (the hero above the three steps); the result is the app's own frame, with a sidebar (ResultNav) and the figures (ResultView).
// CR-66: the new direction (docs/design/new-direction/): the top of step 1 is the dark website band (Hero); the steps and the result have the app's depth and glass.
// CR-60: "Delete everything saved on this device" is version 1's own control (the same words and confirmation), because with the switch on "/" is this page and version 1's saved profile and ads are
// still in the browser. It also drops the report held here.

class Refused extends Error {
  shown: string | null;
  constructor(shown: string | null) {
    super("not checked");
    this.shown = shown;
  }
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
  const tickBox = useRef<HTMLInputElement>(null); // CR-108 (F3): a missing tick takes the focus here
  // CR-56: a job link in the ad box is read by our server into TEXT for the box; the visitor checks and edits it, and only then does "Check my fit" send anything to the AI.
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkNote, setLinkNote] = useState<string | null>(null);
  const acknowledged = useSyncExternalStore(subscribeConsent, getConsentSnapshot, getConsentServerSnapshot);
  const saved = useSaved(); // CR-60: only reads; the delete runs from its own click
  const generation = useRef(0); // raised by a delete: an answer asked for before it changes nothing. Read only in handlers.
  // CR-132: what the last check was made of, held in this page only: which CV the result is about, and the ad to offer again after "New check"
  const [checked, setChecked] = useState<{ file: string | null; first: string; lines: string[]; ad: string } | null>(null);
  const plan = useCvPlan(); // CR-141: the plan for this ad stands in place of the result, which stays as it is underneath
  const [lastAd, setLastAd] = useState<string | null>(null);
  const [fromLast, setFromLast] = useState(false); // after "New check": the CV in the box is the last one's
  // CR-132 (finding F3): what the file check says about the order of a chosen PDF, said here too. Read in the browser; nothing is sent.
  const [order, setOrder] = useState<Check | null>(null);
  const ats = useSwitches().ats;
  const chosen = useRef(0);

  // CR-60: "Yes, delete everything": the report held in the page's memory goes at once (as version 1's check answers do).
  function dropReport() {
    generation.current += 1;
    plan.drop();
    setReport(null);
    setLastAd(null);
    setStep((s) => (s === 2 ? 1 : s));
  }

  const lines = useMemo(() => cvLogicalLines(cvText).lines.map((l) => l.text), [cvText]);
  const sentChars = lineChars(lines);
  const cvProblem =
    lines.length === 0
      ? L.LIVE_CV_EMPTY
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
    setOrder(null);
    const mine = ++chosen.current;
    const r = await fileToText(file, V2_CV_FILE_LIMIT); // CR-62 C: version 2's limit and words, not version 1's 12,000
    setReading(false);
    if (r.ok) {
      setCvText(r.text);
      setFileName(file.name);
      setFromLast(false);
      if (ats && file.name.toLowerCase().endsWith(".pdf")) void readOrder(file, mine);
    } else {
      setFileName(null);
      setMessage(r.message);
    }
    input.value = "";
  }

  // a file it cannot read this way says nothing: the text is already in the box
  async function readOrder(file: File, mine: number) {
    try {
      const [{ readPdf }, { checkPdf }] = await Promise.all([import("@/lib/v2/ats/read"), import("@/lib/v2/ats/check")]);
      const found = checkPdf(await readPdf(new Uint8Array(await file.arrayBuffer()))).checks.find((c) => c.id === "order");
      if (chosen.current === mine && found?.status === "problem") setOrder(found);
    } catch {
      /* no warning: the file check itself says why it cannot read a file */
    }
  }

  function onTick(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.checked) giveConsent();
    else forgetConsent();
  }

  const adIsLink = isJobLink(adText);
  const adOver = adText.trim().length - V2_MAX_AD_CHARS; // CR-68: by how much, when it is too long
  const notAnAd = !adIsLink && adText.trim() !== "" && !seemsLikeJobAd(adText); // CR-68: a warning only; the button stays as it was
  const result = step === 2 ? report : null;

  // CR-69: the focus is never left at the top of the page when what had it goes away. A new step (or the result) takes it to its heading, as the heading appears; a check that did not go through gives it
  // back to the button (in check below). Not by an effect: this file sends, and a file that sends has none (tests/privacyInventory.test.ts I2).
  const moved = useRef(false); // true once the person has changed the step: at page load the focus stays where the browser put it
  const takeFocus = useCallback((heading: HTMLElement | null) => {
    if (moved.current) heading?.focus({ preventScroll: true });
  }, []);
  const checkButton = useRef<HTMLButtonElement>(null);
  // CR-74: the owner's rule: a click shows its result where the visitor is looking. A new step starts where it can be read (the CV box, or the top of the page for the ad); what a check or a link read says back
  // (a refusal, or the access code box) is brought into view.
  const arrive = useCallback((heading: HTMLElement | null) => {
    if (!moved.current || !heading) return;
    heading.focus({ preventScroll: true });
    const section = heading.closest("section");
    if (section?.id === "cv") section.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
  }, []);
  const answer = useRef<HTMLDivElement>(null);
  const showAnswer = () => answer.current?.scrollIntoView({ block: "nearest" });
  // CR-74: what is in the ad box NOW, for an answer that comes late: it may not write over what was typed meanwhile
  const adNow = useRef("");
  function writeAd(text: string) {
    adNow.current = text;
    setAdText(text);
  }
  // CR-70: on a slow connection the CV box is on screen before this code arrives. What was typed in it then is taken over the moment the code does (React would overwrite it at the next redraw). A ref, not an
  // effect, for the reason above. The ad box and the access code box are drawn by this code, so nothing can be typed in them before it is there.
  const keepTyped = useCallback((box: HTMLTextAreaElement | null) => {
    if (box && box.value !== "") setCvText(box.value);
  }, []);
  function goTo(to: number) {
    moved.current = true;
    setStep(to);
  }

  // CR-65: the hero's button leads to step 1: its box is brought into view and takes the cursor. CR-67: so does the last button, below the sections.
  function toCv() {
    document.getElementById("cv")?.scrollIntoView({ block: "start" });
    document.getElementById("cv-text")?.focus({ preventScroll: true });
  }

  // CR-65: from the result back to the start of a check ("New check": the CV stays in its box) or to the ad ("Check another ad").
  function leaveResult(to: 0 | 1) {
    plan.drop();
    setReport(null);
    setFromLast(to === 0);
    writeAd("");
    setLinkNote(null); // CR-74: nothing said about the last ad stays by the empty box
    setError(null);
    setTickNeeded(false);
    goTo(to);
    window.scrollTo(0, 0);
  }

  // CR-56: the one click that reads a link. No tick is needed and no AI is called: nothing but the link goes to our server, and the text read comes back into the box.
  async function readTheLink() {
    const asked = adNow.current;
    setLinkLoading(true);
    setError(null);
    setLinkNote(null);
    const out = await readLinkText(asked, "check");
    setLinkLoading(false);
    if (adNow.current !== asked) return; // CR-74: the box was changed while the link was read: what is in it is the visitor's
    // CR-69: "Read this link" goes away or was disabled, so the box takes the focus: its text is what to check now, or where to paste instead
    if (out.kind !== "access" && document.activeElement === document.body) document.getElementById("job-text")?.focus({ preventScroll: true });
    if (out.kind === "text") {
      writeAd(out.text);
      setLinkNote(out.leftOut ? `${LINK_TEXT_READ} ${LINK_LEFT_OUT(out.leftOut)}` : LINK_TEXT_READ);
      return;
    }
    flushSync(() => setError(out.kind === "problem" ? out.message : null));
    showAnswer();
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
        const sent = await postJson("/api/v2/check", { lines, adText }, { source: "check", signal: AbortSignal.timeout(CHECK_WAIT_MS) });
        if (sent.kind === "access") return; // the Access code box says it
        const data = await sent.res.json().catch(() => null);
        if (asked !== generation.current) return; // deleted while the check ran
        if (!sent.res.ok) throw new Refused(typeof data?.error === "string" ? data.error : `The server returned an error (${sent.res.status}).`);
        if (!isReport(data?.report)) throw new Error("no answer"); // CR-132: a whole report or none
        plan.drop();
        setReport(data.report);
        setChecked({ file: fileName, first: lines[0], lines, ad: adText });
        setLastAd(adText);
        goTo(2);
        window.scrollTo(0, 0); // CR-65: the answer first
      } catch (e) {
        setError(e instanceof Refused ? e.shown : "Could not reach the server. Check your connection and try again.");
      } finally {
        flushSync(() => setChecking(false)); // the button is usable again before it takes the focus back
        if (document.activeElement === document.body) checkButton.current?.focus({ preventScroll: true });
        showAnswer();
      }
    });
    setTickNeeded(!gated.sent);
    if (!gated.sent) tickBox.current?.focus(); // CR-108 (F3): the box that is missing is where the person is taken
  }

  const notice = (
    <div className="notice muted small">
      <p>{L.LIVE_INFO}</p>
      <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="link inline-block py-2.5">
        {LINK_PRIVACY_NOTICE}
      </Link>
    </div>
  );

  return (
    <div className={result ? "app-shell" : "v2-site"}>
      {/* CR-69: there from the start, so that the answer is read out when it arrives */}
      <p role="status" className="sr-only">
        {result ? `${headlineOf(result)}. ${result.verdict.level}.` : ""}
      </p>
      <LeaveGuard typed={cvText.trim() !== "" || adText.trim() !== ""} />
      {result && <ResultNav onNew={() => leaveResult(0)} />}
      {!result && (
        <header className={step === 0 ? "v2-opening" : "v2-head"}>
          {step === 0 ? (
            <>
              <Hero onCheck={toCv} fileCheck={ats} />
              <div className="v2-fade" aria-hidden={true} />
            </>
          ) : (
            <h1 className="title">{L.LIVE_TITLE}</h1>
          )}
          <ol className={step === 0 ? "steps steps-3 v2-rise v2-rise-4" : "steps steps-3"} aria-label="Steps">
            {V2_STEPS.map((name, i) => (
              <li key={name} aria-current={i === step ? "step" : undefined}>
                <span>
                  {i + 1} {name}
                </span>
              </li>
            ))}
          </ol>
        </header>
      )}

      <div className={result ? "app-main" : "page"}>
        {step === 0 && (
          <section id="cv" className="card flex flex-col gap-3">
            <h2 ref={arrive} tabIndex={-1} className="section-title">
              Your CV
            </h2>
            {fromLast && lines.length > 0 && (
              <div className="callout callout-warn flex flex-wrap items-center gap-3">
                <p className="small">{LAST_CV_NOTE}</p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setCvText("");
                    setFileName(null);
                    setOrder(null);
                    setFromLast(false);
                    document.getElementById("cv-text")?.focus();
                  }}
                >
                  {CLEAR_CV}
                </button>
              </div>
            )}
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
            <p className="muted small">{L.LIVE_FILE_NOTE}</p>
            {reading && <p className="muted small">Reading the file…</p>}
            {message && (
              <p role="alert" className="callout callout-error">
                {message}
              </p>
            )}
            {order && (
              <div role="status" className="callout callout-warn flex flex-col gap-1 small">
                <p>{order.said}</p>
                {order.fix && <p>{order.fix}</p>}
                <Link href="/v2/ats" target="_blank" rel="noopener noreferrer" prefetch={false} className="link self-start py-1">
                  {ATS_TITLE} {L.LIVE_ATS_NEW_TAB}
                </Link>
              </div>
            )}
            <label htmlFor="cv-text" className="font-medium">
              Your CV text (what was read from the file, or paste it here)
            </label>
            <textarea ref={keepTyped} id="cv-text" value={cvText} onChange={(e) => (setCvText(e.target.value), setFromLast(false))} placeholder="Your CV text appears here…" rows={8} className="cv-text w-full" />
            {lines.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="font-medium tabular-nums">
                  What will be sent ({lines.length} lines, {sentChars.toLocaleString("en-US")} characters)
                </p>
                <pre tabIndex={0} className="code-box max-h-48 overflow-auto">
                  {lines.map((l, i) => `${i + 1}: ${l}`).join("\n")}
                </pre>
              </div>
            )}
            <div>
              <button onClick={() => goTo(1)} disabled={cvProblem !== null} aria-describedby={cvProblem ? "cv-why" : undefined} className="btn btn-primary">
                {L.LIVE_NEXT_AD}
              </button>
              {/* CR-108 (F2): the button that waits says why, also while the box is empty (then in the quiet style, not as a fault) */}
              {cvProblem && (
                <span id="cv-why" className={lines.length > 0 ? "small error-text ml-3" : "small muted ml-3"}>
                  {cvProblem}
                </span>
              )}
            </div>
          </section>
        )}

        {step === 1 && (
          <section id="job" className="card flex flex-col gap-3">
            <h2 ref={arrive} tabIndex={-1} className="section-title">
              The job ad
            </h2>
            <label htmlFor="job-text" className="font-medium">
              {L.LIVE_AD_LABEL}
            </label>
            <textarea
              id="job-text"
              value={adText}
              onChange={(e) => {
                writeAd(e.target.value);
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
            {lastAd !== null && adText === "" && (
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => writeAd(lastAd)}>
                  {LAST_AD}
                </button>
              </div>
            )}
            {notice}
            <label className="tick-row flex items-center gap-3">
              <input ref={tickBox} type="checkbox" checked={acknowledged} onChange={onTick} aria-invalid={tickNeeded && !acknowledged ? true : undefined} aria-describedby={tickNeeded && !acknowledged ? "tick-needed" : undefined} />
              <span className="tick-text">{L.LIVE_TICK}</span>
            </label>
            {notAnAd && (
              <p role="status" className="callout callout-warn">
                {L.LIVE_AD_WARNING}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button className="btn btn-secondary" onClick={() => goTo(0)}>
                {V2_BACK}
              </button>
              <button ref={checkButton} onClick={check} disabled={checking || adIsLink || adProblem !== null} aria-describedby={adProblem ? "job-why" : undefined} className="btn btn-primary">
                {checking ? L.LIVE_CHECKING : L.LIVE_CHECK}
              </button>
              {adProblem && (
                <span id="job-why" className={adText.length > 0 ? "small error-text" : "small muted"}>
                  {adOver > 0 ? `${adProblem} ${L.LIVE_AD_OVER(adOver)}` : adProblem}
                </span>
              )}
              {tickNeeded && !acknowledged && (
                <span id="tick-needed" role="alert" className="small error-text">
                  {L.LIVE_TICK_NEEDED}
                </span>
              )}
            </div>
            {checking && (
              <p role="status" className="muted small">
                {CHECK_SLOW_NOTE}
              </p>
            )}
            <AccessWhere />
            <div ref={answer} className="flex flex-col gap-3 empty:hidden">
              <AccessBox source="check" />
              {error && (
                <p role="alert" className="callout callout-error">
                  {error}
                </p>
              )}
            </div>
          </section>
        )}

        {result && plan.open && checked && <CvPlanView report={result} lines={checked.lines.map((text, i) => ({ id: `L${i + 1}`, text }))} ad={checked.ad} onBack={plan.hide} />}
        {/* CR-141: hidden, not removed: advice asked for under the result is still there on the way back */}
        <div className="contents" hidden={plan.open}>
          {result && <ResultView report={result} onAgain={() => leaveResult(1)} onNew={() => leaveResult(0)} headlineRef={takeFocus} cv={checked ?? undefined} onPlan={plan.show} ad={checked?.ad} cvLines={checked?.lines.map((text, i) => ({ id: `L${i + 1}`, text }))} />}
          {/* CR-87: nothing unless the market view is switched on */}
          {result && <AddToMarket report={result} lines={lines} />}
          {/* CR-101: advice for the gaps and interview prep under this one result, each with its own switch; the link to the CV file check when that is on */}
          {result && <AfterCheck report={result} lines={lines} />}
        </div>

        <SavedDeleteAll saved={saved} onForget={() => {}} onWipe={dropReport} />
        <SavedStatus saved={saved} currentKey={null} />
      </div>
      {/* CR-67: below the tool, on the first screen only: step 2 keeps one "Check my fit", the one that sends */}
      {step === 0 && <SiteSections onCheck={toCv} />}
    </div>
  );
}
