import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { liveEnabled } from "@/lib/v2/live/config";
import { switchesOf } from "@/lib/v2/switches";
import { MarketSwitch } from "./market/MarketSwitch";
import V2Flow from "./V2Flow";
import V2Live from "./V2Live";

// CR-63 B: the browser tab and the page description are the site's own (approved 2026-12-08). This page is only served with the switch on.
export const metadata: Metadata = {
  title: "Career Co-pilot",
  description: "Paste a job ad and see where you stand, requirement by requirement.",
};

// CR-45 part 4: step 1 of the three-step flow of version 2 (the CV step). CR-54 part C: with the switch V2_ENABLED on, the whole three-step check (the CV, the job ad, the result); the switch is read
// at request time (the page waits for the request first, so the build does not fix it). Off: the CV step as before, and the live pages of version 1 are unchanged.
async function Switched() {
  await connection();
  const { market, ...others } = switchesOf(); // CR-101: four switches, read at request time
  return (
    <MarketSwitch on={market} others={others}>
      {liveEnabled() ? <V2Live /> : <V2Flow />}
    </MarketSwitch>
  );
}

export default function V2Page() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <Switched />
      </Suspense>
    </main>
  );
}
