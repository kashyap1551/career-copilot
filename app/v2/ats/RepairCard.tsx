// CR-133 (part 6): above the checks: what to repair first and how, and after a second file what changed. Pure display of the checks' own results and words.

import { compareReports, repairFirst } from "@/lib/v2/ats/repair";
import * as R from "@/lib/v2/ats/repairWording";
import type { AtsReport, CheckId } from "@/lib/v2/ats/types";
import { ATS_CHECK_TITLE } from "@/lib/v2/ats/wording";

export type Before = { file: string; report: AtsReport };

const names = (ids: CheckId[]) => ids.map((id) => ATS_CHECK_TITLE[id]).join(", ");

function Changes({ report, before }: { report: AtsReport; before: Before }) {
  const { better, worse, left } = compareReports(before.report, report);
  return (
    <div className="flex flex-col gap-1" data-testid="ats-compared">
      <p className="small muted break-all">{R.COMPARED(before.file)}</p>
      {better.length > 0 && <p className="font-medium">{R.BETTER(names(better))}</p>}
      {worse.length > 0 && <p className="font-medium">{R.WORSE(names(worse))}</p>}
      {better.length === 0 && worse.length === 0 && <p>{R.SAME}</p>}
      {left.length > 0 && <p className="small">{R.LEFT(names(left))}</p>}
    </div>
  );
}

export default function RepairCard({ report, before }: { report: AtsReport; before: Before | null }) {
  const first = repairFirst(report);
  return (
    <section aria-labelledby="ats-repair" className="card flex flex-col gap-3">
      <h2 id="ats-repair" className="section-title">
        {R.REPAIR_FIRST}
      </h2>
      {before && <Changes report={report} before={before} />}
      {!first ? (
        <p>{R.REPAIR_NONE}</p>
      ) : (
        <>
          <h3 className="font-semibold">{ATS_CHECK_TITLE[first.id]}</h3>
          <p>{first.said}</p>
          {first.fix && <p>{first.fix}</p>}
          <details className="words-help">
            <summary>{R.REPAIR_APP_TITLE}</summary>
            {R.REPAIR_STEPS[first.id] && (
              <ul className="flex list-disc flex-col gap-1 pl-5">
                {R.REPAIR_STEPS[first.id]!.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            )}
            <p className="font-medium">{R.SAVE_AGAIN_TITLE}</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {R.SAVE_AGAIN.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </details>
        </>
      )}
      <label htmlFor="ats-file" className="btn btn-secondary cursor-pointer self-start">
        {R.AGAIN_BUTTON}
      </label>
    </section>
  );
}
