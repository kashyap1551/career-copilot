import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import DemoSplit from "../../v2/DemoSplit";
import { DEMO_CV_LINES } from "@/lib/demo/data";
import { demoPage } from "@/lib/shell/demoTitles";
import { afterFor, type PreparedAfter } from "@/lib/v2/demo/after";
import demoAts from "@/lib/v2/demo/atsReport.json";
import preparedAfter from "@/lib/v2/demo/preparedAfter.json";
import { buildDemoChecks } from "@/lib/v2/demo/results";
import { DEMO_V2_ADS } from "@/lib/v2/demo/data";
import type { AtsReport } from "@/lib/v2/ats/types";

// CR-63 B: /demo with version 2 switched on (proxy.ts serves it under /demo). CR-73: it is version 2's own demo, ten results made at build time by the live check's code; version 1's demo (app/demo/page.tsx)
// shows only while the switch is off.

// CR-80: its own heading and first sentence as the tab title and the chat preview (lib/shell/demoTitles.ts); CR-79 had left the home page's words here.
export const metadata: Metadata = demoPage();

export const ensureStatic = "navigation";

// Made once, at build time: the check's code reads the clock, which Next allows only inside "use cache".
async function preparedChecks() {
  "use cache";
  cacheLife("max");
  return buildDemoChecks();
}

export default async function DemoSwitchedOnPage() {
  const checks = await preparedChecks();
  // CR-120: the CV file check on the invented CV (run in advance, no AI) and, for the ads that have them, prepared advice and interview prep (lib/v2/demo/preparedAfter.json, empty until the owner's run)
  return <DemoSplit checks={checks} cv={DEMO_CV_LINES} ads={DEMO_V2_ADS.map((a) => a.text)} ats={demoAts as AtsReport} after={afterFor(checks, preparedAfter as unknown as PreparedAfter)} />;
}
