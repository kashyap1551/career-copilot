import type { NotCounted } from "@/lib/engine/fromAd";
import { AI_BLOCK_TITLE } from "@/lib/engine/evidenceText";
import type { AiRow } from "./fitReport";
import { checkYourselfRows, couldNotJudgeCounts, couldNotJudgeNote, notCountedSentence } from "./reportText";
import { toneOfLabel, toneOfStatus } from "./tone";
import ToneIcon from "./ToneIcon";
import type { RequirementRow } from "./skillsOnly";
import type { SummaryPick } from "./summary";

// The fit report as shown on the page: the same for a confirmed CV profile and
// for a typed list (the data is built by pure functions in app/fitReport.ts and
// app/skillsOnly.ts). Display only.

export type ReportViewData = {
  fitLabel: string;
  explanation: string;
  counts: { mustsMet: number; mustsTotal: number; nicesMet: number; nicesTotal: number };
  rows: RequirementRow[];
  picks?: SummaryPick[]; // CR-31: what the short report shows (app/ReportShell.tsx)
  namedReason?: string | null; // CR-31: why a Long shot, said on the short report too
  unlistedRequirements: number; // requirements not in our skill list yet: "could not judge", never counted
  couldNotJudge?: { musts: number; nices: number };
  notJudged: string[];
  conflicts: string[];
  satisfied?: string[]; // "Location: fine. ..." one line for each judged kind without a conflict

  checkYourself: string[];
  // EC-4a: present only when the answers of a check were handed to the report (app/fitReport.ts). Absent for the demo and for a report before any check.
  aiRows?: AiRow[];
  thrownAwayLine?: string | null;
};

// ST-7: a hyphenated word is never cut at its hyphen (the counts line broke "nice-to-/haves"). Spans only: the words and their order are the same.
const wholeWords = (text: string) =>
  text.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{part}</span> : part));

export default function ReportView({
  title,
  report,
  note,
  extra,
  side,
  notCounted = [],
}: {
  title: string;
  report: ReportViewData;
  note: string;
  extra?: React.ReactNode; // the check: below both columns of a wide report
  side?: React.ReactNode; // a short box that stays in the right column of a wide report
  notCounted?: NotCounted[];
}) {
  const notCountedText = notCountedSentence(notCounted.length);
  const couldNotJudgeText = couldNotJudgeCounts(report.couldNotJudge?.musts ?? 0, report.couldNotJudge?.nices ?? 0);
  const couldNotJudgeAmber = couldNotJudgeNote(report.unlistedRequirements);
  const checkRows = checkYourselfRows(report.checkYourself, notCounted);
  return (
    <section className="card report flex min-w-0 flex-col gap-6">
      <div className="report-band">
        <h2 className="section-title">{title}</h2>
        <p className="font-semibold">Fit: <span className={`chip tone-${toneOfLabel(report.fitLabel)}`}><ToneIcon tone={toneOfLabel(report.fitLabel)} />{report.fitLabel}</span></p>
        <p>{wholeWords(report.explanation)}</p>
        <p className="small">
          {wholeWords(
            `Must-haves met: ${report.counts.mustsMet} of ${report.counts.mustsTotal}. Nice-to-haves met: ${report.counts.nicesMet} of ${report.counts.nicesTotal}.` +
              (couldNotJudgeText ? ` ${couldNotJudgeText}` : "") +
              (notCountedText ? ` ${notCountedText}` : ""),
          )}
        </p>
      </div>
      {/* ST-8b: four groups in reading order; in a wide report the requirements stand left of the note and the side box, and the last group is below
          both (app/globals.css) */}
      <div className="report-body">
      <div className="report-intro">
      <p className="muted small">{note}</p>

      {couldNotJudgeAmber && <p className="callout callout-warn">{couldNotJudgeAmber}</p>}

      {report.conflicts.length > 0 && (
        <div className="callout callout-warn">
          <p className="font-semibold">Conflicts found in what you set:</p>
          <ul className="list-disc pl-5">
            {report.conflicts.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {report.satisfied && report.satisfied.length > 0 && (
        <div className="small">
          <p className="font-semibold">Checked and fine:</p>
          <ul className="list-disc pl-5">
            {report.satisfied.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </div>
      )}

      </div>

      <div className="report-main">
      {(["must", "nice"] as const).map((kind) => {
        const rows = report.rows.filter((r) => r.importance === kind);
        if (rows.length === 0) return null;
        return (
          <div key={kind}>
            <h3 className="font-semibold">{kind === "must" ? "Must-haves" : "Nice-to-haves"}</h3>
            <ul className="flex flex-col">
              {rows.map((r, i) => (
                <li key={i} className="row row-judged">
                  <p className="need">&ldquo;{r.quote}&rdquo;</p>
                  <p className="verdict small">
                    <span className={`chip tone-${toneOfStatus(r.status)}`}>
                      <ToneIcon tone={toneOfStatus(r.status)} />
                      {r.status === "met" ? "Met" : r.status === "unlisted" ? "Could not judge" : "Missing"}
                    </span>{" "}
                    <span className={r.status === "met" ? "detail detail-cited" : "detail"}>&mdash; {r.detail}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      {report.aiRows && report.aiRows.length > 0 && (
        <div>
          <h3 className="font-semibold">{AI_BLOCK_TITLE}</h3>
          <ul className="flex flex-col">
            {report.aiRows.map((r, i) => (
              <li key={i} className="row">
                <p>&ldquo;{r.quote}&rdquo;</p>
                <p className="detail detail-cited small">{r.text}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      </div>

      {side && <div className="report-side">{side}</div>}

      <div className="report-below">
      {report.thrownAwayLine && <p className="muted small">{report.thrownAwayLine}</p>}

      {extra}

      {report.notJudged.length > 0 && (
        <div className="muted small">
          <p className="font-semibold">Not judged:</p>
          <ul className="list-disc pl-5">
            {report.notJudged.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}

      {checkRows.length > 0 && (
        <div className="small">
          <p className="font-semibold">Check this yourself:</p>
          <ul className="list-disc pl-5">
            {checkRows.map((r, i) => (
              <li key={i}>
                &ldquo;{r.quote}&rdquo;
                {r.note ? <span className="muted"> ({r.note})</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
      </div>
      </div>
    </section>
  );
}
