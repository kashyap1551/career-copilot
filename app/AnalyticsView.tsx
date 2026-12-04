"use client";

import { useId, useState } from "react";
import { ANALYTICS_BUTTON_CLOSE, ANALYTICS_BUTTON_OPEN } from "@/lib/saved/messages";
import type { Analytics, AnalyticsLine, AnalyticsOutcome } from "./analytics";

// Step 8.2 (docs/PLAN-8.2.md sections 2 and 6): the analytics, drawn. The shell keeps only the open or closed state; the open body is a pure component.
// Every sentence comes from lib/saved/messages.ts or from the analytics' own lines; nothing is written here. A level line carries one plain bar, a
// decoration marked aria-hidden: the printed line says the same in words and numbers, so nothing is carried by colour or length alone. Nothing is
// copied, saved, downloaded or sent.

// CR-9: the ST-8 look (the shared classes and colour tokens of app/globals.css, so light and dark follow the page from its first drawing).
const quiet = "muted small";
const button = "btn btn-secondary";
const lineClass: Record<AnalyticsLine["kind"], string | undefined> = {
  basis: quiet,
  note: quiet,
  heading: "mt-2 border-t border-[var(--line-soft)] pt-4 font-semibold",
  level: undefined,
  skill: undefined,
  plain: undefined,
};

// The width of a bar: n of `of`, in percent (a drawing of a count; the printed number is always the count).
const widthOf = (n: number, of: number) => (of > 0 ? Number(((n / of) * 100).toFixed(2)) : 0);

export function AnalyticsOpen({ analytics, id }: { analytics: Analytics; id?: string }) {
  return (
    <section id={id} aria-label={analytics.title} className="card stack">
      <h2 className="section-title">{analytics.title}</h2>
      <ul className="flex flex-col gap-2">
        {analytics.lines.map((line, i) => (
          <li key={`${i}-${line.text}`} data-kind={line.kind} className={lineClass[line.kind]}>
            {line.text}
            {line.bar && (
              <div aria-hidden="true" data-bar={`${line.bar.n}/${line.bar.of}`} className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--line-soft)]">
                <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${widthOf(line.bar.n, line.bar.of)}%` }}></div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

// The shell the page mounts only while the report exists, so the block that goes away and comes back starts closed.
export default function AnalyticsView({ outcome }: { outcome: AnalyticsOutcome }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  if (outcome.kind === "none") return null;
  if (outcome.kind === "failed") return <p className={quiet}>{outcome.line}</p>;

  return (
    <div className="flex flex-col gap-2">
      <div>
        <button className={button} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
          {open ? ANALYTICS_BUTTON_CLOSE : ANALYTICS_BUTTON_OPEN}
        </button>
      </div>
      {open && <AnalyticsOpen id={id} analytics={outcome.analytics} />}
    </div>
  );
}
