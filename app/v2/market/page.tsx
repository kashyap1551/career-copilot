import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { interviewEnabled } from "@/lib/v2/interview/config";
import { marketEnabled } from "@/lib/v2/market/config";
import { MARKET_TITLE } from "@/lib/v2/market/wording";
import MarketView from "./MarketView";

export const metadata: Metadata = { title: `${MARKET_TITLE} · Career Co-pilot` };

// CR-87: only there with the switches on (V2_ENABLED and MARKET_ENABLED), read at request time.
async function Switched() {
  await connection();
  if (!marketEnabled()) notFound();
  return <MarketView interview={interviewEnabled()} />; // CR-90: the questions for an interview, only with their own switch
}

export default function MarketPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <Switched />
      </Suspense>
    </main>
  );
}
