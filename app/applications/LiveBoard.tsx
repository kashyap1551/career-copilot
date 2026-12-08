"use client";

import { useMemo, useState } from "react";
import { skills } from "@/fixtures/skills";
import type { Application } from "@/lib/saved/applications";
import { AD_GONE, deleteStatus, saveStatus } from "@/lib/saved/messages";
import { builtFromSaved } from "@/lib/saved/profile";
import { deleteJob, listJobs, saveApplication, type SavedContext } from "@/lib/saved/saved";
import type { SavedProfile } from "@/lib/saved/types";
import { listNotice } from "@/lib/saved/ui";
import * as words from "@/lib/shell/boardWording";
import { BOARD_NO_PROFILE_ON } from "@/lib/shell/switchedWording";
import ApplicationsBoard from "../ApplicationsBoard";
import { boardRows } from "../board";
import { useSwitchedOn } from "../SwitchedOn";
import { useSaved, type Saved } from "../useSaved";

// CR-36 C: the applications board of this browser. It reads what is saved here (app/useSaved.ts, read only) and writes only after a click: "Save" in a row
// and "Yes, delete it". Nothing is sent anywhere. As on the first screen, a saved profile is used for the fit levels only after a click.

const quiet = "muted small";

function Board({ saved, ctx }: { saved: Saved; ctx: SavedContext }) {
  const { state, setAds } = saved;
  const [using, setUsing] = useState<SavedProfile | null>(null);
  const switchedOn = useSwitchedOn(); // CR-63
  const profile = useMemo(() => (using ? builtFromSaved(using) : null), [using]);
  const list = state.phase === "ready" ? state.ads.list : null;
  const rows = useMemo(() => (list ? boardRows(list, profile, skills, ctx.stamps) : []), [list, profile, ctx]);
  if (state.phase !== "ready") return null;
  const { offer, record, ads } = state;
  const notice = listNotice(ads.corrupted, ads.newer);

  async function refresh() {
    const listed = await listJobs(ctx); // a READ, after a click changed what is saved
    if (listed.ok) setAds({ list: listed.jobs, corrupted: listed.corrupted, newer: listed.newer });
  }

  // Click handler: the ONLY place a status, date or note is saved.
  async function onSaveRow(id: string, application: Application) {
    const result = await saveApplication(ctx, id, application);
    await refresh();
    return result.ok && !result.found ? AD_GONE : saveStatus(result);
  }

  // Click handler (after the question): delete ONE saved ad, with its status, date and note.
  async function onDeleteAd(id: string) {
    const result = await deleteJob(ctx, id);
    await refresh();
    return deleteStatus(result, "ad");
  }

  return (
    <div className="stack">
      {using ? (
        <p className={quiet}>{words.BOARD_PROFILE_USED}</p>
      ) : offer.kind === "offer" && record ? (
        <div className="card small flex flex-col gap-3">
          <p className="font-medium">{offer.headline}</p>
          <div>
            <button type="button" className="btn btn-secondary" onClick={() => setUsing(record)}>
              {words.BOARD_USE_PROFILE}
            </button>
          </div>
        </div>
      ) : offer.kind === "problem" ? (
        <p className={quiet}>{offer.message}</p>
      ) : (
        <p className={quiet}>{switchedOn ? BOARD_NO_PROFILE_ON : words.BOARD_NO_PROFILE}</p>
      )}
      {notice && (
        <ul className={`list-disc pl-5 ${quiet}`}>
          {notice.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <ApplicationsBoard rows={rows} onSave={onSaveRow} onDelete={onDeleteAd} />
    </div>
  );
}

export default function LiveBoard() {
  const saved = useSaved();
  const { state } = saved;
  if (state.phase !== "ready") return null; // a moment, while this browser's saved data is read
  if (!state.available || !state.ctx) return <p className={quiet}>{state.offer.kind === "unavailable" ? state.offer.message : null}</p>;
  return <Board saved={saved} ctx={state.ctx} />;
}
