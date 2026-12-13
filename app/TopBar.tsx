"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LINK_PRIVACY } from "@/lib/privacy/messages";
import { LINK_APPLICATIONS } from "@/lib/shell/boardWording";
import { TOP_DEMO } from "@/lib/shell/wording";
import { MARKET_TITLE } from "@/lib/v2/market/wording";
import BrandMark from "./BrandMark";
import { showsTopBar } from "./shell";
import ThemeToggle from "./ThemeToggle";

// CR-69: a <header>, so a screen reader has it as the banner.
// ST-8: the slim bar that stays at the top of the first screen and the privacy page (not the demo, app/shell.ts). prefetch off, like every other link
// of the page, so no other page is fetched in the background.
// CR-74: the link to the page you are on is not a link: a click on it showed nothing. A page of the switched-on site is built as "/privacy/v2" and shown as "/privacy" (proxy.ts), so the end is cut off:
// the server and the browser then agree.
// CR-88: the market view, only where it is switched on (app/layout.tsx); like "Applications", it has room on a wide screen only.
export default function TopBar({ market = false }: { market?: boolean }) {
  const pathname = usePathname();
  const here = pathname.replace(/\/v2$/, "");
  if (!showsTopBar(pathname)) return null;
  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <span className="brand">
          <BrandMark size={24} />
          <span className="brand-name">Career Co-pilot</span>
        </span>
        <nav className="topbar-links">
          {here === "/applications" ? (
            <span aria-current="page" className="topbar-link topbar-link-wide">
              {LINK_APPLICATIONS}
            </span>
          ) : (
            <Link href="/applications" prefetch={false} className="topbar-link topbar-link-wide">
              {LINK_APPLICATIONS}
            </Link>
          )}
          {market &&
            (here === "/v2/market" ? (
              <span aria-current="page" className="topbar-link topbar-link-wide">
                {MARKET_TITLE}
              </span>
            ) : (
              <Link href="/v2/market" prefetch={false} className="topbar-link topbar-link-wide">
                {MARKET_TITLE}
              </Link>
            ))}
          <Link href="/demo" prefetch={false} className="topbar-link">
            {TOP_DEMO}
          </Link>
          {here === "/privacy" ? (
            <span aria-current="page" className="topbar-link">
              {LINK_PRIVACY}
            </span>
          ) : (
            <Link href="/privacy" prefetch={false} className="topbar-link">
              {LINK_PRIVACY}
            </Link>
          )}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
