import type { LiveRow } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import Icon, { type IconName } from "./Icons";

// CR-54 part C: one requirement of the v2 report. CR-55 part C: the reason carries a small label, so a reader can tell the words the AI wrote ("Written by AI") from the words code wrote ("Checked by code").
// Kept apart from V2Live.tsx so a test can draw it without the whole page. DRAFT words in lib/v2/live/wording.ts.
// CR-65: a row of the list, as in the mockup: the status as an icon tile, the ad's words, the CV lines as proof, then the reason; the status word on the right. The colour never stands without the word.

const ICON: Record<LiveRow["status"], IconName> = { met: "met", partly: "partly", missing: "missing", cant_tell: "unsure", unconfirmed: "unsure" };

export default function LiveRowView({ row }: { row: LiveRow }) {
  return (
    <li className="live-row" data-status={row.status}>
      <span className="tile tile-small" data-tone={row.status}>
        <Icon name={ICON[row.status]} />
      </span>
      <p className="muted live-row-group">{L.LIVE_GROUPS[row.group]}</p>
      <span className="pill" data-tone={row.status}>
        {L.LIVE_STATUS[row.status]}
      </span>
      <div className="live-row-text">
        <p className="font-medium">{row.quote}</p>
        {row.lines.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="muted small">{L.LIVE_CITED}</p>
            <ul className="flex flex-col gap-1">
              {row.lines.map((l) => (
                <li key={l.id}>
                  <span className="muted">{l.id}:</span> {l.text}
                </li>
              ))}
            </ul>
          </div>
        )}
        {row.typo !== undefined && <p className="muted small">{L.LIVE_TYPO_NOTE(row.typo)}</p>}
        {row.reason && (
          <p className="muted small">
            {row.reason}{" "}
            {row.reasonBy && (
              <span className="by-label" data-by={row.reasonBy}>
                {row.reasonBy === "ai" ? L.LIVE_BY_AI : L.LIVE_BY_RULE}
              </span>
            )}
          </p>
        )}
      </div>
    </li>
  );
}
