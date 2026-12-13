// CR-90: the interview questions of one ad, as checked by code (lib/v2/interview/check.ts). Every CV line shown is the CV's own, with its number. Every outline carries the owner's sentence.

import type { ReactNode } from "react";
import * as W from "@/lib/v2/interview/wording";
import type { MarketInterview } from "@/lib/v2/market/saved";

const SHOWN = { met: W.INTERVIEW_STRENGTH, partly: W.INTERVIEW_PARTLY, missing: W.INTERVIEW_MISSING };

export default function InterviewView({ prep, label, under }: { prep: MarketInterview; label: string; under?: (questionId: string) => ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="callout callout-warn small">{label}</p>
      {prep.dropped > 0 && <p className="muted small">{W.INTERVIEW_DROPPED(prep.dropped, prep.asked)}</p>}
      {prep.rejected > 0 && <p className="muted small">{W.INTERVIEW_LEFT_OUT(prep.rejected)}</p>}
      <ol className="flex flex-col gap-4" data-testid="interview-questions">
        {prep.items.map((q) => (
          <li key={q.id} className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
            <h4 className="font-medium">{q.question}</h4>
            <p className="muted small">
              {SHOWN[q.status]}. {W.INTERVIEW_ASKS}: “{q.quote}”
            </p>
            <p className="small font-medium">{W.INTERVIEW_OWN_WORDS}</p>
            {q.outline.length === 0 ? (
              <p className="muted small">{W.INTERVIEW_NO_LINE}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {q.outline.map((line) => (
                  <li key={line.id} className="small border-l-2 border-[var(--accent)] pl-3">
                    {line.say && <p>{line.say}</p>}
                    <p className="muted">
                      {W.INTERVIEW_LINE(line.id)}: “{line.text}”
                    </p>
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
