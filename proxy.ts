import { NextResponse } from "next/server";
import { liveEnabled } from "./lib/v2/live/config";

// CR-54 part C: the switch V2_ENABLED. On: "Check my fit" is version 2, so the front page "/" shows the v2 flow (a rewrite: the address stays "/"). Off (the default): the request goes on as it was and
// version 1 is exactly as it is today. Read at request time.
// CR-62: the privacy page follows the same switch, the same way: on, "/privacy" shows app/privacy/v2/page.tsx. That page's own address always leads back to "/privacy", so its words are never shown while
// the switch is off. Nothing else is matched: /v2, /demo and every route are untouched.
export function proxy(request: Request) {
  const { pathname } = new URL(request.url);
  if (pathname === "/privacy/v2") return NextResponse.redirect(new URL("/privacy", request.url));
  if (!liveEnabled()) return NextResponse.next();
  return NextResponse.rewrite(new URL(pathname === "/privacy" ? "/privacy/v2" : "/v2", request.url));
}

export const config = { matcher: ["/", "/privacy", "/privacy/v2"] };
