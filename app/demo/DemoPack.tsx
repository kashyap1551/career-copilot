"use client";

import { createContext, useContext, useId, useMemo, useState } from "react";
import { DEMO_BULLETS_LABEL } from "@/lib/demo/messages";
import { parsePreparedPacks, type PreparedPackFile } from "@/lib/demo/preparedPack";
import file from "@/lib/demo/preparedPacks.json";
import type { PackBuild } from "@/lib/engine/packInput";
import type { Job } from "@/lib/engine/types";
import { DEMO_PACK_NO_ADVICE, DEMO_PACK_NONE, DEMO_PACK_SHOW, PACK_HIDE } from "@/lib/shell/packWording";
import PackBody from "../PackBody";
import { demoPack, type DemoPackState } from "./preparedPack";

// CR-32: the interview pack of the demo: written in advance and part of this page, so there is no notice, no tick and nothing to send. A button shows it
// when the ad on screen has one; otherwise one line says there is none.

export const PREPARED_PACKS = parsePreparedPacks(file);

type Demo = { state: DemoPackState; open: boolean; toggle: () => void; title: string; panelId: string };
const DemoPackContext = createContext<Demo | null>(null);

export function DemoPackProvider({ job, input, title, prepared = PREPARED_PACKS, children }: { job: Job; input: PackBuild; title: string; prepared?: PreparedPackFile | null; children: React.ReactNode }) {
  const panelId = useId();
  const state = useMemo(() => demoPack(prepared, job, input), [prepared, job, input]);
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === title;
  return <DemoPackContext.Provider value={{ state, open, toggle: () => setOpenFor(open ? null : title), title, panelId }}>{children}</DemoPackContext.Provider>;
}

export function DemoPackButton() {
  const demo = useContext(DemoPackContext);
  if (demo === null || demo.state.kind !== "shown") return null;
  return (
    <button className={demo.open ? "btn btn-secondary" : "btn btn-primary"} aria-expanded={demo.open} aria-controls={demo.panelId} onClick={demo.toggle}>
      {demo.open ? PACK_HIDE : DEMO_PACK_SHOW}
    </button>
  );
}

export function DemoPackPanel() {
  const demo = useContext(DemoPackContext);
  if (demo === null) return null;
  if (demo.state.kind === "none") return <p className="muted small">{DEMO_PACK_NONE}</p>;
  return (
    <div id={demo.panelId} className="pack-panel">
      {demo.open && <PackBody title={demo.title} data={demo.state.data} label={DEMO_BULLETS_LABEL} gapNone={DEMO_PACK_NO_ADVICE} />}
    </div>
  );
}
