"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { skills } from "@/fixtures/skills";
import { buildProfile, type ConfirmState } from "@/lib/cv/profile";
import { DEMO_FAILED, DEMO_LOADING, DEMO_PREPARED, DEMO_PREPARED_WITH_PACKS, DEMO_TRY } from "@/lib/demo/messages";
import { demoConfirm, startDemo, type DemoState } from "@/lib/demo/start";
import { openJob } from "@/lib/saved/openJob";
import { loadJob } from "@/lib/saved/saved";
import type { SavedReading } from "@/lib/saved/types";
import { openView } from "@/lib/saved/ui";
import { LINK_APPLICATIONS } from "@/lib/shell/boardWording";
import { DEMO_PREPARED_ON, DEMO_PREPARED_WITH_PACKS_ON } from "@/lib/shell/switchedWording";
import ConfirmBox from "../ConfirmBox";
import { LinkedInOff } from "../LinkedIn";
import { reportNote } from "../reportText";
import ReportShell from "../ReportShell";
import ReportView from "../ReportView";
import AnalyticsView from "../AnalyticsView";
import { roadmapAds, roadmapBoxSafe } from "../roadmap";
import RoadmapReportView from "../RoadmapReportView";
import RoadmapView from "../RoadmapView";
import { openedReadings, reportFor } from "../savedAdRows";
import { SavedAdsList } from "../SavedControls";
import { screenOutcomes } from "../screenOutcomes";
import { useSwitchedOn } from "../SwitchedOn";
import type { Saved } from "../useSaved";
import DemoBullets from "./DemoBullets";
import { DemoPackButton, DemoPackPanel, DemoPackProvider, PREPARED_PACKS } from "./DemoPack";
import { packInputFor } from "@/lib/cv/packFor";

// Step 9.1 (docs/PLAN-9.1.md): the demo page. An invented person, an invented CV and ten invented ads, all prepared in advance
// (lib/demo/data.ts) and worked out in this tab's memory by lib/demo/start.ts. This file only wires the page's own pieces
// together, the way app/page.tsx does: `buildProfile` for the ticked skills, `openedReadings` and `reportFor` for the fit
// levels, `roadmapAds` and `roadmapBoxSafe` for the "What to learn" box, `loadJob` and `openJob` to open an ad. It counts
// nothing and writes no label of its own. There is no text box, no button that reads, no save and no access code here.

const quiet = "muted small";

export default function DemoPage() {
  const [demo, setDemo] = useState<DemoState | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [shown, setShown] = useState<SavedReading | null>(null);
  const switchedOn = useSwitchedOn(); // CR-63

  useEffect(() => {
    let alive = true;
    startDemo().then(
      (d) => {
        if (!alive) return;
        setDemo(d);
        setConfirm(demoConfirm(d));
      },
      () => {
        if (alive) setFailed(true);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  const built = useMemo(
    () => (demo && confirm ? buildProfile(demo.cv.lines, demo.cv.result.skills, confirm, skills) : null),
    [demo, confirm],
  );

  // The same object the real page's list expects. It only ever reads from this tab's own memory store; the setters do nothing.
  const saved: Saved | null = useMemo(
    () =>
      demo
        ? {
            state: {
              phase: "ready",
              ctx: demo.ctx,
              offer: { kind: "nothing" },
              record: null,
              available: true,
              ads: { list: demo.ads, corrupted: 0, newer: 0 },
            },
            status: null,
            setStatus: () => {},
            adStatus: null,
            setAdStatus: () => {},
            clearOffer: () => {},
            setAds: () => {},
          }
        : null,
    [demo],
  );

  const opened = useMemo(
    () => (demo ? openedReadings(demo.ads, { stamps: demo.ctx.stamps, skills }) : []),
    [demo],
  );
  const roadmap = useMemo(() => roadmapBoxSafe(built, roadmapAds(opened), skills), [built, opened]);
  // CR-9: the roadmap report and the analytics of the same ten ads, by the real page's own call. Both stay closed until pressed.
  const outcomes = useMemo(() => screenOutcomes(built, roadmapAds(opened), skills), [built, opened]);

  // Click handler: open one ad from the list. It reads the record from this tab's memory and decides how to show it, as the real page does.
  async function onOpenAd(id: string) {
    if (!demo) return;
    const loaded = await loadJob(demo.ctx, id);
    if (!loaded.ok || loaded.job === null) return;
    const result = openJob(loaded.job, { stamps: demo.ctx.stamps, skills });
    if (!openView(result.kind).showReading || result.kind === "newer-version") return;
    setShown(result.reading);
  }

  if (failed) {
    return (
      <main className="page">
        <p role="alert" className="callout callout-error">
          {DEMO_FAILED}
        </p>
      </main>
    );
  }
  if (!demo || !confirm || !built || !saved) {
    return (
      <main className="page">
        <p className={quiet}>{DEMO_LOADING}</p>
      </main>
    );
  }

  // CR-63: with version 2 switched on, the notice ends with the approved sentences about this being an earlier version.
  const [prepared, preparedWithPacks] = switchedOn ? [DEMO_PREPARED_ON, DEMO_PREPARED_WITH_PACKS_ON] : [DEMO_PREPARED, DEMO_PREPARED_WITH_PACKS];
  const report = shown ? reportFor(shown, built, skills, demo.cv.result.unlisted) : null;
  const shownTitle = shown ? `${shown.job.title}${shown.job.company ? `, ${shown.job.company}` : ""}` : "";

  return (
    <main className="page">
      <h1 className="title">Career Co-pilot demo</h1>
      {/* CR-32: the sentence names the interview packs once the file holds one, and not before. */}
      <p className={quiet}>{PREPARED_PACKS && PREPARED_PACKS.ads.length > 0 ? preparedWithPacks : prepared}</p>
      <p className="callout">{DEMO_TRY}</p>
      <p>
        <Link href="/demo/applications" prefetch={false} className="link inline-block py-2">
          {LINK_APPLICATIONS}
        </Link>
      </p>

      <section className="stack">
        <h2 className="section-title">The invented CV</h2>
        <details className="card small">
          <summary className="py-1">Show the eight lines of the invented CV</summary>
          <ol className="mt-2 list-decimal pl-6 font-mono">
            {demo.cv.lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ol>
        </details>
        <ConfirmBox proposals={demo.cv.result.skills} confirm={confirm} onChange={setConfirm} built={built} />
      </section>

      <SavedAdsList saved={saved} onOpen={onOpenAd} profile={built} skills={skills} readOnly />
      <RoadmapView box={roadmap} />
      {outcomes.report.kind !== "none" && <RoadmapReportView outcome={outcomes.report} />}
      {outcomes.report.kind !== "none" && <AnalyticsView outcome={outcomes.analytics} />}

      {/* CR-31: first the short report of the opened ad; the full report and its prepared bullets are drawn when they are asked for. */}
      {shown && report && (
        <DemoPackProvider job={shown.job} title={shownTitle} input={packInputFor(shown.job.title, shown.job.company, report.picks, built)}>
          <ReportShell title={shownTitle} report={report} source="cv" resetOn={shown} people={<LinkedInOff company={shown.job.company} />} main={<DemoPackButton />} panel={<DemoPackPanel />}>
            <ReportView title={shownTitle} report={report} note={reportNote("cv")} notCounted={shown.notCounted ?? []} />

            {/* CR-22: the prepared bullets of the ad on screen, for the pairs of the ticks as they are now. Keyed, so a copy note never moves to another ad. */}
            <DemoBullets key={`${shown.job.title}|${shown.job.company ?? ""}`} job={shown.job} built={built} />
          </ReportShell>
        </DemoPackProvider>
      )}
    </main>
  );
}
