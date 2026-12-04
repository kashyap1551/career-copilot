"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import type { BuiltProfile } from "@/lib/cv/profile";
import { MAX_PAIRS } from "@/lib/engine/bulletPairs";
import type { Job } from "@/lib/engine/types";
import { BULLETS_TICK_NEEDED, LINK_PRIVACY_NOTICE } from "@/lib/privacy/messages";
import {
  BULLETS_BUTTON_CLOSE,
  BULLETS_BUTTON_OPEN,
  BULLETS_BUTTON_WAITING,
  BULLETS_COPY,
  BULLETS_FAILED_LINE,
  BULLETS_INTRO,
  BULLETS_NONE_PASSED,
  BULLETS_NOTHING_TO_WRITE,
  BULLETS_TITLE,
  bulletsNotice,
  droppedLine,
  REPORT_COPIED,
  REPORT_COPY_FAILED,
} from "@/lib/saved/messages";
import AccessBox from "./AccessBox";
import { bulletCandidatesSafe, bulletsAsText, createBulletsRunner, type BulletsOutcome, type BulletsPhase } from "./bullets";
import { copyReport, shownCopyStatus, type CopyRecord, type CopyStatus } from "./roadmapReport";

// Step 8.3 (docs/PLAN-8.3.md v2, stage 4): the "CV bullets for this ad" block, drawn. The logic is in app/bullets.ts; every sentence comes from lib/saved/messages.ts or from
// the bullets themselves; nothing is written here. One click is one call, nothing is stored, the bullets are shown with the CV line they came from, and the person copies them
// only by pressing the button (the clipboard is written in `onCopy` below and nowhere else).

// CR-12: the ST-8 look (the shared classes and colour tokens of app/globals.css, so light and dark follow the page from its first drawing), with the card, the
// buttons and the disclosure pattern of the roadmap report (app/RoadmapReportView.tsx). The button that writes sends text to the AI, so it is the primary one
// (ST-7a); Hide and Copy send nothing.
const quiet = "muted small";
const sends = "btn btn-primary";
const stays = "btn btn-secondary";
const block = "bullets-block stack";
const row = "flex flex-col gap-1 border-t border-[var(--line-soft)] pt-3";

export function BulletsBody({
  phase,
  copyStatus,
  onPress,
  onHide,
  onCopy,
}: {
  phase: BulletsPhase;
  copyStatus: CopyStatus;
  onPress: () => void;
  onHide: () => void;
  onCopy: () => void;
}) {
  const cardId = useId();
  if (phase.kind === "waiting") {
    return (
      <div className={block}>
        <div>
          <button className={sends} disabled>
            {BULLETS_BUTTON_WAITING}
          </button>
        </div>
      </div>
    );
  }
  if (phase.kind === "shown") {
    return (
      <div className={block}>
        <div>
          <button className={stays} aria-expanded="true" aria-controls={cardId} onClick={onHide}>
            {BULLETS_BUTTON_CLOSE}
          </button>
        </div>
        <section id={cardId} aria-label={BULLETS_TITLE} className="card stack">
          {/* a heading by its role: the words of the block are paragraphs (tests/bulletsView.test.ts reads them so) */}
          <p role="heading" aria-level={2} className="section-title">
            {BULLETS_TITLE}
          </p>
          <p className={quiet}>{BULLETS_INTRO}</p>
          <ul className="flex flex-col gap-3">
            {phase.bullets.map((b, i) => (
              <li key={`${i}-${b.pair}`} data-pair={b.pair} className={row}>
                <p>{b.text}</p>
                <p data-source className={`pl-4 ${quiet}`}>
                  {b.source}
                </p>
              </li>
            ))}
          </ul>
          {phase.dropped > 0 && <p className={quiet}>{droppedLine(phase.dropped)}</p>}
          {/* the status line is always there, empty until a copy, so that a screen reader hears it appear */}
          <div className="items-center gap-3 flex flex-wrap">
            <button className={stays} onClick={onCopy}>
              {BULLETS_COPY}
            </button>
            <div role="status" className={quiet}>
              {copyStatus === "copied" ? <p>{REPORT_COPIED}</p> : copyStatus === "failed" ? <p>{REPORT_COPY_FAILED}</p> : null}
            </div>
          </div>
        </section>
      </div>
    );
  }
  // closed, after nothing passed, after a failure, or after a press without the tick: the closed block (a new press is a new, visible call). The notice and
  // its link stand right above the button, as at the check button.
  return (
    <div className={block}>
      {phase.kind === "none-passed" && <p className={quiet}>{BULLETS_NONE_PASSED}</p>}
      {phase.kind === "failed" && (
        <p role="alert" className="callout callout-error">
          {phase.line}
        </p>
      )}
      {phase.kind === "tick" && (
        <p role="alert" className="small error-text">
          {BULLETS_TICK_NEEDED}
        </p>
      )}
      <div className={quiet}>
        <p className="inline">{bulletsNotice(MAX_PAIRS)}</p>{" "}
        <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="link">
          {LINK_PRIVACY_NOTICE}
        </Link>
      </div>
      <div>
        <button className={sends} aria-expanded="false" onClick={onPress}>
          {BULLETS_BUTTON_OPEN}
        </button>
      </div>
      <AccessBox source="bullets" />
    </div>
  );
}

const toPhase = (o: BulletsOutcome): BulletsPhase => (o.kind === "access" ? { kind: "idle" } : o);

// Mounted by the page (with a key that changes with the ad and the profile) whenever a profile is in use and an ad is on screen.
export default function BulletsView({ job, built }: { job: Job; built: BuiltProfile | null }) {
  const candidates = useMemo(() => bulletCandidatesSafe(job, built), [job, built]);
  const [runner] = useState(() => createBulletsRunner());
  const [phase, setPhase] = useState<BulletsPhase>({ kind: "idle" });
  const [record, setRecord] = useState<CopyRecord | null>(null);

  if (candidates.kind === "failed") {
    return (
      <div className={block}>
        <p role="alert" className={quiet}>
          {BULLETS_FAILED_LINE}
        </p>
      </div>
    );
  }
  if (candidates.pairs.length === 0) {
    return (
      <div className={block}>
        <p className={quiet}>{BULLETS_NOTHING_TO_WRITE}</p>
      </div>
    );
  }
  const pairs = candidates.pairs;

  const text = phase.kind === "shown" ? bulletsAsText(phase.bullets) : "";

  // Click handler: one call, and none while one is waiting. A 401 has opened the access code box; the block goes back to its closed state.
  async function onPress() {
    const started = runner.press(pairs);
    if (started === null) return;
    setPhase({ kind: "waiting" });
    setRecord(null);
    setPhase(toPhase(await started));
  }

  // Click handler: the only place the clipboard is written. It never throws: copyReport answers "failed" for a refusal or a missing browser feature.
  async function onCopy() {
    const status = await copyReport(text, (t) => navigator.clipboard.writeText(t));
    setRecord({ status, text });
  }

  return (
    <BulletsBody
      phase={phase}
      copyStatus={shownCopyStatus(record, text)}
      onPress={onPress}
      onHide={() => {
        setPhase({ kind: "idle" });
        setRecord(null);
      }}
      onCopy={onCopy}
    />
  );
}
