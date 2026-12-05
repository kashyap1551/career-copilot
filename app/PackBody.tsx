"use client";

import { useId } from "react";
import {
  packDroppedHead,
  packDroppedLines,
  packSource,
  PACK_ASK,
  PACK_DOWNLOAD,
  PACK_GAPS,
  PACK_NO_GAPS,
  PACK_NO_OUTLINE,
  PACK_QUESTIONS,
  PACK_SECTION_EMPTY,
  PACK_TITLE,
  PACK_WHY,
} from "@/lib/shell/packWording";
import { packAsText, packFileName, packGaps, packLeftOut, packShort, type PackData } from "./packText";
import type { PackDrop } from "@/lib/engine/packCheck";

// CR-32: a checked interview pack, drawn: each point beside the words of its CV line. Display only, for the page and the demo. The one button makes a
// plain text file in the browser from what is on screen; nothing is sent and nothing is kept.

const quiet = "muted small";

export function PackDropped({ dropped }: { dropped: PackDrop[] }) {
  if (dropped.length === 0) return null;
  return (
    <div className={`stack ${quiet}`}>
      <p>{packDroppedHead(dropped.length)}</p>
      <ul className="list-disc pl-5">
        {packDroppedLines(dropped).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

const Source = ({ line, quote }: { line: number; quote: string }) => (
  <p data-source className={quiet}>
    {packSource(line, quote)}
  </p>
);

function Section({ title, empty, note, children }: { title: string; empty: boolean; note?: string | null; children: React.ReactNode }) {
  return (
    <div className="stack pack-section">
      <h3 className="font-semibold">{title}</h3>
      {empty ? <p className={quiet}>{PACK_SECTION_EMPTY}</p> : children}
      {note && <p className={quiet}>{note}</p>}
    </div>
  );
}

export default function PackBody({ title, data, label, gapNone }: { title: string; data: PackData; label: string; gapNone: string }) {
  const headingId = useId();
  const { pack } = data;
  const gaps = packGaps(data);
  const short = packShort(data);

  // Click handler: the file is made here, from the same data as the screen.
  function onDownload() {
    const url = URL.createObjectURL(new Blob([packAsText(title, data, label, gapNone)], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = packFileName(title);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section aria-labelledby={headingId} className="card pack flex flex-col gap-6">
      <div className="stack">
        <h2 id={headingId} className="section-title">
          {PACK_TITLE}
        </h2>
        <p className="callout">{label}</p>
      </div>

      <Section title={PACK_QUESTIONS} empty={pack.questions.length === 0} note={short.questions}>
        <ol className="flex flex-col gap-4">
          {pack.questions.map((q, i) => (
            <li key={i} className="stack pack-item">
              <p className="font-semibold">{q.question}</p>
              {q.points.length === 0 && <p className={quiet}>{PACK_NO_OUTLINE}</p>}
              <ul className="flex flex-col gap-2">
                {q.points.map((p, j) => (
                  <li key={j} className="summary-pick">
                    <p>{p.text}</p>
                    <Source line={p.line} quote={p.quote} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>

      <div className="stack pack-section">
        <h3 className="font-semibold">{PACK_GAPS}</h3>
        {gaps.length === 0 ? (
          <p className={quiet}>{PACK_NO_GAPS}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {gaps.map(({ requirement, gap }) => (
              <li key={requirement.id} className="stack pack-item">
                <p className="font-semibold">&ldquo;{requirement.text}&rdquo;</p>
                {gap ? <p>{gap.advice}</p> : <p className={quiet}>{gapNone}</p>}
                {gap && gap.line !== null && gap.quote !== null && <Source line={gap.line} quote={gap.quote} />}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Section title={PACK_ASK} empty={pack.ask.length === 0} note={short.ask}>
        <ul className="flex list-disc flex-col gap-2 pl-5">
          {pack.ask.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      </Section>

      <Section title={PACK_WHY} empty={pack.whyMe.length === 0} note={short.whyMe}>
        <ul className="flex flex-col gap-3">
          {pack.whyMe.map((p, i) => (
            <li key={i} className="summary-pick">
              <p>{p.text}</p>
              <Source line={p.line} quote={p.quote} />
            </li>
          ))}
        </ul>
      </Section>

      {packLeftOut(data).map((line) => (
        <p key={line} className={quiet}>
          {line}
        </p>
      ))}
      <PackDropped dropped={data.dropped} />

      <div>
        <button className="btn btn-secondary" onClick={onDownload}>
          {PACK_DOWNLOAD}
        </button>
      </div>
    </section>
  );
}
