import type { Metadata } from "next";
import { demoBoardPage } from "@/lib/shell/demoTitles";
import SwitchedOn from "../../../SwitchedOn";
import DemoApplicationsPage from "../page";

// CR-63 B: /demo/applications with version 2 switched on (proxy.ts serves it under that address): the same page, with the approved replacements.

// CR-80: its own heading and first sentence as the tab title and the chat preview (lib/shell/demoTitles.ts).
export const metadata: Metadata = demoBoardPage();

export default function DemoApplicationsSwitchedOnPage() {
  return (
    <SwitchedOn>
      <DemoApplicationsPage />
    </SwitchedOn>
  );
}
