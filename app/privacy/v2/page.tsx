import type { Metadata } from "next";
import Link from "next/link";
import { COOKIE_FACT_IDS, FACTS, V1_ONLY_FACT_IDS } from "@/lib/privacy/facts";
import {
  CLAIM_C10,
  CLAIM_C18,
  CLAIM_C20,
  CLAIM_C21,
  CLAIM_C22,
  CLAIM_C4,
  CLAIM_C5,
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
} from "@/lib/privacy/messages";
import {
  MARKET_PH,
  MARKET_PI1,
  MARKET_PI2,
  MARKET_PI3,
  MARKET_PM1,
  MARKET_PM2,
  MARKET_PM3,
  MARKET_PM4,
  MARKET_PM5,
  MARKET_PM6,
  MARKET_R1,
  MARKET_R2,
} from "@/lib/privacy/messagesMarket";
import { AFTER_AS_H, AFTER_AS1, AFTER_AS2, AFTER_AS3, AFTER_AS4, AFTER_AS6, AFTER_AS7, AFTER_AT1, AFTER_AT2 } from "@/lib/privacy/messagesAfter";
import {
  V2_HEADING_LIMITS,
  V2_HEADING_LINK,
  V2_J1,
  V2_J2,
  V2_J3,
  V2_J4,
  V2_J5,
  V2_J6,
  V2_J7,
  V2_P1,
  V2_P10,
  V2_P2,
  V2_P3,
  V2_P4,
  V2_P5,
  V2_P6,
  V2_P7,
  V2_P7B,
  V2_P7C,
  V2_P7D,
  V2_P8,
  V2_P9,
} from "@/lib/privacy/messagesV2";
import { switchesOf } from "@/lib/v2/switches";

// CR-62: what /privacy shows when the version 2 switch is on. proxy.ts serves this page under the address /privacy; its own address, /privacy/v2, leads back to /privacy, so a visitor never sees it with
// the switch off. Switch off: app/privacy/page.tsx, unchanged. Static like that page, and no word is typed here: version 2's approved sentences (lib/privacy/messagesV2.ts) and the sentences of version 1
// that stay true while "/" is version 2, because the pages they describe can still be reached (the board, the demo, the footer, the saved data). Version 1's own check cannot be reached then, so its
// sentences and the facts about its AI service (V1_ONLY_FACT_IDS) are left out. tests/v2live/privacyPage.test.ts holds the whole page.
// CR-101: advice and interview questions under one checked ad (their own switches, no Market view needed) add a section, and the CV file check one more; all DRAFT (lib/privacy/messagesAfter.ts).
// CR-94: with the Market view on there is a section more and two sentences say more; with interview prep on too, the section ends with its three (lib/privacy/messagesMarket.ts). The page is static, so the
// two switches are read when the site is built, as the top bar's link is: a switch changed in Vercel counts only after a new deployment, which builds again. tests/market/privacySwitch.test.ts holds it.

export const metadata: Metadata = {
  title: PRIVACY_TITLE,
  description: PRIVACY_DESCRIPTION,
};

export const ensureStatic = "navigation";

const SHOWN = FACTS.filter((f) => !V1_ONLY_FACT_IDS.includes(f.id));
const CONFIRMED = SHOWN.filter((f) => f.status === "confirmed");
const OPEN = SHOWN.filter((f) => f.status === "not-confirmed");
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

export default function PrivacyV2Page() {
  const { market, gaps, interview: interviewOn, ats } = switchesOf();
  const interview = market && interviewOn; // the Market view's three sentences about interview prep stay with the Market view
  const single = !market && (gaps || interviewOn); // CR-101: advice and questions under one checked ad; with the Market view on they are asked there (its sentences above)
  return (
    <main className="page article">
      <h1 className="title">{PRIVACY_TITLE}</h1>

      <section className="stack">
        <h2 className="section-title">{HEADING_LEAVES}</h2>
        <p>{V2_P1}</p>
        <p>{V2_P2}</p>
        <p>{V2_P3}</p>
        <p>{V2_P4}</p>
        <p>{V2_P5}</p>
        <p>{CLAIM_C21}</p>
        <p>{CLAIM_C22}</p>
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_PROCESSORS}</h2>
        <p>{V2_P9}</p>
        {PROCESSOR_FACTS.map(confirmedFact)}
        {OPEN.length ? <p>{NOT_CONFIRMED_POINTER}</p> : null}
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_STORED}</h2>
        <p>{market ? MARKET_R1 : V2_P6}</p>
        <p>{CLAIM_C4}</p>
        <p>{CLAIM_C20}</p>
        <p>{CLAIM_C5}</p>
        <p>{CLAIM_C18}</p>
        <p>{CLAIM_C10}</p>
      </section>

      {market ? (
        <section className="stack">
          <h2 className="section-title">{MARKET_PH}</h2>
          <p>{MARKET_PM1}</p>
          <p>{MARKET_PM2}</p>
          <p>{MARKET_PM3}</p>
          <p>{MARKET_PM4}</p>
          <p>{MARKET_PM5}</p>
          <p>{MARKET_PM6}</p>
          {interview ? (
            <>
              <p>{MARKET_PI1}</p>
              <p>{MARKET_PI2}</p>
              <p>{MARKET_PI3}</p>
            </>
          ) : null}
        </section>
      ) : null}

      {single ? (
        <section className="stack">
          <h2 className="section-title">{AFTER_AS_H}</h2>
          {gaps ? <p>{AFTER_AS1}</p> : null}
          {interviewOn ? <p>{AFTER_AS2}</p> : null}
          <p>{AFTER_AS3}</p>
          <p>{AFTER_AS4}</p>
          <p>{MARKET_PM5}</p>
          {gaps ? <p>{AFTER_AS6}</p> : null}
          {interviewOn ? <p>{AFTER_AS7}</p> : null}
        </section>
      ) : null}

      {ats ? (
        <section className="stack">
          <h2 className="section-title">{AFTER_AT1}</h2>
          <p>{AFTER_AT2}</p>
        </section>
      ) : null}

      <section className="stack">
        <h2 className="section-title">{V2_HEADING_LIMITS}</h2>
        <p>{V2_P8}</p>
        <p>{V2_P10}</p>
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_LOGGED}</h2>
        <p>{V2_P7}</p>
        <p>{V2_P7B}</p>
        <p>{V2_P7C}</p>
        <p>{V2_P7D}</p>
      </section>

      <section className="stack">
        <h2 className="section-title">{V2_HEADING_LINK}</h2>
        <p>{V2_J1}</p>
        <p>{V2_J2}</p>
        <p>{V2_J3}</p>
        <p>{V2_J4}</p>
        <p>{V2_J5}</p>
        <p>{V2_J6}</p>
        <p>{V2_J7}</p>
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_COOKIES}</h2>
        <p>{CLAIM_C7}</p>
        {COOKIE_FACTS.map(confirmedFact)}
      </section>

      <section className="stack">
        <h2 className="section-title">{HEADING_CONTROLS}</h2>
        <p>{market ? MARKET_R2 : CLAIM_C9}</p>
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

      <div className="small mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--line-soft)] pt-4">
        <Link href="/" prefetch={false} className="link inline-block py-2.5">
          {LABEL_BACK_TO_APP}
        </Link>
        <Link href="/demo" prefetch={false} className="link inline-block py-2.5">
          {LABEL_TO_DEMO}
        </Link>
      </div>
    </main>
  );
}
