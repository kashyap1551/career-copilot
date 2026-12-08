import { z } from "zod";
import { jsonNoStore } from "../ai/noStore";
import { linkReadsDailyCap, type LinkCap } from "./config";
import { isJobLink, MAX_LINK_CHARS } from "./linkUrl";
import { LINK_BAD } from "./messages";
import type { LinkResult, ReadLinkDeps } from "./readLink";

// CR-56 B6: the logic of POST /api/link (the route only wires it, so every door is tested with stand-ins). POST { url } -> { text, via }, or { error, code }. CR-68: and `leftOut`, when a long ad was shortened.
// The doors, in order: 1. the access code (as every live route; nothing is read before it); 2. the body: exactly ONE link, as one line; 3. the daily cap (asked inside the read, only when the network is
// about to be used); 4. the read. Nothing is stored; nothing is logged; the link is never put in an answer.

export type LinkHandlerDeps = {
  env: Record<string, string | undefined>;
  access: (request: Request) => Response | null;
  cap: LinkCap;
  read: (url: string, deps: ReadLinkDeps) => Promise<LinkResult>;
};

const bodySchema = z.object({ url: z.string().max(MAX_LINK_CHARS) }).strict();

export async function handleLink(request: Request, d: LinkHandlerDeps): Promise<Response> {
  const denied = d.access(request);
  if (denied) return denied;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonNoStore({ error: 'Send JSON like { "url": "the job link" }.' }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success || !isJobLink(parsed.data.url)) return jsonNoStore({ error: LINK_BAD, code: "bad-link" }, { status: 400 });

  const result = await d.read(parsed.data.url.trim(), { allowRequest: () => d.cap.take(linkReadsDailyCap(d.env)).ok });
  if (result.ok) return jsonNoStore({ text: result.text, via: result.via, ...(result.leftOut ? { leftOut: result.leftOut } : {}) });
  return jsonNoStore({ error: result.message, code: result.code }, { status: result.code === "cap" ? 429 : 422 });
}
