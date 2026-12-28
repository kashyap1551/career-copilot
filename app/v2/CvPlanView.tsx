"use client";

// CR-141: "Plan my CV for this ad": one page from a finished result (lib/v2/plan/cvPlan.ts). Nothing is sent and nothing is kept. Every listed line is the CV's or the ad's own words.

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import { LINE_KEY } from "@/lib/v2/live/resultHelpWording";
import { cvPlan, planText, type PlanLine } from "@/lib/v2/plan/cvPlan";
import { EDUCATION_DONE, CLOSE_NOTE } from "@/lib/v2/plan/closeWording";
import * as W from "@/lib/v2/plan/wording";

// Whether the plan is open. It is a step of its own in the browser's history, so that the phone's Back button returns to the result and not to the page before it.
export function useCvPlan() {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const back = () => setOpen(Boolean(window.history.state?.cvPlan));
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  // closing gives the focus back to the button that opened the plan
  useEffect(() => {
    if (!open && opener.current) {
      opener.current.focus();
      opener.current = null;
    }
  }, [open]);
  const show = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    window.history.pushState({ ...window.history.state, cvPlan: true }, "");
    setOpen(true);
  }, []);
  const hide = useCallback(() => {
    if (window.history.state?.cvPlan) window.history.back();
    else setOpen(false);
  }, []);
  // a new result closes the plan without a step back
  const drop = useCallback(() => {
    opener.current = null;
    setOpen(false);
  }, []);
  return { open, show, hide, drop };
}

// the button under a result, with one line that says what comes
export function CvPlanOffer({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" className="btn btn-secondary" data-testid="open-plan" onClick={onOpen}>
        {W.PLAN_BUTTON}
      </button>
      <p className="muted small">{W.PLAN_BUTTON_NOTE}</p>
    </div>
  );
}

const Line = ({ line }: { line: PlanLine }) => (
  <p>
    <span className="muted">{line.id}:</span> {line.text}
  </p>
);

function Part({ id, title, note, none, count, children }: { id: string; title: string; note: string | null; none: string; count: number; children: React.ReactNode }) {
  return (
    <section className="card flex flex-col gap-3" aria-labelledby={id}>
      <h2 id={id} className="result-heading">
        {title}
      </h2>
      {count === 0 ? (
        <p className="muted small">{none}</p>
      ) : (
        <>
          {note && <p className="muted small">{note}</p>}
          <ul className="flex flex-col gap-3">{children}</ul>
        </>
      )}
    </section>
  );
}

export default function CvPlanView({ report, lines, ad, onBack, level = 1 }: { report: LiveReport; lines: PlanLine[]; ad?: string; onBack: () => void; level?: 1 | 2 }) {
  const Title = level === 1 ? "h1" : "h2";
  const plan = cvPlan(report.rows, lines, ad);
  const job = [report.title, report.company].filter(Boolean).join(", ") || null;
  const numbered = [plan.moveUp[0]?.line, plan.newest, plan.close[0], plan.clearer[0]?.lines[0], plan.level[0]?.lines[0], plan.leaveOut[0], plan.dontClaim[0]?.lines[0]].find(Boolean)?.id; // CR-148
  const [copied, setCopied] = useState<boolean | null>(null);
  // the plan starts where it can be read, and the keyboard goes to its heading
  const heading = useCallback((h: HTMLElement | null) => {
    if (!h) return;
    h.focus({ preventScroll: true });
    h.closest(".cv-plan")?.scrollIntoView({ block: "start" });
  }, []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(planText(plan, job));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="cv-plan flex w-full max-w-2xl flex-col gap-4" data-testid="cv-plan">
      <div className="flex flex-col items-start gap-2">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          {W.PLAN_BACK}
        </button>
        <Title ref={heading} tabIndex={-1} className="result-title">
          {W.PLAN_TITLE}
        </Title>
        {job && <p className="muted small">{job}</p>}
        {numbered && <p className="muted small">{LINE_KEY(numbered)}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-secondary" onClick={copy}>
            {W.PLAN_COPY}
          </button>
          <button type="button" className="btn btn-secondary" data-qa-skip="opens the browser's own print window" onClick={() => window.print()}>
            {W.PLAN_PRINT}
          </button>
          <span role="status" className="small">
            {copied === null ? "" : copied ? W.PLAN_COPIED : W.PLAN_COPY_FAILED}
          </span>
        </div>
      </div>
      {plan.first && <p className="card font-medium">{plan.first}</p>}
      <Part id="plan-move" title={W.MOVE_TITLE} note={plan.moveUp.length > 0 ? W.MOVE_NOTE : null} none={W.MOVE_NONE} count={plan.moveUp.length + (plan.newest ? 1 : 0) + plan.close.length}>
        {plan.moveUp.map((m) => (
          <li key={m.line.id} className="flex flex-col gap-1">
            <Line line={m.line} />
            {m.asks.map((q) => (
              <p key={q} className="muted small">
                {W.PLAN_ASKS}: {q}
              </p>
            ))}
          </li>
        ))}
        {plan.newest && (
          <li className="flex flex-col gap-1">
            <Line line={plan.newest} />
            <p className="small">{W.NEWEST_NOTE}</p>
          </li>
        )}
        {plan.close.length > 0 && (
          <li className="flex flex-col gap-1">
            <p className="small">{CLOSE_NOTE}</p>
            {plan.close.map((l) => (
              <Line key={l.id} line={l} />
            ))}
          </li>
        )}
      </Part>
      <Part id="plan-clearer" title={W.CLEARER_TITLE} note={W.CLEARER_NOTE} none={W.CLEARER_NONE} count={plan.clearer.length + plan.level.length}>
        {plan.clearer.map((c) => (
          <li key={c.id} className="flex flex-col gap-1">
            <p className="font-medium">
              {W.PLAN_ASKS}: {c.asks}
            </p>
            {c.lines.map((l) => (
              <Line key={l.id} line={l} />
            ))}
            {c.advice && <p className="small">{W.CLAIM_ADVICE[c.advice]}</p>}
          </li>
        ))}
        {plan.level.map((c) => (
          <li key={c.id} className="flex flex-col gap-1">
            <p className="font-medium">
              {W.PLAN_ASKS}: {c.asks}
            </p>
            {c.lines.map((l) => (
              <Line key={l.id} line={l} />
            ))}
          </li>
        ))}
      </Part>
      <Part id="plan-leave" title={W.LEAVE_TITLE} note={W.LEAVE_NOTE} none={W.LEAVE_NONE} count={plan.leaveOut.length}>
        {plan.leaveOut.map((l) => (
          <li key={l.id}>
            <Line line={l} />
          </li>
        ))}
      </Part>
      <Part id="plan-claim" title={W.CLAIM_TITLE} note={W.CLAIM_NOTE} none={W.CLAIM_NONE} count={plan.dontClaim.length}>
        {plan.dontClaim.map((d) => (
          <li key={d.id} className="flex flex-col gap-1">
            <p className="font-medium">{d.asks}</p>
            {d.lines.map((l) => (
              <Line key={l.id} line={l} />
            ))}
            {!d.years && !d.speak && d.type === "education" && <p className="small">{EDUCATION_DONE}</p>}
            <p className="small">{W.CLAIM_ADVICE[d.years ? "years" : d.speak ? "speak" : d.type]}</p>
          </li>
        ))}
      </Part>
    </div>
  );
}
