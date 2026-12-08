import { postJson, type AccessSource } from "./accessFetch";
import type { LeftOut } from "@/lib/joblink/trimAd";

// CR-56 B: the page side of a job link. ONE request, POST /api/link, made only when the visitor presses "Read this link". The answer is TEXT for the box (the visitor checks and edits it); nothing here
// goes to the AI, and the link is not kept anywhere. Used by app/v2/V2Live.tsx only (CR-62b: the link reader is behind version 2's switch). The send goes through postJson, so the access code
// is added and a 401 shows the Access code box, as for every other request.

export type LinkOutcome = { kind: "text"; text: string; leftOut?: LeftOut[] } | { kind: "problem"; message: string } | { kind: "access" };

export async function readLinkText(url: string, source: AccessSource, opts: { fetch?: typeof fetch } = {}): Promise<LinkOutcome> {
  try {
    const sent = await postJson("/api/link", { url: url.trim() }, { source, ...(opts.fetch ? { fetch: opts.fetch } : {}) });
    if (sent.kind === "access") return { kind: "access" };
    const data = (await sent.res.json().catch(() => null)) as { text?: unknown; error?: unknown; leftOut?: unknown } | null;
    if (sent.res.ok && typeof data?.text === "string") return { kind: "text", text: data.text, ...(Array.isArray(data.leftOut) ? { leftOut: data.leftOut as LeftOut[] } : {}) };
    return { kind: "problem", message: typeof data?.error === "string" ? data.error : `The server returned an error (${sent.res.status}).` };
  } catch {
    return { kind: "problem", message: "Could not reach the server. Check your connection and try again." };
  }
}
