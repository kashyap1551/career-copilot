"use client";

import { useMemo, useState } from "react";
import type { BuiltProfile } from "@/lib/cv/profile";
import { DEMO_BULLETS_LABEL, DEMO_NO_PREPARED_BULLETS } from "@/lib/demo/messages";
import { parsePrepared, type PreparedFile } from "@/lib/demo/prepared";
import file from "@/lib/demo/preparedBullets.json";
import type { Job } from "@/lib/engine/types";
import {
  BULLETS_COPY,
  BULLETS_FAILED_LINE,
  BULLETS_INTRO,
  BULLETS_NOTHING_TO_WRITE,
  BULLETS_TITLE,
  REPORT_COPIED,
  REPORT_COPY_FAILED,
} from "@/lib/saved/messages";
import { bulletsAsText } from "../bullets";
import { copyReport, shownCopyStatus, type CopyRecord } from "../roadmapReport";
import { demoBullets } from "./preparedBullets";

// CR-22: the "CV bullets for this ad" block of the demo, drawn. The bullets were written in advance and are part of this page, so there is no button that
// writes, no tick and no notice about sending: nothing is asked of anybody. The only button copies, and the clipboard is written in `onCopy` and nowhere
// else. The look is the block of the real page (app/BulletsView.tsx).

const PREPARED = parsePrepared(file);
const quiet = "muted small";
const block = "bullets-block stack";
const row = "flex flex-col gap-1 border-t border-[var(--line-soft)] pt-3";

const line = (text: string) => (
  <div className={block}>
    <p className={quiet}>{text}</p>
  </div>
);

export default function DemoBullets({ job, built, prepared = PREPARED }: { job: Job; built: BuiltProfile | null; prepared?: PreparedFile | null }) {
  const state = useMemo(() => demoBullets(prepared, job, built), [prepared, job, built]);
  const [record, setRecord] = useState<CopyRecord | null>(null);

  if (state.kind === "hidden") return null;
  if (state.kind === "failed") return line(BULLETS_FAILED_LINE);
  if (state.kind === "nothing") return line(BULLETS_NOTHING_TO_WRITE);
  if (state.kind === "none") return line(DEMO_NO_PREPARED_BULLETS);

  const text = bulletsAsText(state.bullets);
  const status = shownCopyStatus(record, text);

  // Click handler. It never throws: copyReport answers "failed" for a refusal or a missing browser feature.
  async function onCopy() {
    const result = await copyReport(text, (t) => navigator.clipboard.writeText(t));
    setRecord({ status: result, text });
  }

  return (
    <div className={block}>
      <section aria-label={BULLETS_TITLE} className="card stack">
        <p role="heading" aria-level={2} className="section-title">
          {BULLETS_TITLE}
        </p>
        <p className="callout">{DEMO_BULLETS_LABEL}</p>
        <p className={quiet}>{BULLETS_INTRO}</p>
        <ul className="flex flex-col gap-3">
          {state.bullets.map((b) => (
            <li key={b.pair} data-pair={b.pair} className={row}>
              <p>{b.text}</p>
              <p data-source className={`pl-4 ${quiet}`}>
                {b.source}
              </p>
            </li>
          ))}
        </ul>
        {/* the status line is always there, empty until a copy, so that a screen reader hears it appear */}
        <div className="items-center gap-3 flex flex-wrap">
          <button className="btn btn-secondary" onClick={onCopy}>
            {BULLETS_COPY}
          </button>
          <div role="status" className={quiet}>
            {status === "copied" ? <p>{REPORT_COPIED}</p> : status === "failed" ? <p>{REPORT_COPY_FAILED}</p> : null}
          </div>
        </div>
      </section>
    </div>
  );
}
