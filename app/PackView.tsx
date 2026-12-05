"use client";

import Link from "next/link";
import { createContext, useContext, useId, useState } from "react";
import type { PackBuild } from "@/lib/engine/packInput";
import { CLAIM_C19, LINK_PRIVACY_NOTICE, PACK_TICK_NEEDED } from "@/lib/privacy/messages";
import { PACK_BUTTON, PACK_GAP_NONE, PACK_HIDE, PACK_LABEL, PACK_NONE_PASSED, PACK_SHORT, PACK_SHOW, PACK_WAITING } from "@/lib/shell/packWording";
import AccessBox from "./AccessBox";
import { createPackRunner, type PackOutcome } from "./pack";
import PackBody, { PackDropped } from "./PackBody";
import ShortNotice from "./ShortNotice";

// CR-32: the interview pack on the page. One pack for the ad on screen, with two places for its button (on the short report and below the CV bullets of
// the full one) and ONE place where it opens, below the short report. The logic is in app/pack.ts. What is shown is held in the page's memory only and
// belongs to what would be sent: another ad, other ticks, a check's answers or "Yes, delete everything" (`resetKey`) take it away, and it does not come
// back without a click. Hiding it keeps it, so showing it again sends nothing.

type Phase = { kind: "idle" } | { kind: "waiting" } | Exclude<PackOutcome, { kind: "access" }>;
type Held = { key: string; phase: Phase; open: boolean };
type Pack = { title: string; panelId: string; phase: Phase; open: boolean; press: () => void };

const PackContext = createContext<Pack | null>(null);

export function PackProvider({ input, title, resetKey, children }: { input: PackBuild; title: string; resetKey: string; children: React.ReactNode }) {
  const panelId = useId();
  const [runner] = useState(() => createPackRunner());
  const [held, setHeld] = useState<Held>({ key: "", phase: { kind: "idle" }, open: false });
  const key = `${resetKey}|${input.kind === "ready" ? JSON.stringify(input.request) : input.kind}`;
  // a pack (or a message) of other input is dropped for good (React's "adjust state while drawing")
  if (held.key !== key && held.phase.kind !== "waiting" && held.phase.kind !== "idle") setHeld({ key, phase: { kind: "idle" }, open: false });
  const phase: Phase = held.key === key || held.phase.kind === "waiting" ? held.phase : { kind: "idle" };
  const open = held.key === key && held.open;

  // Click handler: show or hide a pack that is there (nothing is sent), else one call, and none while one is waiting.
  function press() {
    if (phase.kind === "shown") {
      setHeld({ key, phase, open: !open });
      return;
    }
    const started = runner.press(input);
    if (started === null) return;
    setHeld({ key, phase: { kind: "waiting" }, open: true });
    void started.then((outcome) => setHeld({ key, phase: outcome.kind === "access" ? { kind: "idle" } : outcome, open: true }));
  }

  return <PackContext.Provider value={input.kind === "nothing" ? null : { title, panelId, phase, open, press }}>{children}</PackContext.Provider>;
}

// The notice before the button: the short line, the privacy page's own claim under "Details", and the link.
export function PackNotice() {
  if (useContext(PackContext) === null) return null;
  return (
    <div className="notice muted small">
      <ShortNotice short={PACK_SHORT} full={CLAIM_C19} />
      <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="link">
        {LINK_PRIVACY_NOTICE}
      </Link>
    </div>
  );
}

// The button, drawn twice. "report": the one in the full report also brings the place where the pack opens into view.
export function PackButton({ place }: { place: "summary" | "report" }) {
  const pack = useContext(PackContext);
  if (pack === null) return null;
  const { phase, open, panelId, press } = pack;
  const shown = phase.kind === "shown";

  function onPress() {
    const opening = !(shown && open);
    press();
    if (place === "report" && opening) {
      requestAnimationFrame(() => {
        const panel = document.getElementById(panelId);
        panel?.scrollIntoView({ block: "start" });
        panel?.focus({ preventScroll: true });
      });
    }
  }

  if (phase.kind === "waiting") {
    return (
      <button className="btn btn-primary" disabled>
        {PACK_WAITING}
      </button>
    );
  }
  return (
    <button className={shown ? "btn btn-secondary" : "btn btn-primary"} aria-expanded={shown && open} aria-controls={panelId} onClick={onPress}>
      {shown ? (open ? PACK_HIDE : PACK_SHOW) : PACK_BUTTON}
    </button>
  );
}

// The block of the full report: notice and button, below the CV bullets.
export function PackOffer({ children }: { children: React.ReactNode }) {
  if (useContext(PackContext) === null) return null;
  return <div className="pack-offer stack">{children}</div>;
}

// Where the pack opens, and where everything a press leads to is said.
export function PackPanel() {
  const pack = useContext(PackContext);
  if (pack === null) return null;
  const { phase, open, panelId, title } = pack;
  return (
    <div id={panelId} tabIndex={-1} className="pack-panel">
      {phase.kind === "tick" && (
        <p role="alert" className="small error-text">
          {PACK_TICK_NEEDED}
        </p>
      )}
      {phase.kind === "failed" && (
        <p role="alert" className="callout callout-error">
          {phase.line}
        </p>
      )}
      {phase.kind === "waiting" && (
        <p role="status" className="muted small">
          {PACK_WAITING}
        </p>
      )}
      {phase.kind === "none-passed" && (
        <div className="stack">
          <p role="status" className="callout callout-warn">
            {PACK_NONE_PASSED}
          </p>
          <PackDropped dropped={phase.dropped} />
        </div>
      )}
      {phase.kind === "shown" && open && <PackBody title={title} data={phase.data} label={PACK_LABEL} gapNone={PACK_GAP_NONE} />}
      <AccessBox source="pack" />
    </div>
  );
}
