import { checkAccess } from "@/lib/ai/accessCode";
import { linkReadsCap } from "@/lib/joblink/config";
import { handleLink } from "@/lib/joblink/handler";
import { readLink } from "@/lib/joblink/readLink";

// CR-56 B: POST { url } -> { text, via }, or { error, code }. Reads one job link a visitor pasted, so the page can show the text for the visitor to check and edit BEFORE anything goes to the AI. No AI is called here.
// The logic is lib/joblink/handler.ts; this file only wires it. It stores nothing and logs nothing (never the link, never the page).
export const maxDuration = 30;

export async function POST(request: Request) {
  return handleLink(request, { env: process.env, access: (req) => checkAccess(req), cap: linkReadsCap, read: readLink });
}
