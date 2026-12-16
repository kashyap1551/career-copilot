// CR-90: the interview questions of one ad, as checked by code (lib/v2/interview/check.ts). Every CV line shown is the CV's own, with its number.
// CR-107: help first, proof on demand. The owner's sentence is said once, above the questions. Each question shows a small tag and the requirement's words, then its hints; the CV line behind a hint is one
// toggle away ("From your CV", a details element: keyboard and screen reader work without a script).
// CR-117: a point with no hint (the hint rule refused it, the line is the CV's own) has its toggle open: the line is all there is to read.

import type { ReactNode } from "react";
import * as W from "@/lib/v2/interview/wording";
import type { MarketInterview } from "@/lib/v2/market/saved";

const TAG = { met: W.INTERVIEW_TAG_STRENGTH, partly: W.INTERVIEW_TAG_PARTLY, missing: W.INTERVIEW_TAG_GAP };

// CR-98: the questions are headings one level under what stands above them: in the Market view an h3, under a result an h3, on the example page only the h1.
export default function InterviewView({ prep, label, level: Question = "h4", under }: { prep: MarketInterview; label: string; level?: "h2" | "h3" | "h4"; under?: (questionId: string) => ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="callout callout-warn small">{label}</p>
      {prep.dropped > 0 && <p className="muted small">{W.INTERVIEW_DROPPED(prep.dropped, prep.asked)}</p>}
      {prep.rejected > 0 && <p className="muted small">{W.INTERVIEW_LEFT_OUT(prep.rejected)}</p>}
      {prep.items.length > 0 && <p className="small font-medium">{W.INTERVIEW_OWN_WORDS}</p>}
      <ol className="flex flex-col gap-4" data-testid="interview-questions">
        {prep.items.map((q) => (
          <li key={q.id} className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
            <Question className="font-medium">{q.question}</Question>
            <p className="muted small">
              <span className="pill" data-tone={q.status}>
                {TAG[q.status]}
              </span>{" "}
              {q.quote}
            </p>
            {q.outline.length === 0 ? (
              <p className="muted small">{W.INTERVIEW_NO_LINE}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {q.outline.map((line) => (
                  <li key={line.id} className="small border-l-2 border-[var(--accent)] pl-3">
                    {line.say && <p>{line.say}</p>}
                    <details className="from-cv" open={!line.say}>
                      <summary className="muted">{W.INTERVIEW_FROM_CV}</summary>
                      <p className="muted">
                        {W.INTERVIEW_LINE(line.id)}: “{line.text}”
                      </p>
                    </details>
                  </li>
                ))}
              </ul>
            )}
            {under?.(q.id)}
          </li>
        ))}
      </ol>
    </div>
  );
}
