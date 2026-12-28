"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import AccessBox from "../AccessBox";
import { postJson } from "../accessFetch";
import { forgetConsent, getConsentServerSnapshot, getConsentSnapshot, giveConsent, sendIfAcknowledged, subscribeConsent } from "../consent";
import ShortNotice from "../ShortNotice";
import { fileToText, MAX_CV_CHARS } from "@/lib/cv/fileToText";
import { MAX_CV_LINES, MAX_LINE_CHARS } from "@/lib/cv/limits";
import { CV_INFO_LINE, CV_TICK, CV_TICK_NEEDED, LINK_PRIVACY_NOTICE } from "@/lib/privacy/messages";
import { CV_SHORT } from "@/lib/shell/launchWording";
import { cvLogicalLines } from "@/lib/v2/cvLines";
import { keepUnconfirmed, pickLine, type CvItem, type V2Cv } from "@/lib/v2/cvProfile";
import * as W from "@/lib/v2/wording";

// CR-45 part 4: version 2, step 1 of 3 (the CV). The file is read on this device; contact details are removed here and the text is cut into LOGICAL lines (lib/v2/
// logicalLines.ts); the lines shown are exactly what "Send for reading" sends. Nothing is stored. Steps 2 and 3 are placeholders for the next round.

type LanguageRow = { language: string; level: string };
type Draft = { place: string; years: string; completed: string; inProgress: string; languages: LanguageRow[] };

const draftOf = (cv: V2Cv): Draft => ({
  place: cv.profile.place ?? "",
  years: cv.profile.years === null ? "" : String(cv.profile.years),
  completed: cv.profile.education.completed ?? "",
  inProgress: cv.profile.education.inProgress ?? "",
  languages: cv.profile.languages.map((l) => ({ language: l.language, level: l.level ?? "" })),
});

class Refused extends Error {
  shown: string | null;
  constructor(shown: string | null) {
    super("not read");
    this.shown = shown;
  }
}

function Chip({ item }: { item: CvItem }) {
  return (
    <li className="skill-chip">
      <span>{item.text}</span>
      {item.keptByYou && <span className="skill-chip-note">{item.evidence ? W.V2_KEPT : W.V2_YOUR_WORD}</span>}
    </li>
  );
}

export default function V2Flow() {
  const [step, setStep] = useState(0);
  const [cvText, setCvText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cv, setCv] = useState<V2Cv | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tickNeeded, setTickNeeded] = useState(false);
  const boxRef = useRef<HTMLElement>(null);
  const acknowledged = useSyncExternalStore(subscribeConsent, getConsentSnapshot, getConsentServerSnapshot);

  const lines = useMemo(() => cvLogicalLines(cvText).lines.map((l) => l.text), [cvText]);
  const sentChars = lines.reduce((n, l) => n + l.length, 0);
  const problem =
    lines.length === 0
      ? "Add your CV text first."
      : sentChars > MAX_CV_CHARS
        ? `Too long: ${sentChars.toLocaleString("en-US")} of ${MAX_CV_CHARS.toLocaleString("en-US")} characters.`
        : lines.length > MAX_CV_LINES
          ? `Too many lines: ${lines.length} of ${MAX_CV_LINES}.`
          : lines.some((l) => l.length > MAX_LINE_CHARS)
            ? `A line is longer than ${MAX_LINE_CHARS.toLocaleString("en-US")} characters; split it.`
            : null;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setReading(true);
    setMessage(null);
    setError(null);
    const r = await fileToText(file);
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

  async function send() {
    const gated = await sendIfAcknowledged(async () => {
      setSending(true);
      setError(null);
      setCv(null);
      setDraft(null);
      try {
        const sent = await postJson("/api/v2/cv", { lines }, { source: "cv" });
        if (sent.kind === "access") return; // the Access code box says it
        const data = await sent.res.json().catch(() => null);
        if (!sent.res.ok) throw new Refused(data?.error ?? `The server returned an error (${sent.res.status}).`);
        if (!data?.cv) throw new Error("no answer");
        setCv(data.cv as V2Cv);
        setDraft(draftOf(data.cv as V2Cv));
      } catch (e) {
        setError(e instanceof Refused ? e.shown : "Could not reach the server. Check your connection and try again.");
      } finally {
        setSending(false);
      }
    });
    setTickNeeded(!gated.sent);
  }

  function onTick(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.checked) giveConsent();
    else forgetConsent();
  }

  const logical = useMemo(() => lines.map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] })), [lines]);
  const [pickMessage, setPickMessage] = useState<string | null>(null);
  const yourWord = cv ? [...cv.skills, ...cv.languages, ...cv.education, ...cv.experience, ...cv.projects, ...(cv.location ? [cv.location] : [])].filter((i) => i.keptByYou && !i.evidence) : [];
  const groups = (["tool", "method", "domain"] as const).map((g) => ({ g, items: cv?.skills.filter((s) => s.group === g) ?? [] })).filter((x) => x.items.length > 0);

  return (
    <>
      <header className="hero">
        <div className="shell flex flex-col gap-5">
          <h1 className="title">{W.V2_TITLE}</h1>
          <p className="lede">{W.V2_LEDE}</p>
          <ol className="steps steps-3" aria-label="Steps">
            {W.V2_STEPS.map((name, i) => (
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
          <>
            <section ref={boxRef} id="cv" className="card flex flex-col gap-3">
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
              <p className="muted small">The file is read on your device. Nothing is sent until you press &ldquo;Send for reading&rdquo;.</p>
              {reading && <p className="muted small">Reading the file…</p>}
              {message && (
                <p role="alert" className="callout callout-error">
                  {message}
                </p>
              )}
              <label htmlFor="cv-text" className="font-medium">
                Your CV text (what was read from the file, or paste it here)
              </label>
              <textarea
                id="cv-text"
                value={cvText}
                onChange={(e) => {
                  setCvText(e.target.value);
                  setCv(null);
                  setDraft(null);
                }}
                placeholder="Your CV text appears here…"
                rows={8}
                className="cv-text w-full"
              />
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
              <div className="flex flex-col gap-3">
                <div className="notice muted small">
                  <ShortNotice short={CV_SHORT} full={CV_INFO_LINE} />
                  <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="link">
                    {LINK_PRIVACY_NOTICE}
                  </Link>
                </div>
                <label className="tick-row flex items-center gap-3">
                  <input type="checkbox" checked={acknowledged} onChange={onTick} />
                  <span className="tick-text">{CV_TICK}</span>
                </label>
                <div>
                  <button onClick={send} disabled={sending || problem !== null} className="btn btn-primary">
                    {sending ? "Reading…" : "Send for reading"}
                  </button>
                  {problem && lines.length > 0 && <span className="small error-text ml-3">{problem}</span>}
                  {tickNeeded && !acknowledged && (
                    <span role="alert" className="small error-text ml-3">
                      {CV_TICK_NEEDED}
                    </span>
                  )}
                </div>
              </div>
              <AccessBox source="cv" />
              {error && (
                <p role="alert" className="callout callout-error">
                  {error}
                </p>
              )}
            </section>

            {cv && draft && (
              <>
                <section id="profile" className="card flex flex-col gap-3">
                  <h2 className="section-title">{W.V2_PROFILE_TITLE}</h2>
                  <p className="muted small">{W.V2_PROFILE_NOTE}</p>
                  <div className="profile-grid">
                    <label className="flex flex-col gap-1">
                      <span className="font-medium">{W.V2_PLACE}</span>
                      <input value={draft.place} onChange={(e) => setDraft({ ...draft, place: e.target.value })} />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-medium">{W.V2_YEARS}</span>
                      <input value={draft.years} inputMode="decimal" onChange={(e) => setDraft({ ...draft, years: e.target.value })} />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-medium">{W.V2_EDU_DONE}</span>
                      <input value={draft.completed} onChange={(e) => setDraft({ ...draft, completed: e.target.value })} />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-medium">{W.V2_EDU_NOW}</span>
                      <input value={draft.inProgress} onChange={(e) => setDraft({ ...draft, inProgress: e.target.value })} />
                    </label>
                  </div>
                  <h3 className="font-semibold">{W.V2_LANGUAGES}</h3>
                  <ul className="flex flex-col gap-2">
                    {draft.languages.map((row, i) => (
                      <li key={i} className="language-row">
                        <label className="flex flex-col gap-1">
                          <span className="small muted">{W.V2_LANGUAGE}</span>
                          <input value={row.language} onChange={(e) => setDraft({ ...draft, languages: draft.languages.map((r, j) => (j === i ? { ...r, language: e.target.value } : r)) })} />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="small muted">{W.V2_LEVEL}</span>
                          <input value={row.level} onChange={(e) => setDraft({ ...draft, languages: draft.languages.map((r, j) => (j === i ? { ...r, level: e.target.value } : r)) })} />
                        </label>
                        <button className="btn btn-secondary" onClick={() => setDraft({ ...draft, languages: draft.languages.filter((_, j) => j !== i) })} aria-label={`${W.V2_REMOVE} ${row.language || W.V2_LANGUAGE}`}>
                          {W.V2_REMOVE}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div>
                    <button className="btn btn-secondary" onClick={() => setDraft({ ...draft, languages: [...draft.languages, { language: "", level: "" }] })}>
                      {W.V2_ADD_LANGUAGE}
                    </button>
                  </div>
                </section>

                <section id="skills" className="card flex flex-col gap-3">
                  <h2 className="section-title">{W.V2_SKILLS_TITLE}</h2>
                  <p className="muted small" role="status">
                    {W.V2_READ_SUMMARY(cv.skills.length, cv.unconfirmed.length)}
                  </p>
                  {groups.length === 0 && <p>{W.V2_NO_SKILLS}</p>}
                  {groups.map(({ g, items }) => (
                    <div key={g} className="flex flex-col gap-2">
                      <h3 className="font-semibold">{W.V2_GROUP_NAMES[g]}</h3>
                      <ul className="skill-chips">
                        {items.map((s, i) => (
                          <Chip key={`${s.text}-${i}`} item={s} />
                        ))}
                      </ul>
                    </div>
                  ))}
                  {cv.unconfirmed.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="font-semibold">{W.V2_UNCONFIRMED_TITLE}</h3>
                      <p className="muted small">{W.V2_UNCONFIRMED_NOTE}</p>
                      <ul className="flex flex-col gap-2">
                        {cv.unconfirmed.map((u, i) => (
                          <li key={`${u.item.kind}-${u.item.text}-${i}`} className="unconfirmed-row">
                            <span className="min-w-0">
                              {u.item.text} <span className="muted small">({u.item.kind}: {W.V2_REASONS[u.reason]})</span>
                            </span>
                            <button
                              className="btn btn-secondary"
                              aria-label={`${W.V2_KEEP} ${u.item.text}`}
                              onClick={() => {
                                const kept = keepUnconfirmed(cv, i);
                                setCv(kept);
                                if (u.item.kind === "language") setDraft((d) => (d ? { ...d, languages: [...d.languages, { language: u.item.text, level: u.item.detail ?? "" }] } : d));
                                if (u.item.kind === "location") setDraft((d) => (d && d.place === "" ? { ...d, place: u.item.text } : d));
                              }}
                            >
                              {W.V2_KEEP}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {yourWord.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <h3 className="font-semibold">{W.V2_WORD_TITLE}</h3>
                      <p className="muted small">{W.V2_WORD_NOTE}</p>
                      <ul className="flex flex-col gap-2">
                        {yourWord.map((item) => (
                          <li key={`${item.kind}-${item.text}`} className="unconfirmed-row">
                            <span className="min-w-0">{item.text}</span>
                            <select
                              aria-label={`${W.V2_PICK_LINE}: ${item.text}`}
                              value=""
                              onChange={(e) => {
                                const r = pickLine(cv, item.kind, item.text, e.target.value, logical);
                                setPickMessage(r.ok ? null : W.V2_PICK_WRONG);
                                if (r.ok) setCv(r.cv);
                              }}
                            >
                              <option value="">{W.V2_PICK_NONE}</option>
                              {logical.map((l) => (
                                <option key={l.id} value={l.id}>
                                  {l.id}: {l.text.slice(0, 50)}
                                </option>
                              ))}
                            </select>
                          </li>
                        ))}
                      </ul>
                      {pickMessage && (
                        <p role="alert" className="small error-text">
                          {pickMessage}
                        </p>
                      )}
                    </div>
                  )}
                  {(cv.experience.length > 0 || cv.projects.length > 0) && (
                    <details>
                      <summary className="font-semibold">{W.V2_EXPERIENCE_TITLE}</summary>
                      <ul className="list-disc pl-5">
                        {cv.experience.map((e, i) => (
                          <li key={`e${i}`}>
                            {e.text}
                            {e.detail ? `, ${e.detail}` : ""}
                            {e.dates ? ` (${e.dates})` : ""}
                          </li>
                        ))}
                        {cv.projects.map((p, i) => (
                          <li key={`p${i}`}>{p.text}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                  <div>
                    <button className="btn btn-primary" onClick={() => setStep(1)}>
                      {W.V2_NEXT}
                    </button>
                  </div>
                </section>
              </>
            )}
          </>
        )}

        {step > 0 && (
          <section className="card flex flex-col gap-3">
            <h2 className="section-title">
              {step + 1} {W.V2_STEPS[step]}
            </h2>
            <p>{W.V2_NEXT_ROUND}</p>
            <div className="flex gap-3">
              <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>
                {W.V2_BACK}
              </button>
              {step < 2 && (
                <button className="btn btn-primary" onClick={() => setStep(step + 1)}>
                  {W.V2_NEXT}
                </button>
              )}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
