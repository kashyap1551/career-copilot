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
import { ACCESS_CONTACT_ADDRESS, ACCESS_CONTACT_HREF } from "@/lib/shell/feedback";
import { ACCESS_LABEL, ACCESS_NOTE, FORGET_CODE_LABEL, MAX_CODE_CHARS, USE_CODE_LABEL } from "@/lib/ai/accessMessages";

// The small "Access code" box (docs/PLAN-ACCESS-CODE.md, section 3). It appears next to the button that got a 401 (source
// "cv" or "ad"), and the ad box also shows it while a code is kept, so "Forget the code" is always reachable. The typed
// code goes to app/accessFetch.ts (tab storage); nothing is sent until the person presses the real button again.
const button = "btn btn-secondary";
const NO_CODE = () => null;
// CR-126: the approved sentence (CR-123), with its address as a mailto link; the words are ACCESS_NOTE's, cut at the address
const [noteBefore, noteAfter] = ACCESS_NOTE.split(ACCESS_CONTACT_ADDRESS);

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

  return (
    <div className="callout callout-warn flex flex-col gap-2">
      {ui.source === source && ui.message && <p role="alert">{ui.message}</p>}
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={id} className="text-base font-medium">
          {ACCESS_LABEL}
        </label>
        <input
          id={id}
          type="password"
          autoComplete="off"
          maxLength={MAX_CODE_CHARS}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          className="min-w-0"
        />
        <button className={button} onClick={onUse}>
          {USE_CODE_LABEL}
        </button>
        {kept !== null && (
          <button className="btn-quiet" onClick={() => forgetTypedCode(source)}>
            {FORGET_CODE_LABEL}
          </button>
        )}
      </div>
      <p className="small">
        {noteBefore}
        <a href={ACCESS_CONTACT_HREF} className="link inline-block py-2.5">
          {ACCESS_CONTACT_ADDRESS}
        </a>
        {noteAfter}
      </p>
    </div>
  );
}
