import Link from "next/link";
import { LINK_PRIVACY_NOTICE } from "@/lib/privacy/messages";
import { V2_P2 } from "@/lib/privacy/messagesV2";
import { exampleRow } from "@/lib/v2/live/example";
import * as L from "@/lib/v2/live/wording";
import LiveRowView from "./LiveRowView";

// CR-67 B: the three sections below the tool on the first screen of "/", in the Ribbons look (docs/design/own-look/DESIGN.md; the source is docs/design/new-direction/career-copilot-site-v2.html): the dark
// website again, soft glows on alternating sides, two glass cards, each section fading into the next. Nothing here reads, sends or keeps anything. The example row is built by code (lib/v2/live/example.ts);
// the privacy card holds approved sentences only (tests/v2live/sections.test.ts checks each word for word). CR-69: with the approved P2 and a link to /privacy.
const EXAMPLE_ROW = exampleRow();

const Glow = ({ side }: { side: "left" | "right" | "middle" }) => <div className="v2-side-glow" data-side={side} aria-hidden={true} />;

export default function SiteSections({ onCheck }: { onCheck: () => void }) {
  return (
    <div className="v2-below">
      <div className="v2-fade v2-fade-in" aria-hidden={true} />
      <div className="v2-night">
        <section className="v2-section v2-proof" data-section="proof" aria-labelledby="proof-title">
          <Glow side="left" />
          <div className="v2-section-words">
            <h2 id="proof-title" className="v2-section-title">
              {L.LIVE_PROOF_TITLE}
            </h2>
            <p className="v2-section-line">{L.LIVE_PROOF_LINE}</p>
          </div>
          <figure className="v2-glass-card">
            <figcaption className="v2-example-mark">{L.LIVE_EXAMPLE_MARK}</figcaption>
            <ul>
              <LiveRowView row={EXAMPLE_ROW} />
            </ul>
          </figure>
        </section>

        <section className="v2-section" data-section="privacy" aria-labelledby="stays-title">
          <Glow side="right" />
          <div className="v2-glass-card v2-stays">
            <h2 id="stays-title" className="v2-section-title">
              {L.LIVE_STAYS_TITLE}
            </h2>
            <div className="flex min-w-0 flex-col items-start gap-4">
              <p className="v2-section-line">{L.LIVE_FILE_NOTE}</p>
              <p className="v2-section-line">{L.LIVE_INFO}</p>
              <p className="v2-section-line">{V2_P2}</p>
              <Link href="/privacy" target="_blank" rel="noopener noreferrer" prefetch={false} className="link inline-block py-2">
                {LINK_PRIVACY_NOTICE}
              </Link>
            </div>
          </div>
        </section>

        <section className="v2-section v2-last" data-section="last" aria-labelledby="last-title">
          <Glow side="middle" />
          <h2 id="last-title" className="v2-section-title">
            {L.LIVE_LAST_TITLE}
          </h2>
          <button type="button" className="btn btn-site btn-hero" onClick={onCheck}>
            {L.LIVE_CHECK}
          </button>
        </section>
      </div>
    </div>
  );
}
