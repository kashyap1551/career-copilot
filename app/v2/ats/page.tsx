import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { atsEnabled } from "@/lib/v2/ats/config";
import { ATS_TITLE } from "@/lib/v2/ats/wording";
import AtsCheck from "./AtsCheck";

export const metadata: Metadata = { title: `${ATS_TITLE} · Career Co-pilot` };

// CR-89: only there with the switches on (V2_ENABLED and ATS_ENABLED), read at request time.
async function Switched() {
  await connection();
  if (!atsEnabled()) notFound();
  return <AtsCheck />;
}

export default function AtsPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <Switched />
      </Suspense>
    </main>
  );
}
