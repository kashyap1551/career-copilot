"use client";

// CR-102: the person gives a skill group another name. The new name is saved in this browser by the market view, and the counts follow. A name that cannot be shown as a skill name is said so, and the box stays.

import { useState } from "react";
import * as W from "@/lib/v2/market/wording";

export default function RenameGroup({ name, rename }: { name: string; rename: (from: string, to: string) => boolean }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(name);
  const [bad, setBad] = useState(false);
  if (!open) {
    return (
      <button type="button" className="link small py-1" onClick={() => (setValue(name), setBad(false), setOpen(true))}>
        {W.MARKET_RENAME}
      </button>
    );
  }
  const save = () => (rename(name, value) ? setOpen(false) : setBad(true));
  // no <form>: the site has none (tests/privacyInventory.test.ts); Enter in the box saves, as it would in a form
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col gap-1 small">
        {W.MARKET_RENAME_LABEL}
        <input className="input" value={value} autoFocus onChange={(e) => (setValue(e.target.value), setBad(false))} onKeyDown={(e) => e.key === "Enter" && save()} aria-invalid={bad} />
      </label>
      <button type="button" className="btn btn-secondary" onClick={save}>
        {W.MARKET_RENAME_SAVE}
      </button>
      <button type="button" className="link small py-2" onClick={() => setOpen(false)}>
        {W.MARKET_RENAME_CANCEL}
      </button>
      {bad && (
        <p role="alert" className="callout callout-error w-full">
          {W.MARKET_NAME_BAD}
        </p>
      )}
    </div>
  );
}
