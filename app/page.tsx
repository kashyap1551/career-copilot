"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import DemoEntry from "./DemoEntry";
import ReportShell from "./ReportShell";
import { PackButton, PackNotice, PackOffer, PackPanel, PackProvider } from "./PackView";
import { packInputFor } from "@/lib/cv/packFor";
import ShortNotice from "./ShortNotice";
import { LinkedInPeople } from "./LinkedIn";
import { LINK_APPLICATIONS } from "@/lib/shell/boardWording";
import { AD_SHORT, LINK_PLANS } from "@/lib/shell/launchWording";
import ProgressStrip from "./ProgressStrip";
import { currentStep } from "./shell";
import { AD_INFO_LINE, LINK_PRIVACY, LINK_PRIVACY_NOTICE } from "@/lib/privacy/messages";
import { skills } from "@/fixtures/skills";
import { uncitedListLines } from "@/lib/cv/parts";
import { buildProfile, initialConfirm, type ConfirmState } from "@/lib/cv/profile";
import UncitedLines from "./UncitedLines";
import { builtFromSaved } from "@/lib/saved/profile";
import type { SavedProfile } from "@/lib/saved/types";
import type { BuildResult, RemovalReason } from "@/lib/engine/fromAd";
import type { ExtractedAd } from "@/lib/schemas/job";
import { AD_GONE, openMessage, savedMessage } from "@/lib/saved/messages";
import { openJob } from "@/lib/saved/openJob";
import { loadJob } from "@/lib/saved/saved";
import type { CvBuildResult } from "@/lib/engine/fromCv";
import CheckBox from "./CheckBox";
import ConfirmBox from "./ConfirmBox";
import AccessBox from "./AccessBox";
import { postJson } from "./accessFetch";
import { readLinkText } from "./linkRead";
import { isJobLink } from "@/lib/joblink/linkUrl";
import { LINK_AD_PLACEHOLDER, LINK_NEEDS_READING, LINK_READ_BUTTON, LINK_READ_PRIVACY, LINK_READING, LINK_TEXT_READ } from "@/lib/joblink/messages";
import CvBox from "./CvBox";
import { roadmapAds } from "./roadmap";
import RoadmapReportView from "./RoadmapReportView";
import { screenOutcomes } from "./screenOutcomes";
import AnalyticsView from "./AnalyticsView";
import BulletsView, { CheckAnswers } from "./BulletsView";
import { blockKey } from "./bullets";
import RoadmapView from "./RoadmapView";
import { openedReadings, reportFor } from "./savedAdRows";
import ReportView from "./ReportView";
import { adStatusKey, openView, profileKey } from "@/lib/saved/ui";
import { acceptResult, applyOutcome, type CheckOutcome } from "./runCheck";
import { buildCheckPlan, extrasFor, type Checked } from "@/lib/cv/checkPlan";
import { AdStatus, SaveAdButton, SaveProfileButton, SavedAdsList, SavedDeleteAll, SavedOffer, SavedStatus } from "./SavedControls";
import { closeMatchLines, reportNote } from "./reportText";
import { readSkillList, skillsOnlyReport } from "./skillsOnly";
import { NO_ADS, useSaved } from "./useSaved";

// One page, in this order: your CV, confirm your profile, the job ad, the
// report (D6; nothing is stored). The AI reads the CV and the ad; plain code
// builds the profile from what the person confirms and judges the ad against it,
// only on the constraints the person set. A typed list of skills (step 3.4)
// stays as a collapsed option and is used only when no CV has been read.
// Step 6.1: a confirmed profile can be saved on this device, but only by a click (nothing is written otherwise), and a saved
// profile is offered on load and used only after a click (app/SavedControls.tsx).

const REASONS: Record<RemovalReason, string> = {
  "not-in-ad": "it wasn't in your ad",
  "no-skill": "it named no skill",
  "number-not-in-quote": "its number wasn't in the quoted words",
  "number-out-of-range": "its number was out of range",
  "no-full-date": "the quoted words have no full date",
  "date-mismatch": "its date didn't match the quoted words",
  "level-not-in-quote": "the level wording wasn't in the quoted words",
  "several-cities": "the ad names several cities",
  "tag-not-sentence": "it was only a tag, not a sentence",
};

// What /api/read answers: the checked reading plus, since 6.1, the AI's raw reading (kept so a saved ad can be checked again
// later without another AI call).
type ReadAnswer = BuildResult & { extraction?: ExtractedAd | null };

export default function Home() {
  const [text, setText] = useState("");
  const [skillText, setSkillText] = useState("");
  const [result, setResult] = useState<ReadAnswer | null>(null);
  // 6.1: set only when the ad on screen was just read by the AI (it can then be saved); null for an ad opened from the saved
  // list. `rereadOffered` is true when an opened ad was read with older instructions or cannot be checked here.
  const [fresh, setFresh] = useState<{ adText: string; extraction: ExtractedAd | null } | null>(null);
  const [rereadOffered, setRereadOffered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // CR-56: a job link in the ad box is read by our server into TEXT for the box; the visitor checks and edits it before the AI sees anything. `linkNote` says so under the box until the text is changed.
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkNote, setLinkNote] = useState<string | null>(null);
  const adIsLink = isJobLink(text);
  // The last successful reading of the CV, and what the person has confirmed.
  const [cvRead, setCvRead] = useState<{ lines: string[]; result: CvBuildResult; unreadFrom?: number } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  // 6.1: the saved profile the person chose to use ("Use this profile"); read-only.
  const saved = useSaved();
  const [usingSaved, setUsingSaved] = useState<SavedProfile | null>(null);
  // EC-4b: the answers of the last successful check, in the page's memory ONLY (never stored). `generation` is bumped whenever they must go (a new ad, an
  // opened ad, a new CV reading, a saved profile in use, Delete everything); the box is remounted by it, and a reply that comes back from an older
  // generation changes nothing. The ref is read only inside event handlers, never while drawing.
  const [checked, setChecked] = useState<Checked | null>(null);
  const [generation, setGeneration] = useState(0);
  const generationRef = useRef(0);

  function dropCheck() {
    generationRef.current += 1;
    setGeneration(generationRef.current);
    setChecked(null);
  }

  // Every outcome of a click comes here. applyOutcome keeps the earlier answers unless the click ended in new ones (a failure changes nothing, R4);
  // acceptResult drops a reply of an older generation. The generation is read HERE, in the handler, and only plain values go into the updater.
  function onChecked(clickGeneration: number, outcome: CheckOutcome) {
    const current = generationRef.current;
    setChecked((prev) => acceptResult(current, clickGeneration, prev, applyOutcome(prev, outcome)));
  }

  // "Use this profile": a different profile, so the answers of an earlier check go.
  function onUseProfile(record: SavedProfile) {
    dropCheck();
    setUsingSaved(record);
  }

  // CR-56: the one click that reads a link. No AI call: the text goes into the box and nothing else happens.
  async function readTheLink() {
    setLinkLoading(true);
    setError(null);
    setLinkNote(null);
    const out = await readLinkText(text, "ad");
    setLinkLoading(false);
    if (out.kind === "text") {
      setText(out.text);
      setLinkNote(LINK_TEXT_READ);
    } else if (out.kind === "problem") {
      setError(out.message);
    }
  }

  async function readAd() {
    if (isJobLink(text)) {
      setError(LINK_NEEDS_READING); // a link is never sent to the AI: it is read into text first, and the visitor sees that text
      return;
    }
    dropCheck();
    setLoading(true);
    setError(null);
    setResult(null);
    setFresh(null);
    setRereadOffered(false);
    try {
      // One helper sends it (app/accessFetch.ts): it adds the access code header; a 401 shows the Access code box instead.
      const sent = await postJson("/api/read", { text }, { source: "ad" });
      if (sent.kind === "access") return;
      const res = sent.res;
      // If the server's answer is not JSON (for example a timeout page),
      // fall back to a plain message instead of crashing.
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? `The server returned an error (${res.status}).`);
      } else {
        setResult(data as ReadAnswer);
        setFresh({ adText: text.trim(), extraction: (data as ReadAnswer).extraction ?? null });
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  // Click handler: open a saved ad. It READS the record (loadJob) and decides how to show it (openJob, plain code, no AI).
  // It calls NO save function: a re-check is never written back. An AI call happens only on the separate click on
  // "Read it again with the AI".
  async function onOpenAd(id: string) {
    const ctx = saved.state.phase === "ready" ? saved.state.ctx : null;
    if (!ctx) return;
    const loaded = await loadJob(ctx, id);
    if (!loaded.ok) {
      saved.setAdStatus(loaded.reason === "newer-version" ? openMessage("newer-version") : savedMessage(loaded.reason));
      return;
    }
    if (loaded.job === null) {
      saved.setAdStatus(AD_GONE);
      return;
    }
    const opened = openJob(loaded.job, { stamps: ctx.stamps, skills });
    const view = openView(opened.kind);
    saved.setAdStatus(view.message, adStatusKey(loaded.job.adText));
    if (!view.showReading || opened.kind === "newer-version") return;
    setError(null);
    dropCheck();
    setText(loaded.job.adText);
    setResult(opened.reading); // shown like a fresh reading; the fit level is computed against the profile in use
    setFresh(null); // an opened ad is not saved again from the screen
    setRereadOffered(view.offerReread);
  }

  function onCvRead(lines: string[], r: CvBuildResult, unreadFrom?: number) {
    dropCheck();
    setCvRead({ lines, result: r, unreadFrom });
    setUsingSaved(null); // a CV read now replaces a saved profile in use
    setConfirm(initialConfirm(r.skills)); // a new reading starts a new confirmation
  }

  // All recomputed in the browser when anything changes: no new AI call.
  const built = useMemo(
    () => (cvRead && confirm ? buildProfile(cvRead.lines, cvRead.result.skills, confirm, skills) : null),
    [cvRead, confirm],
  );
  const savedBuilt = useMemo(() => (usingSaved ? builtFromSaved(usingSaved) : null), [usingSaved]);
  // The profile the report uses: the saved one if the person clicked "Use this profile" (a CV read afterwards clears it),
  // otherwise the one just confirmed from a CV.
  const profile = savedBuilt ?? built;
  const list = useMemo(() => readSkillList(skillText, skills), [skillText]);
  // EC-4b: what one check would send, worked out WITHOUT any answers (so the key does not change when answers arrive). The CV's proposals say which listed
  // skills were inferred; they belong to the CV just read, so they are not used with a saved profile.
  const plan = useMemo(
    () => (result && profile ? buildCheckPlan(result.job, profile, skills, savedBuilt ? null : (cvRead?.result.skills ?? null)) : null),
    [result, profile, savedBuilt, cvRead],
  );
  const report = useMemo(() => {
    if (!result) return null;
    if (profile) {
      return {
        kind: "cv" as const,
        view: reportFor(result, profile, skills, cvRead?.result.unlisted ?? [], plan ? extrasFor(checked, plan) : undefined),
      };
    }
    return {
      kind: "list" as const,
      view: { ...skillsOnlyReport(result.job, list.cvLines, list.lines, skills, result.unlisted), conflicts: [] as string[] },
    };
  }, [result, profile, cvRead, list, plan, checked]);

  // CR-17: the check's answers for the CV bullets, by the rule the report uses (only while they belong to the plan of the ad and profile on screen).
  const checkAnswers = plan ? extrasFor(checked, plan)?.answers : undefined;

  // Step 7.1: the "What to learn" box. It reads only what the page already holds (the saved ads from the single read at load, and
  // the profile in use): no storage read, no AI call. It recomputes when the ads or the profile change.
  const adList = saved.state.phase === "ready" ? saved.state.ads.list : NO_ADS.list;
  const adStamps = saved.state.phase === "ready" && saved.state.ctx ? saved.state.ctx.stamps : null;
  // The opened saved ads are worked out ONCE and given to the box and to the roadmap report (step 8.1): the two read the same ads.
  const roadmapAdList = useMemo(
    () => roadmapAds(adStamps ? openedReadings(adList, { stamps: adStamps, skills }) : []),
    [adList, adStamps],
  );
  // Step 8.2 (docs/PLAN-8.2.md D9): ONE call works the inputs out once and gives the box, the roadmap report and (later) the analytics.
  const outcomes = useMemo(() => screenOutcomes(profile, roadmapAdList, skills), [roadmapAdList, profile]);
  const roadmap = outcomes.box;
  const reportOutcome = outcomes.report;

  // Names the reader matched by close spelling (stage 2): one short line each; exact matches show nothing.
  const closeLines = result ? closeMatchLines(result.job.requirements, (id) => skills.find((k) => k.id === id)?.name ?? id) : [];

  const adTitle = result ? `${result.job.title}${result.job.company ? `, ${result.job.company}` : ""}` : "";
  // CR-32: what an interview pack would send, from the report on screen (nothing for a typed list: there are no CV lines).
  const packInput = useMemo(
    () => (result && report?.kind === "cv" ? packInputFor(result.job.title, result.job.company, report.view.picks, profile) : { kind: "nothing" as const }),
    [result, report, profile],
  );

  // ST-8: the sections the progress strip can point to.
  const hasProfileSection = usingSaved !== null || Boolean(cvRead && confirm && built);
  const hasReportSection = Boolean(result && report);
  const step = currentStep({ cvRead: cvRead !== null, usingSaved: usingSaved !== null, adStarted: text.trim() !== "", hasReport: hasReportSection });

  return (
    <main className="flex flex-1 flex-col">
      <header className="site-header">
        <div className="shell flex flex-col gap-5">
          <h1 className="title">Career Co-pilot</h1>
          <p className="lede">
            Add your CV, confirm your profile, paste a job ad, and see where you stand.
          </p>

          <DemoEntry />

          <ProgressStrip current={step} hasProfile={hasProfileSection} hasReport={hasReportSection} />
        </div>
      </header>

      <div className="page page-wide">

      {/* ST-8: on a wide screen the CV side and the job side stand next to each other; the order of the page is unchanged */}
      <div className="columns">
      <div className="col">
      <div id={usingSaved ? "profile" : undefined} className="empty:hidden">
        <SavedOffer
          saved={saved}
          usingSaved={usingSaved}
          onUse={onUseProfile}
          onReadCvAgain={() => setUsingSaved(null)}
          onForget={() => setUsingSaved(null)}
        />
      </div>

      <CvBox onRead={onCvRead} />

      {cvRead && confirm && built && !usingSaved && (
        <div id="profile">
          <ConfirmBox
            proposals={cvRead.result.skills}
            confirm={confirm}
            onChange={setConfirm}
            built={built}
          />
        </div>
      )}

      {cvRead && confirm && built && !usingSaved && (
        <UncitedLines lines={cvRead.lines} numbers={uncitedListLines(cvRead.lines, cvRead.result.skills, cvRead.unreadFrom, cvRead.result.removed)} />
      )}

      {cvRead && confirm && built && !usingSaved && <SaveProfileButton saved={saved} built={built} />}

      <SavedDeleteAll saved={saved} onForget={() => setUsingSaved(null)} onWipe={dropCheck} />
      <SavedStatus saved={saved} currentKey={profile ? profileKey(profile) : null} />

      <details className="card">
        <summary className="py-1 font-semibold">Or type a list of skills instead</summary>
        <div className="mt-3 flex flex-col gap-3">
          <label htmlFor="skills" className="font-medium">
            Your skills, one per line (from your list, not a CV)
          </label>
          <textarea
            id="skills"
            value={skillText}
            onChange={(e) => setSkillText(e.target.value)}
            placeholder={"SQL\nExcel\nPython"}
            rows={6}
            className="w-full font-mono"
          />
          {profile && (
            <p className="muted">
              You have a confirmed CV profile, so this list is ignored. Reload the page to use only a list.
            </p>
          )}
        </div>
      </details>

      </div>

      <div className="col">
      <section id="job-ad" className="card flex flex-col gap-3">
        <h2 className="section-title">The job ad</h2>
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setLinkNote(null);
          }}
          placeholder={LINK_AD_PLACEHOLDER}
          rows={12}
          className="w-full"
        />

        {adIsLink && (
          <>
            <p className="muted small">{LINK_READ_PRIVACY}</p>
            <div>
              <button onClick={readTheLink} disabled={linkLoading} className="btn btn-primary">
                {linkLoading ? LINK_READING : LINK_READ_BUTTON}
              </button>
            </div>
          </>
        )}
        {linkNote && (
          <p role="status" className="muted small">
            {linkNote}
          </p>
        )}

        <div className="flex flex-col gap-3">
          <div className="notice muted small">
            <ShortNotice short={AD_SHORT} full={AD_INFO_LINE} />
            <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="link">
              {LINK_PRIVACY_NOTICE}
            </Link>
          </div>
          <div>
            <button
              onClick={readAd}
              disabled={loading || adIsLink || text.trim() === ""}
              className="btn btn-primary"
            >
              {loading ? "Reading…" : "Read this ad"}
            </button>
          </div>
        </div>

        <AccessBox source="ad" />

        {error && (
          <p role="alert" className="callout callout-error">
            {error}
          </p>
        )}
      </section>

      <AdStatus saved={saved} adKey={adStatusKey(text)} />
      <SavedAdsList saved={saved} onOpen={onOpenAd} profile={profile} skills={skills} />
      <RoadmapView box={roadmap} />
      {/* Mounted only while a report exists: a report that goes away and comes back starts closed. */}
      {reportOutcome.kind !== "none" && <RoadmapReportView outcome={reportOutcome} />}
      {reportOutcome.kind !== "none" && <AnalyticsView outcome={outcomes.analytics} />}
      </div>
      </div>

      {result && report && (
        <div id="report" className="report-zone">
          {/* CR-31: first the short report; the full report below it is drawn when it is asked for (app/ReportShell.tsx). */}
          <PackProvider input={packInput} title={adTitle} resetKey={String(generation)}>
          <ReportShell
            title={adTitle}
            report={report.view}
            source={report.kind}
            resetOn={result}
            people={<LinkedInPeople company={result.job.company} />}
            notice={<PackNotice />}
            main={<PackButton place="summary" />}
            panel={<PackPanel />}
            after={
              <>
                {fresh && (
                  <SaveAdButton
                    saved={saved}
                    adText={fresh.adText}
                    extraction={fresh.extraction}
                    reading={{ job: result.job, removed: result.removed, moved: result.moved, unlisted: result.unlisted, notCounted: result.notCounted }}
                  />
                )}
                {rereadOffered && (
                  <div>
                    {/* Nothing is sent until this click: it runs the normal read flow (one AI call) on the text shown above. */}
                    <button
                      onClick={() => {
                        setRereadOffered(false);
                        readAd();
                      }}
                      disabled={loading}
                      className="btn btn-primary"
                    >
                      Read it again with the AI
                    </button>
                  </div>
                )}
              </>
            }
          >
          <ReportView
            title={adTitle}
            report={report.view}
            note={reportNote(report.kind)}
            notCounted={result.notCounted ?? []}
            extra={
              report.kind === "cv" && plan ? (
                <CheckBox key={generation} plan={plan} checked={checked} generation={generation} hasProfile={profile !== null} onChecked={onChecked} />
              ) : null
            }
            side={
              report.kind === "list" && list.lines.some((l) => !l.listed) ? (
                <div className="callout">
                  <p className="font-semibold">On your list, not in our skill list yet:</p>
                  <ul className="list-disc pl-5">
                    {list.lines
                      .filter((l) => !l.listed)
                      .map((l) => (
                        <li key={l.line}>
                          {l.text}: not in our skill list yet, so it can&apos;t be matched with your CV (your list, line {l.line})
                        </li>
                      ))}
                  </ul>
                </div>
              ) : null
            }
          />

          {/* Step 8.3: the CV bullets for the ad on screen; mounted with a key so it starts closed for every ad and every profile. CR-12: the generation is in
              the key too, so whatever drops the check's answers (also "Yes, delete everything") drops the bullets on screen. */}
          {profile && (
            <CheckAnswers.Provider value={checkAnswers}>
              <BulletsView key={`${generation}|${blockKey(result.job, profile)}`} job={result.job} built={profile} />
            </CheckAnswers.Provider>
          )}

          {/* CR-32: the interview pack's button once more, below the CV bullets; the pack itself opens under the short report. */}
          <PackOffer>
            <PackNotice />
            <div>
              <PackButton place="report" />
            </div>
          </PackOffer>

          <section className="card read-card stack">
            <h2 className="section-title">What the AI read</h2>

            {result.removed.length > 0 && (
              <div className="muted small">
                <p>
                  {result.removed.length} {result.removed.length === 1 ? "item" : "items"} removed
                  because a check failed:
                </p>
                <ul className="list-disc pl-5">
                  {result.removed.map((r, i) => (
                    <li key={i}>
                      {r.what}: {REASONS[r.why]} (&ldquo;{r.text}&rdquo;)
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.moved.length > 0 && (
              <p className="muted small">
                {result.moved.length} {result.moved.length === 1 ? "line" : "lines"} moved to
                &ldquo;check this yourself&rdquo; because it couldn&apos;t be checked.
              </p>
            )}

            {result.unlisted.length > 0 && (
              <p className="muted small">
                Not in our skill list yet: {result.unlisted.map((s) => s.name).join(", ")}.
              </p>
            )}

            {closeLines.length > 0 && (
              <ul className="muted small list-disc pl-5">
                {closeLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}

            <details>
              <summary className="small py-2">The checked reading as JSON</summary>
              <pre tabIndex={0} className="code-box mt-2 max-h-96 overflow-auto">
                {JSON.stringify(result.job, null, 2)}
              </pre>
            </details>
          </section>
          </ReportShell>
          </PackProvider>
        </div>
      )}

      <footer className="small muted border-t border-[var(--line-soft)] pt-4">
        <Link href="/privacy" prefetch={false} className="link inline-block py-2">
          {LINK_PRIVACY}
        </Link>{" "}
        <Link href="/plans" prefetch={false} className="link ml-3 inline-block py-2">
          {LINK_PLANS}
        </Link>{" "}
        <Link href="/applications" prefetch={false} className="link ml-3 inline-block py-2">
          {LINK_APPLICATIONS}
        </Link>
      </footer>
      </div>
    </main>
  );
}
