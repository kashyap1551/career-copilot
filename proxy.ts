import { NextResponse } from "next/server";
import { liveEnabled } from "./lib/v2/live/config";

// CR-54 part C: the switch V2_ENABLED. On: "Check my fit" is version 2, so the front page "/" shows the v2 flow (a rewrite: the address stays "/"). Off (the default): the request goes on as it was and
// version 1 is exactly as it is today. Read at request time.
// CR-62: the privacy page follows the same switch, the same way: on, "/privacy" shows app/privacy/v2/page.tsx. That page's own address always leads back to "/privacy", so its words are never shown while
// the switch is off.
// CR-62b: /v2 is not on main either, so with the switch off it answers as an address with no page (404). Nothing else is matched: /demo and the other pages are untouched, and the routes check the switch themselves.
export function proxy(request: Request) {
  const { pathname } = new URL(request.url);
  if (pathname === "/privacy/v2") return NextResponse.redirect(new URL("/privacy", request.url));
  if (pathname === "/v2") return liveEnabled() ? NextResponse.next() : NextResponse.rewrite(new URL("/no-such-page", request.url));
  if (!liveEnabled()) return NextResponse.next();
  return NextResponse.rewrite(new URL(pathname === "/privacy" ? "/privacy/v2" : "/v2", request.url));
}

export const config = { matcher: ["/", "/privacy", "/privacy/v2", "/v2"] };
