// CR-87: the advice for one ad's gaps, as checked by code (lib/v2/market/gapCheck.ts). The CV line shown is the CV's own. Everything is labelled as advice.
// CR-107: the quoted CV line sits behind a toggle, closed ("From your CV"); the advice itself is what is seen first.

import type { ReactNode } from "react";
import type { MarketPlan } from "@/lib/v2/market/saved";
import * as W from "@/lib/v2/market/wording";

export default function PlanView({ plan, label, under }: { plan: MarketPlan; label: string; under?: (requirementId: string) => ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="callout callout-warn small">{label}</p>
      {plan.rejected > 0 && <p className="muted small">{W.MARKET_LEFT_OUT(plan.rejected)}</p>}
      {plan.items.map((item) => (
        <div key={item.id} className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
          <h3 className="font-medium">
            {item.summary} <span className="muted small">({item.status === "partly" ? W.MARKET_PARTLY : W.MARKET_MISSING})</span>
          </h3>
          {!item.answered ? (
            <p className="muted small">{W.MARKET_NOT_ANSWERED}</p>
          ) : (
            <>
              <p className="small font-medium">{W.MARKET_CLOSEST}</p>
              {item.closest ? (
                <details className="from-cv small">
                  <summary className="muted">{W.MARKET_FROM_CV}</summary>
                  <blockquote className="border-l-2 border-[var(--accent)] pl-3">“{item.closest.text}”</blockquote>
                </details>
              ) : (
                <p className="muted small">{W.MARKET_NO_CLOSEST}</p>
              )}
              {/* CR-132: "but it can show the kind of work" speaks of a project, so it is said only where one is shown */}
              {item.years && <p className="muted small">{item.years === "only" || !item.project ? W.MARKET_YEARS_ONLY : W.MARKET_YEARS_SOME}</p>}
              {item.project && (
                <>
                  <p className="small font-medium">{W.MARKET_PROJECT(item.project.weeks)}</p>
                  <p className="small">{item.project.title}</p>
                  <ol className="small list-decimal pl-5">
                    {item.project.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </>
              )}
              {item.say.length > 0 && (
                <>
                  <p className="small font-medium">{W.MARKET_SAY}</p>
                  <p className="small">{item.say.join(" ")}</p>
                </>
              )}
            </>
          )}
          {under?.(item.id)}
        </div>
      ))}
    </div>
  );
}
