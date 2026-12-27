import Link from "next/link";
import MailtoText from "../MailtoText";
import { FOOTER_BUILDING } from "@/lib/shell/footer";
import { TOP_DEMO } from "@/lib/shell/wording";
import * as L from "@/lib/v2/live/wording";
import { HERO_FILE_LINE } from "@/lib/v2/ats/repairWording";
import { ATS_TITLE } from "@/lib/v2/ats/wording";

// CR-66 C1: the top of "/" as the website mockup's recipe (docs/design/new-direction/): a dark band with a glow and two light ribbons, the headline in its gradient, and two buttons. The ribbons are ONE inline
// drawing, hidden from screen readers; no picture is fetched. No picture of the product: the tool itself is right below. The second button's words and address are the navigation's own ("Try the demo").

// each ribbon: a wide soft copy for the glow, the line, a thin bright core, and a second line outside it along which a light flows
const LEFT = "M -60 600 C 80 540, 130 410, 170 290 S 330 40, 560 -20";
const LEFT_FLOW = "M -80 660 C 90 600, 160 450, 210 320 S 380 70, 620 10";
const RIGHT = "M 1500 560 C 1360 520, 1310 400, 1270 280 S 1110 40, 880 -20";
const RIGHT_FLOW = "M 1520 620 C 1350 580, 1280 440, 1230 310 S 1060 70, 820 10";

function Ribbon({ path, flow, paint }: { path: string; flow: string; paint: string }) {
  return (
    <>
      <path d={path} stroke={paint} strokeWidth="22" opacity="0.45" style={{ filter: "blur(9px)" }} />
      <path d={path} stroke={paint} strokeWidth="2.5" />
      <path d={path} stroke="#e6fffb" strokeWidth="1" opacity="0.7" />
      <path className="v2-flow" d={flow} stroke={paint} strokeWidth="1" opacity="0.7" />
    </>
  );
}

function Light() {
  return (
    <>
      <div className="v2-glow" aria-hidden={true} />
      <div className="v2-grid" aria-hidden={true} />
      <div className="v2-light" aria-hidden={true}>
        <svg className="v2-ribbons" focusable="false" viewBox="0 0 1440 640" preserveAspectRatio="none" fill="none" strokeLinecap="round">
          <defs>
            <linearGradient id="v2-ribbon-left" gradientUnits="userSpaceOnUse" x1="-60" y1="600" x2="620" y2="0">
              <stop offset="0" stopColor="#5ccbbd" stopOpacity="0" />
              <stop offset="0.5" stopColor="#8ff0e4" />
              <stop offset="0.8" stopColor="#60a5fa" />
              <stop offset="1" stopColor="#60a5fa" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="v2-ribbon-right" gradientUnits="userSpaceOnUse" x1="1500" y1="600" x2="820" y2="0">
              <stop offset="0" stopColor="#34d399" stopOpacity="0" />
              <stop offset="0.5" stopColor="#8ff0e4" />
              <stop offset="0.85" stopColor="#5ccbbd" />
              <stop offset="1" stopColor="#5ccbbd" stopOpacity="0" />
            </linearGradient>
          </defs>
          <Ribbon path={LEFT} flow={LEFT_FLOW} paint="url(#v2-ribbon-left)" />
          <Ribbon path={RIGHT} flow={RIGHT_FLOW} paint="url(#v2-ribbon-right)" />
        </svg>
      </div>
    </>
  );
}

// CR-133 (part 6): `fileCheck` adds the third way in, the one that needs no code
export default function Hero({ onCheck, fileCheck = false }: { onCheck: () => void; fileCheck?: boolean }) {
  return (
    <div className="v2-hero">
      <Light />
      <h1 className="v2-hero-title v2-rise">{L.LIVE_HERO_TITLE}</h1>
      <p className="v2-hero-line v2-rise v2-rise-2">{L.LIVE_HERO_LINE}</p>
      <div className="v2-hero-actions v2-rise v2-rise-3">
        <button type="button" className="btn btn-site btn-hero" onClick={onCheck}>
          {L.LIVE_CHECK}
        </button>
        <Link href="/demo" prefetch={false} className="btn btn-ghost btn-hero">
          {TOP_DEMO}
        </Link>
        {fileCheck && (
          <Link href="/v2/ats" prefetch={false} className="btn btn-ghost btn-hero">
            {ATS_TITLE}
          </Link>
        )}
      </div>
      {/* CR-123: which button needs the code, and that the site is not finished; a first-time visitor reads both without scrolling */}
      <div className="v2-hero-notes v2-rise v2-rise-3">
        <p>
          <MailtoText text={L.LIVE_HERO_CODES} />
        </p>
        {fileCheck && <p>{HERO_FILE_LINE}</p>}
        <p>{FOOTER_BUILDING}</p>
      </div>
    </div>
  );
}
