"use client";

import { createContext, useContext, type ReactNode } from "react";

// CR-63 B: tells a page's own pieces that version 2 is switched on, so they say the approved replacements (lib/shell/switchedWording.ts). Only the pages that
// proxy.ts serves with the switch on wrap themselves in it (the v2 folder of /applications, /plans, /demo and /demo/applications); everywhere else the
// answer is no, and the words are version 1's.

const Switched = createContext(false);

export const useSwitchedOn = () => useContext(Switched);

export default function SwitchedOn({ children }: { children: ReactNode }) {
  return <Switched.Provider value={true}>{children}</Switched.Provider>;
}
