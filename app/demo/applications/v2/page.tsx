import type { Metadata } from "next";
import { demoBoardPage } from "@/lib/shell/demoTitles";
import SwitchedOn from "../../../SwitchedOn";
import DemoApplicationsPage from "../page";
import DemoLevels from "../../../demoLevels";
import { cacheLife } from "next/cache";
import { demoLevels } from "@/lib/v2/demo/levels";
import { buildDemoChecks } from "@/lib/v2/demo/results";

// CR-63 B: /demo/applications with version 2 switched on (proxy.ts serves it under that address): the same page, with the approved replacements.

// CR-80: its own heading and first sentence as the tab title and the chat preview (lib/shell/demoTitles.ts).
export const metadata: Metadata = demoBoardPage();

// CR-132: made at build time, as the demo's own results are
async function levels() {
  "use cache";
  cacheLife("max");
  return demoLevels(await buildDemoChecks());
}

export default async function DemoApplicationsSwitchedOnPage() {
  return (
    <SwitchedOn>
      <DemoLevels levels={await levels()}>
        <DemoApplicationsPage />
      </DemoLevels>
    </SwitchedOn>
  );
}
