"use client";

// CR-87: tells the check's page, which runs in the browser, whether the server has the market view switched on.
// CR-101: and which of the other three (advice for the gaps, interview prep, the CV file check) are on: each alone, none needs another.

import { createContext, useContext, type ReactNode } from "react";
import type { Switches } from "@/lib/v2/switches";

const OFF: Switches = { market: false, gaps: false, interview: false, ats: false };
const On = createContext<Switches>(OFF);

export function MarketSwitch({ on, others, children }: { on: boolean; others?: Partial<Omit<Switches, "market">>; children: ReactNode }) {
  return <On.Provider value={{ ...OFF, ...others, market: on }}>{children}</On.Provider>;
}

export const useMarketOn = () => useContext(On).market;
export const useSwitches = () => useContext(On);
