"use client";

// CR-87: tells the check's page, which runs in the browser, whether the server has the market view switched on.

import { createContext, useContext, type ReactNode } from "react";

const MarketOn = createContext(false);

export function MarketSwitch({ on, children }: { on: boolean; children: ReactNode }) {
  return <MarketOn.Provider value={on}>{children}</MarketOn.Provider>;
}

export const useMarketOn = () => useContext(MarketOn);
