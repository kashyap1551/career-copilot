import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { interviewEnabled } from "@/lib/v2/interview/config";
import { buildDemoInterview } from "@/lib/v2/interview/demo/build";
import * as W from "@/lib/v2/interview/wording";
import { MARKET_DEMO_CV, MARKET_NO_TITLE } from "@/lib/v2/market/wording";
import BackLink from "@/app/BackLink";
import InterviewView from "../../market/InterviewView";

export const metadata: Metadata = { title: `${W.INTERVIEW_TITLE} demo · Career Co-pilot` };

// CR-90: interview prep on invented data: the market demo's invented CV and three of its ads. The questions are prepared, and go through the checker of a real answer. No AI, no request from the page,
// nothing saved. Only there with the switches on.
async function Demo() {
  await connection();
  if (!interviewEnabled()) notFound();
  const { cvLines, ads } = await buildDemoInterview();
  return (
    <div className="page flex flex-col gap-4">
      <BackLink />
      <h1 className="title">{W.INTERVIEW_TITLE}</h1>
      <p className="callout callout-warn">{W.INTERVIEW_DEMO_NOTE}</p>
      <details className="card">
        <summary className="cursor-pointer font-medium">{MARKET_DEMO_CV}</summary>
        <ol className="small list-decimal pt-2 pl-5">
          {cvLines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ol>
      </details>
      {ads.map(({ ad, prep }) => (
        <details key={ad.id} className="card">
          <summary className="cursor-pointer font-medium">{ad.title ? `${ad.title}, ${ad.company}` : MARKET_NO_TITLE}</summary>
          <div className="pt-3">
            <InterviewView prep={prep} label={W.INTERVIEW_DEMO_LABEL} level="h2" />
          </div>
        </details>
      ))}
    </div>
  );
}

export default function InterviewDemoPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        <Demo />
      </Suspense>
    </main>
  );
}
