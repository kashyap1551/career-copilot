import { NextResponse } from "next/server";
import { liveEnabled } from "./lib/v2/live/config";

// CR-54 part C: the switch V2_ENABLED. On: "Check my fit" is version 2, so the front page "/" shows the v2 flow (a rewrite: the address stays "/"). Off (the default): the request goes on as it was and
// version 1 is exactly as it is today. Only "/" is matched; /v2, /demo, /privacy and every route are untouched. Read at request time.
export function proxy(request: Request) {
  return liveEnabled() ? NextResponse.rewrite(new URL("/v2", request.url)) : NextResponse.next();
}

export const config = { matcher: ["/"] };
