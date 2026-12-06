import type { Metadata } from "next";
import Link from "next/link";
import { COOKIE_FACT_IDS, FACTS } from "@/lib/privacy/facts";
import {
  CLAIM_C1,
  CLAIM_C10,
  CLAIM_C13,
  CLAIM_C15,
  CLAIM_C16,
  CLAIM_C17,
  CLAIM_C18,
  CLAIM_C19,
  CLAIM_C2,
  CLAIM_C20,
  CLAIM_C21,
  CLAIM_C22,
  CLAIM_C3A,
  CLAIM_C3B,
  CLAIM_C4,
  CLAIM_C5,
  CLAIM_C6,
  CLAIM_C7,
  CLAIM_C8,
  CLAIM_C9,
  HEADING_CONTROLS,
  HEADING_COOKIES,
  HEADING_DEMO,
  HEADING_LEAVES,
  HEADING_LOGGED,
  HEADING_NOT_CONFIRMED,
  HEADING_PROCESSORS,
  HEADING_STORED,
  LABEL_BACK_TO_APP,
  LABEL_CHECKED_ON,
  LABEL_SOURCE,
  LABEL_TO_DEMO,
  NOT_CONFIRMED_POINTER,
  PRIVACY_DESCRIPTION,
  PRIVACY_TITLE,
  PROCESSORS_INTRO,
} from "@/lib/privacy/messages";

// Step 9.3, stage 2.3 (docs/PLAN-9.3.md section 6, amendments A10 and A13): the privacy page. A static server component: no client code, no request,
// no clock, no storage. EVERY visible word comes from lib/privacy/messages.ts or from the words, source and date of lib/privacy/facts.ts; this file
// types no sentence (tests/privacyPage.test.ts M1, M4, M8). Each fact is shown once: a confirmed fact under its topic (CR-13: COOKIE_FACT_IDS), a not-confirmed fact only
// under the last heading, as its fixed sentence; that heading and the line pointing to it are there only while a fact is open (CR-16). A quoted fact is shown in quotation marks (the <q> element) with its source and date; an observed
// fact as a plain statement with its source and date. The rate limit (claim C14) is fact U9. No Impressum and no contact line: the owner decides
// (PLAN-9.3 section 7; CR-42 added the feedback link, see below). The wording of this page was approved by the owner on 2026-12-04 (WORDING_APPROVED_ON);
// CLAIM_C13 and the changes to C3b and C16 made since then (CR-12, the CV bullets) were approved by the owner the same day (CR-13); the later change to C13 and the description on 2026-12-05 (CR-18).
// CLAIM_C19 and the changes to C3b, C15 and C16 for the interview pack were approved by the reviewer on 2026-12-05 (CR-32), under the owner's delegation.
// CLAIM_C20 (the applications board) and CLAIM_C21 (the LinkedIn link), CR-36, were approved by the reviewer on 2026-12-05 (CR-37); the owner's final look
// follows after the merge.
// CLAIM_C22 (the "Send feedback" mailto link in every footer), CR-42, was approved by the reviewer on 2026-12-06. There is still no Impressum: the one contact is that link.

export const metadata: Metadata = {
  title: PRIVACY_TITLE,
  description: PRIVACY_DESCRIPTION,
};

// The build fails if this page ever needs request-time rendering (docs of Next: ensureStatic, with cacheComponents on).
export const ensureStatic = "navigation";

const CONFIRMED = FACTS.filter((f) => f.status === "confirmed");
const OPEN = FACTS.filter((f) => f.status === "not-confirmed");
const COOKIE_FACTS = CONFIRMED.filter((f) => COOKIE_FACT_IDS.includes(f.id));
const PROCESSOR_FACTS = CONFIRMED.filter((f) => !COOKIE_FACT_IDS.includes(f.id));

function confirmedFact(f: (typeof CONFIRMED)[number]) {
  return (
    <div key={f.id} className="flex flex-col gap-2">
      <p>{f.kind === "quoted" ? <q>{f.words}</q> : f.words}</p>
      <p className="muted small">
        {LABEL_SOURCE}: {f.source}. {LABEL_CHECKED_ON}: {f.date}.
      </p>
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <main className="page article">
      <h1 className="title">{PRIVACY_TITLE}</h1>

      <section className="stack">
        <h2 className="section-title">{HEADING_LEAVES}</h2>
        <p>{CLAIM_C1}</p>
        <p>{CLAIM_C2}</p>
        <p>{CLAIM_C3A}</p>
        <p>{CLAIM_C15}</p>
        <p>{CLAIM_C17}</p>
        <p>{CLAIM_C13}</p>
        <p>{CLAIM_C19}</p>
        <p>{CLAIM_C21}</p>
        <p>{CLAIM_C22}</p>
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_STORED}</h2>
        <p>{CLAIM_C3B}</p>
        <p>{CLAIM_C4}</p>
        <p>{CLAIM_C20}</p>
        <p>{CLAIM_C5}</p>
        <p>{CLAIM_C16}</p>
        <p>{CLAIM_C18}</p>
        <p>{CLAIM_C10}</p>
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_LOGGED}</h2>
        <p>{CLAIM_C6}</p>
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_PROCESSORS}</h2>
        <p>{PROCESSORS_INTRO}</p>
        {PROCESSOR_FACTS.map(confirmedFact)}
        {OPEN.length ? <p>{NOT_CONFIRMED_POINTER}</p> : null}
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_COOKIES}</h2>
        <p>{CLAIM_C7}</p>
        {COOKIE_FACTS.map(confirmedFact)}
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_CONTROLS}</h2>
        <p>{CLAIM_C9}</p>
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_DEMO}</h2>
        <p>{CLAIM_C8}</p>
      </section>

      {OPEN.length ? (
        <section className="stack">
          <h2 className="section-title">{HEADING_NOT_CONFIRMED}</h2>
          <ul className="list-disc pl-5">
            {OPEN.map((f) => (
              <li key={f.id}>{f.words}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <nav className="small mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--line-soft)] pt-4">
        <Link href="/" prefetch={false} className="link inline-block py-2">
          {LABEL_BACK_TO_APP}
        </Link>
        <Link href="/demo" prefetch={false} className="link inline-block py-2">
          {LABEL_TO_DEMO}
        </Link>
      </nav>
    </main>
  );
}
