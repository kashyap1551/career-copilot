// CR-149: "What decides first": above the rows, the conditions of the ad that can end an application before the rest is read (lib/v2/decides/find.ts: word lists, no AI, on this device). It only reads:
// no row, count or level changes. It says what the ad asks and what the CV shows, never what will happen. DRAFT words in lib/v2/decides/wording.ts.

import { conditions, cvShows, rowsFor, type Condition, type CvLine } from "@/lib/v2/decides/find";
import * as W from "@/lib/v2/decides/wording";
import { cutLine } from "@/lib/v2/live/cutLine";
import { rowNote } from "@/lib/v2/live/rowNote";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import { LIVE_SHOW_FULL_LINE } from "@/lib/v2/live/wording";

const MAX_SHOWN = 4;

const Words = ({ text }: { text: string }) => {
  const cut = cutLine(text);
  return (
    <>
      <p className="font-medium">“{cut ?? text}”</p>
      {cut !== null && (
        <details className="from-cv">
          <summary className="muted">{LIVE_SHOW_FULL_LINE}</summary>
          <p>{text}</p>
        </details>
      )}
    </>
  );
};

function Item({ condition, cv, report }: { condition: Condition; cv: CvLine[]; report: LiveReport }) {
  const lines = cvShows(condition, cv, report.rows);
  const about = rowsFor(condition, report.rows);
  const counted = about.some((r) => r.group === "must");
  // CR-150: a language asked in a word and Missing: which level the word was read as is said here too
  const short = condition.kind === "language" ? about.find((r) => r.type === "language" && r.status === "missing") : undefined;
  const readAs = short ? rowNote(short) : null;
  const strict = condition.strict === "must" ? W.DECIDES_MUST : counted ? W.DECIDES_UNSAID_MUST : W.DECIDES_UNSAID;
  return (
    <li className="decides-item flex flex-col gap-1" data-decides={condition.kind}>
      <Words text={condition.quote} />
      {condition.kind === "permit" ? (
        <p className="small">{W.DECIDES_PERMIT}</p>
      ) : (
        <>
          <p className="small">{strict}</p>
          {lines.length === 0 ? (
            <p className="small muted">{W.DECIDES_NOT_IN_CV}</p>
          ) : (
            lines.map((l) => (
              <p key={l.id} className="small muted">
                {W.DECIDES_CV} {l.id}: {cutLine(l.text) ?? l.text}
              </p>
            ))
          )}
          {readAs !== null && <p className="small muted">{readAs}</p>}
        </>
      )}
    </li>
  );
}

export default function DecidesView({ report, ad, cv }: { report: LiveReport; ad: string; cv: CvLine[] }) {
  const all = conditions(ad, report.rows.map((r) => r.quote));
  const asked = all.filter((c) => c.strict !== "nice");
  const plus = all.filter((c) => c.strict === "nice").slice(0, MAX_SHOWN);
  return (
    <section className="card flex max-w-3xl flex-col gap-3" data-testid="decides" aria-labelledby="decides-title">
      <h2 id="decides-title" className="result-heading">
        {W.DECIDES_TITLE}
      </h2>
      {/* the text stays at a readable line length; the card is as wide as the others */}
      <div className="flex max-w-2xl flex-col gap-3">
        {asked.length === 0 ? (
          <p className="small">{plus.length > 0 ? W.DECIDES_ONLY_PLUS : W.DECIDES_NONE}</p>
        ) : (
          <>
            <p className="muted small">{W.DECIDES_NOTE}</p>
            <ul className="flex flex-col gap-3">
              {asked.slice(0, MAX_SHOWN).map((c) => (
                <Item key={`${c.kind} ${c.quote}`} condition={c} cv={cv} report={report} />
              ))}
            </ul>
            {asked.length > MAX_SHOWN && <p className="muted small">{W.DECIDES_MORE}</p>}
          </>
        )}
        {plus.length > 0 && <p className="muted small">{W.DECIDES_PLUS(plus.map((c) => `“${cutLine(c.quote) ?? c.quote}”`).join(", "))}</p>}
      </div>
    </section>
  );
}
