"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { skills } from "@/fixtures/skills";
import { buildProfile } from "@/lib/cv/profile";
import { DEMO_APPLICATIONS } from "@/lib/demo/applications";
import { DEMO_BOARD_BACK, DEMO_BOARD_NOTE, DEMO_FAILED, DEMO_LOADING } from "@/lib/demo/messages";
import { demoConfirm, startDemo, type DemoState } from "@/lib/demo/start";
import { BOARD_TITLE } from "@/lib/shell/boardWording";
import ApplicationsBoard from "../../ApplicationsBoard";
import { boardRows } from "../../board";

// CR-36 C: the demo's applications board: the ten invented ads, with a few invented statuses that are part of this page. The board is read only here:
// nothing can be typed, saved or deleted, nothing is sent, and the LinkedIn buttons are off. The fit levels are those of the demo's invented person as the
// demo starts.

const quiet = "muted small";
const nothing = async () => "";

export default function DemoApplicationsPage() {
  const [demo, setDemo] = useState<DemoState | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    startDemo().then(
      (d) => {
        if (alive) setDemo(d);
      },
      () => {
        if (alive) setFailed(true);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  const rows = useMemo(() => {
    if (!demo) return [];
    const built = buildProfile(demo.cv.lines, demo.cv.result.skills, demoConfirm(demo), skills);
    return boardRows(demo.ads, built, skills, demo.ctx.stamps).map((r) => ({ ...r, ...DEMO_APPLICATIONS[r.title] }));
  }, [demo]);

  return (
    <main className="page">
      <h1 className="title">{BOARD_TITLE}</h1>
      <p className={quiet}>{DEMO_BOARD_NOTE}</p>
      {failed ? (
        <p role="alert" className="callout callout-error">
          {DEMO_FAILED}
        </p>
      ) : !demo ? (
        <p className={quiet}>{DEMO_LOADING}</p>
      ) : (
        <ApplicationsBoard rows={rows} readOnly onSave={nothing} onDelete={nothing} />
      )}
      <p>
        <Link href="/demo" prefetch={false} className="link inline-block py-2">
          {DEMO_BOARD_BACK}
        </Link>
      </p>
    </main>
  );
}
