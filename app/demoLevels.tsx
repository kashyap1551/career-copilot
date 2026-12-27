"use client";

import { createContext, useContext, type ReactNode } from "react";

// CR-132 (finding F12): with version 2 on, the demo's board takes its levels from the demo itself (lib/v2/demo/levels.ts); everywhere else there are none, and the board is version 1's.

const Levels = createContext<Record<string, string> | null>(null);

export const useDemoLevels = () => useContext(Levels);

export default function DemoLevels({ levels, children }: { levels: Record<string, string>; children: ReactNode }) {
  return <Levels.Provider value={levels}>{children}</Levels.Provider>;
}
