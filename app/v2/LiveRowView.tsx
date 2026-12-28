import type { LiveRow } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import { cutLine } from "@/lib/v2/live/cutLine";
import { saysNothingNew } from "@/lib/v2/live/saysNothingNew";
import { rowNote } from "@/lib/v2/live/rowNote";
import { NOTE_LEVEL } from "@/lib/v2/live/rowNoteWording";
import { LEVEL_NOT_STATED } from "@/lib/v2/plan/closeWording";
import Icon, { type IconName } from "./Icons";

// CR-54 part C: one requirement of the v2 report. CR-55 part C: the reason carries a small label, so a reader can tell the words the AI wrote ("Written by AI") from the words code wrote ("Checked by code").
// Kept apart from V2Live.tsx so a test can draw it without the whole page. DRAFT words in lib/v2/live/wording.ts.
// CR-65: a row of the list, as in the mockup: the status as an icon tile, the ad's words, the CV lines as proof, then the reason; the status word on the right. The colour never stands without the word.

const ICON: Record<LiveRow["status"], IconName> = { met: "met", partly: "partly", missing: "missing", cant_tell: "unsure", unconfirmed: "unsure" };

export default function LiveRowView({ row }: { row: LiveRow }) {
  // CR-81 (1): a reason written by the AI or by a person (the demo's prepared ones carry no label) is not shown when it only repeats the CV line shown above it (lib/v2/live/saysNothingNew.ts); a reason code wrote always stays
  const reason = row.reason && !(row.reasonBy !== "code" && saysNothingNew(row.reason, row.lines)) ? row.reason : "";
  const note = rowNote(row); // CR-137: what the status needs beside it
  return (
    <li className="live-row" data-status={row.status} id={`req-${row.id}`} tabIndex={-1}>
      <span className="tile tile-small" data-tone={row.status}>
        <Icon name={ICON[row.status]} />
      </span>
      <p className="muted live-row-group">{L.LIVE_GROUPS[row.group]}</p>
      <span className="pill" data-tone={row.status}>
        {L.LIVE_STATUS[row.status]}
        {/* CR-150: the status and the count stay (CR-137); the word says what it rests on */}
        {row.status === "met" && note === NOTE_LEVEL && ` · ${LEVEL_NOT_STATED}`}
      </span>
      <div className="live-row-text">
        <p className="font-medium">{row.quote}</p>
        {row.lines.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="muted small">{L.LIVE_CITED}</p>
            <ul className="flex flex-col gap-1">
              {row.lines.map((l) => {
                const cut = cutLine(l.text); // CR-107: a long line shows its first words; the whole line is one toggle away
                return (
                  <li key={l.id}>
                    <span className="muted">{l.id}:</span> {cut ?? l.text}
                    {cut !== null && (
                      <details className="from-cv">
                        <summary className="muted">{L.LIVE_SHOW_FULL_LINE}</summary>
                        <p>{l.text}</p>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {row.typo !== undefined && <p className="muted small">{L.LIVE_TYPO_NOTE(row.typo)}</p>}
        {reason && (
          <p className="muted small">
            {reason}{" "}
            {row.reasonBy && (
              <span className="by-label" data-by={row.reasonBy}>
                {row.reasonBy === "ai" ? L.LIVE_BY_AI : L.LIVE_BY_RULE}
              </span>
            )}
          </p>
        )}
        {/* CR-140: both numbers, when the reason above is not already that sentence; on a Missing row also the CV line the number stands in, which no list above shows */}
        {row.years && row.years.sentence !== reason && (
          <p className="muted small">
            {row.years.sentence} <span className="by-label" data-by="code">{L.LIVE_BY_RULE}</span>
          </p>
        )}
        {row.years &&
          row.status === "missing" &&
          [row.years.line, ...(row.years.more ?? [])].map((l) => (
            <p key={l.id} className="muted small">
              <span className="muted">{l.id}:</span> {cutLine(l.text) ?? l.text}
            </p>
          ))}
        {note && <p className="muted small">{note}</p>}
      </div>
    </li>
  );
}
