"use client";

import { useState, useSyncExternalStore } from "react";
import {
  forgetTypedCode,
  getAccessUi,
  readAccessCode,
  submitTypedCode,
  subscribeAccess,
  type AccessSource,
} from "./accessFetch";
import MailtoText from "./MailtoText";
import { ACCESS_LABEL, ACCESS_NOTE, CODE_KEPT_MESSAGE, CODE_WHERE, FORGET_CODE_LABEL, MAX_CODE_CHARS, USE_CODE_LABEL } from "@/lib/ai/accessMessages";

// The small "Access code" box (docs/PLAN-ACCESS-CODE.md, section 3). It appears next to the button that got a 401 (source
// "cv" or "ad"), and the ad box also shows it while a code is kept, so "Forget the code" is always reachable. The typed
// code goes to app/accessFetch.ts (tab storage); nothing is sent until the person presses the real button again.
const button = "btn btn-secondary";
const NO_CODE = () => null;

// CR-148: until a code is kept or the box is open, say where it comes
export function AccessWhere() {
  const ui = useSyncExternalStore(subscribeAccess, getAccessUi, getAccessUi);
  const kept = useSyncExternalStore(subscribeAccess, () => readAccessCode(), NO_CODE);
  if (kept !== null || ui.source !== null) return null;
  return <p className="muted small">{CODE_WHERE}</p>;
}

export default function AccessBox({ source }: { source: AccessSource }) {
  const ui = useSyncExternalStore(subscribeAccess, getAccessUi, getAccessUi);
  const kept = useSyncExternalStore(subscribeAccess, () => readAccessCode(), NO_CODE);
  const [typed, setTyped] = useState("");
  const shown = ui.source === source || (source === "ad" && kept !== null);
  if (!shown) return null;
  const id = `access-code-${source}`;

  // Click handler: keeps the typed code in this tab, and empties the field.
  function onUse() {
    if (submitTypedCode(source, typed)) setTyped("");
  }

  return <AccessBoxView id={id} kept={kept !== null} message={ui.source === source ? ui.message : null} quiet={ui.source !== null && ui.source !== source} typed={typed} onTyped={setTyped} onUse={onUse} onForget={() => forgetTypedCode(source)} />;
}

type ViewProps = { id: string; kept: boolean; quiet?: boolean; message: string | null; typed: string; onTyped: (value: string) => void; onUse: () => void; onForget: () => void };

// CR-132 (finding F8): once a code is kept there is nothing to type and nothing to ask for: the box says so and offers to forget it. Under a result that had just arrived, the empty field and
// "Needs an access code" read as a failure.
// `quiet`: another box on the page says it already; this one only offers to forget
export function AccessBoxView({ id, kept, quiet = false, message, typed, onTyped, onUse, onForget }: ViewProps) {
  if (kept)
    return (
      <div className="callout flex flex-wrap items-center gap-x-3 small">
        {!quiet && (
          <p role="alert" className="muted">
            {message ?? CODE_KEPT_MESSAGE}
          </p>
        )}
        <button className="btn-quiet" onClick={onForget}>
          {FORGET_CODE_LABEL}
        </button>
      </div>
    );
  return (
    <div className="callout callout-warn flex flex-col gap-2">
      {message && <p role="alert">{message}</p>}
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={id} className="text-base font-medium">
          {ACCESS_LABEL}
        </label>
        <input id={id} type="password" autoComplete="off" maxLength={MAX_CODE_CHARS} value={typed} onChange={(e) => onTyped(e.target.value)} className="min-w-0" />
        <button className={button} onClick={onUse}>
          {USE_CODE_LABEL}
        </button>
      </div>
      <p className="small">
        <MailtoText text={ACCESS_NOTE} />
      </p>
    </div>
  );
}
