// CR-120: the report of the CV file check (the seven checks and what software reads), shown by the check page and, prepared in advance on an invented CV, by /demo. Pure display: no state, no request.
// `level` is the heading level of its two sections (their checks are one level lower), so that the demo can place it under its own heading.

import type { AtsReport, Status } from "@/lib/v2/ats/types";
import * as W from "@/lib/v2/ats/wording";
import ToneIcon from "../../ToneIcon";
import type { Tone } from "../../tone";

// the drawing beside the word, and the pill's colour (app/globals.css). Colour is never the only sign: the word says it.
const TONE: Record<Status, Tone> = { pass: "good", look: "part", problem: "gap", skipped: "unsure" };
const PILL: Record<Status, string | undefined> = { pass: "met", look: "partly", problem: "missing", skipped: undefined };

export default function AtsReportView({ report, level = "h2", announce = true }: { report: AtsReport; level?: "h2" | "h3"; announce?: boolean }) {
  const Section = level;
  const Item = level === "h2" ? "h3" : "h4";
  const count = (status: Status) => report.checks.filter((c) => c.status === status).length;
  return (
    <>
      <section aria-labelledby="ats-checks" className="card flex flex-col gap-3">
        <Section id="ats-checks" className="section-title">
          {W.ATS_CHECKS_TITLE}
        </Section>
        <p role={announce ? "status" : undefined} className="font-medium">
          {W.ATS_COUNTS(count("pass"), count("look"), count("problem"))}
        </p>
        <ul className="flex flex-col gap-3" data-testid="ats-checks">
          {report.checks.map((c) => (
            <li key={c.id} data-check={c.id} data-status={c.status} className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <Item className="font-semibold">{W.ATS_CHECK_TITLE[c.id]}</Item>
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
        <Section id="ats-sees" className="section-title">
          {W.ATS_SEES_TITLE}
        </Section>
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
  );
}
