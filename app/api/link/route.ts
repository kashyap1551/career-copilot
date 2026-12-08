import { checkAccess } from "@/lib/ai/accessCode";
import { jsonNoStore } from "@/lib/ai/noStore";
import { linkReadsCap } from "@/lib/joblink/config";
import { handleLink } from "@/lib/joblink/handler";
import { readLink } from "@/lib/joblink/readLink";
import { liveEnabled } from "@/lib/v2/live/config";
import { NOT_AVAILABLE } from "@/lib/v2/live/wording";

// CR-56 B: POST { url } -> { text, via }, or { error, code }. Reads one job link a visitor pasted, so the page can show the text for the visitor to check and edit BEFORE anything goes to the AI. No AI is called here.
// The logic is lib/joblink/handler.ts; this file only wires it. It stores nothing and logs nothing (never the link, never the page).
export const maxDuration = 30;

export async function POST(request: Request) {
  // CR-62b: the link reader belongs to version 2. Switch off: 404, as /api/v2/check, before anything else is looked at.
  if (!liveEnabled()) return jsonNoStore({ error: NOT_AVAILABLE }, { status: 404 });
  return handleLink(request, { env: process.env, access: (req) => checkAccess(req), cap: linkReadsCap, read: readLink });
}
