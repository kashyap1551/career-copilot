import type { LiveRow } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";

// CR-54 part C: one requirement of the v2 report. CR-55 part C: the reason carries a small label, so a reader can tell the words the AI wrote ("Written by AI") from the words code wrote ("Checked by code").
// Kept apart from V2Live.tsx so a test can draw it without the whole page. DRAFT words in lib/v2/live/wording.ts.

const TONE: Record<LiveRow["status"], string> = { met: "tone-good", partly: "tone-warn", missing: "tone-bad", cant_tell: "muted", unconfirmed: "muted" };

export default function LiveRowView({ row }: { row: LiveRow }) {
  return (
    <li className="live-row card flex flex-col gap-2" data-status={row.status}>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className={`font-semibold ${TONE[row.status]}`}>{L.LIVE_STATUS[row.status]}</span>
        <span className="muted small">{L.LIVE_GROUPS[row.group]}</span>
      </div>
      <p className="font-medium">{row.quote}</p>
      {row.reason && (
        <p>
          {row.reason}{" "}
          {row.reasonBy && (
            <span className="muted small" data-by={row.reasonBy}>
              {row.reasonBy === "ai" ? L.LIVE_BY_AI : L.LIVE_BY_RULE}
            </span>
          )}
        </p>
      )}
      {row.lines.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="muted small">{L.LIVE_CITED}</p>
          <ul className="flex flex-col gap-1">
            {row.lines.map((l) => (
              <li key={l.id} className="small">
                <span className="muted">{l.id}:</span> {l.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}
