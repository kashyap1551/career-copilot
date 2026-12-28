import { blockerSentence, blockerWhyOf } from "@/lib/v2/live/blocker";
import { cardCounts, type CardCounts } from "@/lib/v2/live/cards";
import { juniorYears } from "@/lib/v2/live/juniorYears";
import { nextStep } from "@/lib/v2/live/nextStep";
import { JUNIOR_YEARS, NEXT_STEP, NEXT_TITLE } from "@/lib/v2/live/nextStepWording";
import { CV_CHECKED, LINE_KEY } from "@/lib/v2/live/resultHelpWording";
import { yearsShort, rowNote } from "@/lib/v2/live/rowNote";
import { YEARS_SHORT, NOTE_LEVEL } from "@/lib/v2/live/rowNoteWording";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import { CvPlanOffer } from "./CvPlanView";
import DecidesView from "./DecidesView";
import Icon from "./Icons";
import LiveRowView from "./LiveRowView";
import WordsHelp from "./WordsHelp";
import { LEVEL_COUNTED, LEVEL_READ, QUALITIES_UNCOUNTED, TRAIT_WORK } from "@/lib/v2/plan/closeWording";
import { languageDemands, languagesIn } from "@/lib/v2/languageRule";
import { workLines } from "@/lib/v2/live/traitWork";
import { cutLine } from "@/lib/v2/live/cutLine";

// CR-65 B3: the result as in the app mockups: the answer first (a headline and the number cards), then each requirement with its CV line as proof. Every figure comes from the verdict the code counted
// (lib/v2/live/cards.ts); none is written here. What the mockups show with nothing behind it in version 2 is not drawn. The qualities, never counted, stand beside the list.
// CR-66: so do the conditions of the job that ask nothing of the person (rule "condition"): no status, because there is nothing to meet.

const CARDS = ["met", "partly", "missing"] as const;
const RADIUS = 38;
const AROUND = 2 * Math.PI * RADIUS;

// The ring is a drawing of the two numbers written in it. It is drawn only when there is a must-have to count (CR-70).
function Ring({ met, total }: CardCounts) {
  return (
    <div className="fit-ring">
      <svg aria-hidden={true} focusable="false" viewBox="0 0 88 88" width="88" height="88">
        <circle cx="44" cy="44" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="8" />
        {met > 0 && <circle cx="44" cy="44" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(AROUND * met) / total} ${AROUND}`} transform="rotate(-90 44 44)" />}
      </svg>
      <span data-ring>{`${met}/${total}`}</span>
    </div>
  );
}

// CR-132 (finding F29): a count leads to the first row it counts, and the keyboard goes there with it
function jumpTo(id: string) {
  const row = document.getElementById(id);
  row?.scrollIntoView({ block: "start" });
  row?.focus({ preventScroll: true });
}

// the headline, also read out by the live region of the page (app/v2/V2Live.tsx)
export const headlineOf = (report: LiveReport): string => {
  const counts = cardCounts(report.verdict);
  return counts.total > 0 ? L.LIVE_HEADLINE(counts.met, counts.total) : L.LIVE_VERDICT_TITLE;
};

// CR-73: the demo draws a result with this too: it has no "Check another ad" (no onAgain), and its headline is an h2 under the demo's own h1.
// CR-132: `cv` says which CV the result is about (the file's name, if one was chosen, and the first line). It stays in the page.
type Props = { report: LiveReport; onAgain?: () => void; onNew?: () => void; headlineRef?: (heading: HTMLElement | null) => void; headingLevel?: 1 | 2; cv?: { file: string | null; first: string }; demo?: boolean; onPlan?: () => void; ad?: string; cvLines?: { id: string; text: string }[] };

const GROUP_ORDER = { must: 0, nice: 1, task: 2 } as const;

export default function ResultView({ report, onAgain, onNew, headlineRef, headingLevel = 1, cv, demo = false, onPlan, ad, cvLines = [] }: Props) {
  const Headline = headingLevel === 1 ? "h1" : "h2";
  const v = report.verdict;
  const counts = cardCounts(v);
  const qualities = report.rows.filter((r) => r.type === "quality");
  const conditions = report.rows.filter((r) => r.rule === "condition");
  // CR-132: must-haves first, then nice to have, then tasks; the sort keeps the ad's order within each
  const others = report.rows.filter((r) => r.type !== "quality" && r.rule !== "condition").sort((a, b) => GROUP_ORDER[a.group] - GROUP_ORDER[b.group]);
  const step = nextStep(report.rows);
  const years = juniorYears(report.title, report.rows);
  const short = yearsShort(report.rows); // CR-137: "Strong" is not left to stand alone over a shortfall in years
  const unsaid = others.filter((r) => r.group === "must" && r.status === "met" && rowNote(r) === NOTE_LEVEL); // CR-150: nor a count over a level no line says
  // CR-150: a Missing that rests on a level this check chose for the ad's word says so up here, when the CV does name the language
  const readAs = others.flatMap((r) => {
    if (r.group !== "must" || r.status !== "missing" || r.type !== "language" || /\b[abc][12]\b/i.test(r.quote)) return [];
    const [asked, ...more] = languageDemands(r.quote);
    return asked && more.length === 0 && cvLines.some((l) => languagesIn(l.text).includes(asked.languages[0])) ? [{ id: r.id, quote: r.quote.replace(/\.$/, ""), level: asked.level }] : [];
  });
  // CR-132: where a count tile leads: the first must-have it counts
  const firstMust = (status: (typeof CARDS)[number]) => others.find((r) => r.group === "must" && r.status === status)?.id;
  const aside = qualities.length > 0 || conditions.length > 0;
  // CR-68: with no must-have there is nothing to count: the page says so in words, and draws no empty list
  const counted = counts.total > 0;
  const listed = others.length > 0;
  const numbered = others.flatMap((r) => r.lines)[0]?.id; // CR-148: the first line number on the page, to say what the numbers are
  const typos = report.rows.filter((r) => r.typo !== undefined).length; // CR-75
  // CR-106: name only the kind that is missing, counted from the same rows as the verdict (a job condition is never counted)
  const blocker = v.blocker ? blockerSentence(report.rows.filter((r) => r.rule !== "condition").map((r) => ({ group: r.group, type: r.type, status: r.status }))) : null;
  const why = blockerWhyOf(report); // CR-120: under the label, why it is Long shot when a missing must-have language or logistics requirement sets it
  const job = [report.title, report.company].filter(Boolean).join(", ");
  return (
    <>
      <div className="app-top">
        {job && <p className="app-top-job">{job}</p>}
        {onAgain && (
          <button className="btn btn-secondary" onClick={onAgain}>
            {L.LIVE_AGAIN}
          </button>
        )}
      </div>
      <section id="verdict" className="flex flex-col gap-3 sm:gap-5" aria-labelledby="verdict-headline">
        <div className="result-head">
          <div className="flex min-w-0 flex-col gap-1">
            <Headline id="verdict-headline" ref={headlineRef} tabIndex={-1} className="result-title">
              {headlineOf(report)}
            </Headline>
            <p className="muted small">{job ? `${job}. ${L.LIVE_CHECKED_LINE}` : L.LIVE_CHECKED_LINE}</p>
            {cv && <p className="muted small truncate">{CV_CHECKED(cv.file, cv.first)}</p>}
            {/* CR-81: the heading and the cards already say the counts; only what could not be judged has no card */}
            {counted ? v.mustTotal - v.mustJudged > 0 && <p className="font-medium">{L.LIVE_UNJUDGED(v.mustTotal - v.mustJudged)}</p> : <p>{L.LIVE_NO_MUSTS}</p>}
            {blocker && <p className="small error-text">{blocker}</p>}
            {short && <p className="small font-medium">{YEARS_SHORT(short.quote)}</p>}
            {unsaid.length > 0 && <p className="small font-medium">{LEVEL_COUNTED(unsaid.map((r) => `“${r.quote}”`).join(", "))}</p>}
            {readAs.map((r) => (
              <p key={r.id} className="small font-medium">
                {LEVEL_READ(r.quote, r.level)}
              </p>
            ))}
            {report.dropped > 0 && <p className="muted small">{L.LIVE_DROPPED(report.dropped)}</p>}
          </div>
        </div>
        {/* CR-70: with no must-have there is nothing to count, so no card of zeros: the sentence above says it */}
        {counted && (
          <div className="figure-cards">
            <div className="figure-card figure-fit" data-card="fit">
              <Ring {...counts} />
              <div className="min-w-0">
                <p className="figure" data-testid="verdict-level">
                  {v.level}
                </p>
                <p className="figure-note">{L.LIVE_FIT_LABEL}</p>
                {why && (
                  <p className="figure-note" data-testid="verdict-why">
                    {why}
                  </p>
                )}
              </div>
            </div>
            {CARDS.map((k) => {
              const to = firstMust(k);
              const inside = (
                <>
                  <span className="tile" data-tone={k}>
                    <Icon name={k} />
                  </span>
                  <span className="figure block" data-figure>{`${counts[k]} ${L.LIVE_CARD_WORD[k]}`}</span>
                  <span className="figure-note block">{L.LIVE_CARD_NOTE[k]}</span>
                </>
              );
              // in the demo the tiles stay plain: its keyboard path goes from the headline straight to "check your own CV"
              return to && !demo ? (
                <button key={k} type="button" className="figure-card figure-link" data-card={k} data-to={`req-${to}`} onClick={() => jumpTo(`req-${to}`)}>
                  {inside}
                </button>
              ) : (
                <div key={k} className="figure-card" data-card={k}>
                  {inside}
                </div>
              );
            })}
          </div>
        )}
      </section>
      {/* CR-149: the conditions that can decide before the rest is read, above the rows. Read from the ad's text; no row, count or level changes. */}
      {ad && <DecidesView report={report} ad={ad} cv={cvLines} />}
      {/* CR-141: from this result to what to do with the CV */}
      {onPlan && <CvPlanOffer onOpen={onPlan} />}
      <div className={aside && listed ? "result-columns result-columns-side" : "result-columns"}>
        {listed && (
          <section id="requirements" className="card flex flex-col gap-2">
            <h2 className="result-heading">{L.LIVE_REQUIREMENTS_TITLE}</h2>
            {numbered && <p className="muted small">{LINE_KEY(numbered)}</p>}
            <ul>
              {others.map((r) => (
                <LiveRowView key={r.id} row={r} />
              ))}
            </ul>
            {typos > 0 && <p className="muted small">{L.LIVE_TYPOS(typos)}</p>}
            {!demo && <WordsHelp />}
          </section>
        )}
        {aside && (
          <div className="result-aside">
            {conditions.length > 0 && (
              <section id="conditions" className="card flex flex-col gap-3">
                <h2 className="result-heading">{L.LIVE_CONDITIONS_TITLE}</h2>
                <p className="muted small">{L.LIVE_CONDITIONS_NOTE}</p>
                <ul className="flex flex-col gap-3">
                  {conditions.map((c) => (
                    <li key={c.id} className="font-medium">
                      {c.quote}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {qualities.length > 0 && (
              <section id="qualities" className="card flex flex-col gap-3">
                <h2 className="result-heading">{L.LIVE_QUALITIES_TITLE}</h2>
                <p className="muted small">
                  {L.LIVE_QUALITIES_NOTE} {QUALITIES_UNCOUNTED}
                </p>
                <ul className="flex flex-col gap-3">
                  {qualities.map((q) => (
                    <li key={q.id} className="flex flex-col gap-1" data-status={q.status}>
                      {/* CR-81 (5): no "lines that may hint at it": the model picks them and no code can check the link between a line and a trait, so a weak guess was shown as a hint. The data stays in the report (q.hints). */}
                      <p className="font-medium">{q.quote}</p>
                      {/* CR-150: a line stands here only by a word list code can check (CR-81), never by the model's pick */}
                      {workLines(q.quote, cvLines).length > 0 && (
                        <>
                          <p className="muted small">{TRAIT_WORK}</p>
                          {workLines(q.quote, cvLines).map((l) => (
                            <p key={l.id} className="small">
                              <span className="muted">{l.id}</span>: {cutLine(l.text) ?? l.text}
                            </p>
                          ))}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
      {/* CR-132: one thing to do today, chosen by code (lib/v2/live/nextStep.ts); and what an ad says against itself. CR-140: no wider than a line that can be read */}
      {(step || years !== null) && (
        <div className="card flex max-w-3xl flex-col gap-2" data-testid="next-step">
          {step && (
            <>
              <h2 className="result-heading">{NEXT_TITLE}</h2>
              <p>{NEXT_STEP[step.kind](step.row?.quote ?? "", ...(step.more ?? []).map((r) => r.quote))}</p>
            </>
          )}
        {/* CR-132 (finding F38): the next person, or another CV: without going through the menu */}
        {onNew && (
          <button type="button" className="btn btn-secondary self-start" data-testid="new-check" onClick={onNew}>
            {L.LIVE_NAV_NEW}
          </button>
        )}
          {years !== null && <p className="callout callout-warn">{JUNIOR_YEARS(years)}</p>}
        </div>
      )}
    </>
  );
}
