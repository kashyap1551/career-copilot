"use client";

import { useId, useState } from "react";
import { NOTE_MAX, STATUSES, type Application, type Status } from "@/lib/saved/applications";
import * as words from "@/lib/shell/boardWording";
import { DELETE_AD_QUESTION } from "@/lib/shell/boardWording";
import { BOARD_EMPTY_ON } from "@/lib/shell/switchedWording";
import { boardCsv, countByStatus, rowsWithStatus, type BoardRow, type Filter } from "./board";
import { LinkedInOff, LinkedInPeople } from "./LinkedIn";
import { useSwitchedOn } from "./SwitchedOn";
import { toneOfLabel } from "./tone";
import ToneIcon from "./ToneIcon";

// CR-36 C: the board as it is drawn, for the page and the demo. It keeps nothing itself: a click hands the change to `onSave` or `onDelete`, which the
// caller gives. Changes in a row are kept only after its "Save"; a saved ad is deleted only after the question. `readOnly` (the demo): the values as
// words, nothing to type in, save or delete, and the LinkedIn button is off. The CSV file is made in the browser from the rows on this page.

const quiet = "muted small";

type Props = {
  rows: BoardRow[];
  readOnly?: boolean;
  onSave: (id: string, application: Application) => Promise<string>; // gives back the line to show under the row
  onDelete: (id: string) => Promise<string>; // gives back the line to show over the board
};

const same = (a: Application, b: Application) => a.status === b.status && a.nextStepDate === b.nextStepDate && a.note === b.note;

function Fields({ row, onSave }: { row: BoardRow; onSave: Props["onSave"] }) {
  const id = useId();
  const kept: Application = { status: row.status, nextStepDate: row.nextStepDate, note: row.note };
  const [draft, setDraft] = useState<Application | null>(null);
  const [line, setLine] = useState<{ text: string; of: Application } | null>(null);
  const [busy, setBusy] = useState(false);
  const shown = draft ?? kept;
  const changed = !same(shown, kept);
  const change = (over: Partial<Application>) => {
    setDraft({ ...shown, ...over });
    setLine(null);
  };
  async function save() {
    setBusy(true);
    const text = await onSave(row.id, shown);
    setLine({ text, of: shown });
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1" htmlFor={`${id}-status`}>
          <span className="small font-medium">{words.LABEL_STATUS}</span>
          <select id={`${id}-status`} value={shown.status} onChange={(e) => change({ status: e.target.value as Status })}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {words.STATUS_WORDS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1" htmlFor={`${id}-date`}>
          <span className="small font-medium">{words.LABEL_NEXT_STEP}</span>
          <input id={`${id}-date`} type="date" value={shown.nextStepDate ?? ""} onChange={(e) => change({ nextStepDate: e.target.value || null })} />
        </label>
      </div>
      <div className="flex flex-col gap-1">
        <label className="small font-medium" htmlFor={`${id}-note`}>
          {words.LABEL_NOTE}
        </label>
        <textarea id={`${id}-note`} className="w-full" rows={2} maxLength={NOTE_MAX} aria-describedby={`${id}-count`} value={shown.note} onChange={(e) => change({ note: e.target.value })} />
        <p id={`${id}-count`} className={quiet}>
          {words.noteCount(shown.note.length)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-secondary" disabled={busy || !changed} onClick={save}>
          {words.ROW_SAVE}
        </button>
        <p role="status" className={quiet}>
          {line && same(line.of, shown) ? line.text : ""}
        </p>
      </div>
    </div>
  );
}

function Kept({ row }: { row: BoardRow }) {
  return (
    <div className="small flex flex-col gap-1">
      <p>
        {words.LABEL_STATUS}: {words.STATUS_WORDS[row.status]}
      </p>
      {row.nextStepDate && (
        <p>
          {words.LABEL_NEXT_STEP}: {row.nextStepDate}
        </p>
      )}
      {row.note && (
        <p className="break-words">
          {words.LABEL_NOTE}: {row.note}
        </p>
      )}
    </div>
  );
}

function download(rows: BoardRow[]) {
  const url = URL.createObjectURL(new Blob([boardCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = words.CSV_FILE_NAME;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function ApplicationsBoard({ rows, readOnly = false, onSave, onDelete }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [asking, setAsking] = useState<string | null>(null);
  const [line, setLine] = useState("");
  const switchedOn = useSwitchedOn(); // CR-63
  const counts = countByStatus(rows);
  const shown = rowsWithStatus(rows, filter);

  async function remove(id: string) {
    setAsking(null);
    setLine(await onDelete(id));
  }

  return (
    <div className="stack">
      <p role="status" className={`${quiet} empty:hidden`}>
        {line}
      </p>
      {rows.length === 0 ? (
        <p>{switchedOn ? BOARD_EMPTY_ON : words.BOARD_EMPTY}</p>
      ) : (
        <>
          <div role="group" aria-label={words.FILTER_LABEL} className="flex flex-wrap gap-2">
            {(["all", ...STATUSES] as const).map((f) => (
              <button key={f} type="button" className={filter === f ? "btn btn-primary" : "btn btn-secondary"} aria-pressed={filter === f} data-qa-skip={filter === f ? "already the chosen filter, and marked so" : undefined} onClick={() => setFilter(f)}>
                {words.filterWords(f === "all" ? words.FILTER_ALL : words.STATUS_WORDS[f], counts[f])}
              </button>
            ))}
          </div>
          <div>
            <button type="button" className="btn btn-secondary" onClick={() => download(rows)}>
              {words.DOWNLOAD_CSV}
            </button>
          </div>
          {shown.length === 0 && <p className={quiet}>{words.FILTER_NONE}</p>}
          <ul className="board flex flex-col gap-4">
            {shown.map((r) => (
              <li key={r.id} className="card board-row flex flex-col gap-3">
                <div className="flex flex-col items-start gap-1">
                  <h2 className="font-semibold break-words">{r.title}</h2>
                  {r.company && <p className="break-words">{r.company}</p>}
                  {r.fit ? (
                    <span className={`chip tone-${toneOfLabel(r.fit)}`}>
                      <ToneIcon tone={toneOfLabel(r.fit)} />
                      Fit: {r.fit}
                    </span>
                  ) : (
                    <p className={quiet}>{r.fitError ?? words.FIT_NOT_SHOWN}</p>
                  )}
                  {r.oldReading && <p className={quiet}>{r.oldReading}</p>}
                  <p className={quiet}>{words.savedOn(r.savedOn)}</p>
                </div>
                {readOnly ? <Kept row={r} /> : <Fields row={r} onSave={onSave} />}
                {readOnly ? <LinkedInOff company={r.company} /> : <LinkedInPeople company={r.company} />}
                {!readOnly &&
                  (asking === r.id ? (
                    <div className="small flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>{DELETE_AD_QUESTION}</span>
                      <button type="button" className="btn-text-danger" onClick={() => remove(r.id)}>
                        {words.DELETE_AD_YES}
                      </button>
                      <button type="button" className="btn-text" onClick={() => setAsking(null)}>
                        {words.DELETE_AD_CANCEL}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <button type="button" className="btn-text-danger" onClick={() => setAsking(r.id)}>
                        {words.ROW_DELETE}
                      </button>
                    </div>
                  ))}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
