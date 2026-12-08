import { NextResponse } from "next/server";
import { liveEnabled } from "./lib/v2/live/config";

// CR-54 part C: the switch V2_ENABLED. On: "Check my fit" is version 2, so the front page "/" shows the v2 flow (a rewrite: the address stays "/"). Off (the default): the request goes on as it was and
// version 1 is exactly as it is today. Read at request time.
// CR-62: the privacy page follows the same switch, the same way: on, "/privacy" shows app/privacy/v2/page.tsx. That page's own address always leads back to "/privacy", so its words are never shown while
// the switch is off.
// CR-62b: /v2 is not on main either, so with the switch off it answers as an address with no page (404). The routes check the switch themselves.
// CR-63: /applications, /plans, /demo and /demo/applications stay version 1's, but some of their sentences stop being true, so they follow the switch too: on, each shows its v2 folder's page (the same page
// with the approved replacements). Those addresses of their own lead back to the plain one when the switch is on, and are not there when it is off. Nothing else is matched.
const WORDS_FOLLOW = ["/applications", "/plans", "/demo", "/demo/applications"];

export function proxy(request: Request) {
  const { pathname } = new URL(request.url);
  const to = (path: string) => new URL(path, request.url);
  const notThere = () => NextResponse.rewrite(to("/no-such-page"));
  if (pathname === "/privacy/v2") return NextResponse.redirect(to("/privacy"));
  if (pathname === "/v2") return liveEnabled() ? NextResponse.next() : notThere();
  const plain = WORDS_FOLLOW.find((path) => pathname === `${path}/v2`);
  if (plain) return liveEnabled() ? NextResponse.redirect(to(plain)) : notThere();
  if (!liveEnabled()) return NextResponse.next();
  return NextResponse.rewrite(to(pathname === "/" ? "/v2" : `${pathname}/v2`));
}

export const config = { matcher: ["/", "/privacy", "/privacy/v2", "/v2", "/applications", "/applications/v2", "/plans", "/plans/v2", "/demo", "/demo/v2", "/demo/applications", "/demo/applications/v2"] };
