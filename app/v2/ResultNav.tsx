"use client";

import Link from "next/link";
import { useRef } from "react";
import BrandMark from "../BrandMark";
import ThemeToggle from "../ThemeToggle";
import Icon from "./Icons";
import { useSwitches } from "./market/MarketSwitch";
import { ATS_TITLE } from "@/lib/v2/ats/wording";
import { LINK_PRIVACY } from "@/lib/privacy/messages";
import * as L from "@/lib/v2/live/wording";

// CR-65 B3 and B6: the sidebar of the result, as in the app mockups, with only the places version 2 has: a new check, your fit (where you are) and privacy (in a new tab: the report is not saved, so leaving
// the page would lose it). The Light, Dark, System choice stays within reach. On a phone it folds behind a menu button, as in Pipefinch: a drawer, closed by its button, Escape or a tap outside.

function Places({ onNew }: { onNew: () => void }) {
  const ats = useSwitches().ats; // CR-133: the CV file check, in a new tab for the same reason as Privacy
  return (
    <nav className="side" aria-label={L.LIVE_NAV_NAME}>
      <p className="side-brand">
        <BrandMark size={30} />
        {L.LIVE_TITLE}
      </p>
      <button type="button" className="side-item" onClick={onNew}>
        <Icon name="plus" />
        {L.LIVE_NAV_NEW}
      </button>
      <span className="side-item" aria-current="page">
        <Icon name="fit" />
        {L.LIVE_NAV_FIT}
      </span>
      {ats && (
        <Link href="/v2/ats" target="_blank" rel="noopener noreferrer" prefetch={false} className="side-item">
          <Icon name="file" />
          {ATS_TITLE}
        </Link>
      )}
      <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="side-item">
        <Icon name="privacy" />
        {LINK_PRIVACY}
      </Link>
      <div className="side-foot">
        <div className="side-theme">
          <ThemeToggle />
        </div>
        <div className="side-proof">
          <p className="side-proof-title">{L.LIVE_PROOF_TITLE}</p>
          <p className="muted">{L.LIVE_PROOF_LINE}</p>
        </div>
      </div>
    </nav>
  );
}

export default function ResultNav({ onNew }: { onNew: () => void }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();
  return (
    <>
      <div className="side-wide">
        <Places onNew={onNew} />
      </div>
      <div className="side-bar">
        <span className="brand">
          <BrandMark size={24} />
          {L.LIVE_TITLE}
        </span>
        <button type="button" className="icon-button" aria-label={L.LIVE_MENU} onClick={() => drawer.current?.showModal()}>
          <Icon name="menu" />
        </button>
      </div>
      <dialog ref={drawer} className="side-drawer" aria-label={L.LIVE_MENU} onClick={(e) => e.target === drawer.current && close()}>
        <button type="button" className="icon-button side-close" aria-label={L.LIVE_MENU_CLOSE} onClick={close}>
          <Icon name="missing" />
        </button>
        <Places
          onNew={() => {
            close();
            onNew();
          }}
        />
      </dialog>
    </>
  );
}
