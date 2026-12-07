import { lookup as dnsLookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { isPublicAddress } from "./address";
import { isBlockedSite } from "./blockedSites";
import { checkLinkUrl } from "./linkUrl";

// CR-56 B4: THE ONE FILE OF app/ AND lib/ THAT OPENS A CONNECTION TO A SITE OUTSIDE THIS SERVER (tests/privacyInventory.test.ts I13 keeps it so). It reads one page, with the guard against misuse of our
// server (SSRF) built in:
//   - the link: only http and https, only ports 80 and 443, no user name or password, no address written into the link (lib/joblink/linkUrl.ts), and no site on the refused list;
//   - the name is resolved ONCE per hop, and EVERY address it gives must be public (lib/joblink/address.ts); one that is not refuses the hop;
//   - the connection goes to the address that was checked (the transport is handed that address and connects to nothing else), never to a name resolved again;
//   - at most 3 redirects, each one checked from the top (the same steps), and the caller's own approval (robots.txt) is asked at every hop;
//   - one GET, no cookie and no login sent, our own plain user agent, no compression, 10 seconds and 2 MB for the whole read, and only the kind of content the caller asked for.
// The transport is a parameter so that every rule is tested with a stand-in, without a network. Nothing is written anywhere and nothing is logged.

export const USER_AGENT = "CareerCopilot-LinkReader/1.0 (reads one job ad a visitor pasted)";
export const MAX_BYTES = 2 * 1024 * 1024;
export const TOTAL_MS = 10_000;
export const MAX_REDIRECTS = 3;

export type Resolved = { address: string; family: 4 | 6 };
export type TransportRequest = { url: URL; address: string; family: 4 | 6; headers: Record<string, string>; timeoutMs: number; maxBytes: number };
export type TransportResponse = { status: number; headers: Record<string, string>; body: Buffer };
export type Transport = { lookup(host: string): Promise<Resolved[]>; request(req: TransportRequest): Promise<TransportResponse> };

export type GetFailure = "bad-link" | "blocked-site" | "robots" | "not-public" | "too-many-redirects" | "timeout" | "too-big" | "not-html" | "network" | "status";
export type GetResult = { ok: true; status: number; finalUrl: string; contentType: string; body: string } | { ok: false; code: GetFailure; status?: number };
export type GetOptions = {
  accept: "html" | "json" | "text";
  approve?: (url: URL) => Promise<GetFailure | null>; // asked at every hop, before the lookup: a failure code stops the read (robots.txt)
  now?: () => number;
};

export class TransportError extends Error {
  constructor(readonly reason: "timeout" | "too-big" | "network") {
    super(reason);
  }
}

const ACCEPT = { html: "text/html,application/xhtml+xml", json: "application/json", text: "text/plain" } as const;
const KIND = {
  html: (t: string) => t === "text/html" || t === "application/xhtml+xml",
  json: (t: string) => t === "application/json" || t.endsWith("+json"),
  text: (t: string) => t.startsWith("text/"),
} as const;
const REDIRECTS = new Set([301, 302, 303, 307, 308]);

function decode(body: Buffer, contentType: string): string {
  let label = contentType.match(/charset\s*=\s*["']?([A-Za-z0-9_.:-]+)/i)?.[1];
  if (!label) label = body.subarray(0, 1024).toString("latin1").match(/<meta[^>]+charset\s*=\s*["']?([A-Za-z0-9_.:-]+)/i)?.[1];
  try {
    return new TextDecoder(label ?? "utf-8").decode(body);
  } catch {
    return new TextDecoder("utf-8").decode(body);
  }
}

export async function guardedGet(rawUrl: string, opts: GetOptions, transport: Transport = nodeTransport): Promise<GetResult> {
  const now = opts.now ?? Date.now;
  const started = now();
  let next = rawUrl;
  for (let hop = 0; ; hop++) {
    const checked = checkLinkUrl(next);
    if (!checked.ok) return { ok: false, code: "bad-link" };
    const url = checked.url;
    if (isBlockedSite(url.hostname)) return { ok: false, code: "blocked-site" };
    const approval = opts.approve ? await opts.approve(url) : null;
    if (approval) return { ok: false, code: approval };

    let found: Resolved[];
    try {
      found = await transport.lookup(url.hostname);
    } catch {
      return { ok: false, code: "network" };
    }
    if (found.length === 0) return { ok: false, code: "network" };
    if (!found.every((r) => isPublicAddress(r.address))) return { ok: false, code: "not-public" };

    const left = TOTAL_MS - (now() - started);
    if (left <= 0) return { ok: false, code: "timeout" };
    let res: TransportResponse;
    try {
      res = await transport.request({
        url,
        address: found[0].address,
        family: found[0].family,
        headers: { "user-agent": USER_AGENT, accept: ACCEPT[opts.accept], "accept-encoding": "identity" },
        timeoutMs: left,
        maxBytes: MAX_BYTES,
      });
    } catch (e) {
      const reason = (e as { reason?: unknown } | null)?.reason;
      return { ok: false, code: reason === "timeout" || reason === "too-big" ? reason : "network" };
    }
    if (res.body.length > MAX_BYTES) return { ok: false, code: "too-big" };

    if (REDIRECTS.has(res.status)) {
      const location = res.headers.location;
      if (!location) return { ok: false, code: "status", status: res.status };
      if (hop >= MAX_REDIRECTS) return { ok: false, code: "too-many-redirects" };
      try {
        next = new URL(location, url).href;
      } catch {
        return { ok: false, code: "bad-link" };
      }
      continue;
    }
    if (res.status < 200 || res.status > 299) return { ok: false, code: "status", status: res.status };
    const contentType = res.headers["content-type"] ?? "";
    if (!KIND[opts.accept](contentType.split(";")[0].trim().toLowerCase())) return { ok: false, code: "not-html" };
    return { ok: true, status: res.status, finalUrl: url.href, contentType, body: decode(res.body, contentType) };
  }
}

// ---- the real transport (used by the app; the tests of the rules use a stand-in) -------------------------------------------------------------------------------------------------------------

export const nodeTransport: Transport = {
  async lookup(host) {
    const all = await dnsLookup(host, { all: true, verbatim: true });
    return all.map((a) => ({ address: a.address, family: a.family === 6 ? 6 : 4 }));
  },
  request(req) {
    return new Promise<TransportResponse>((resolve, reject) => {
      const secure = req.url.protocol === "https:";
      let settled = false;
      const timers: ReturnType<typeof setTimeout>[] = [];
      const settle = (fn: () => void) => {
        if (settled) return;
        settled = true;
        for (const t of timers) clearTimeout(t);
        fn();
      };
      // The name stays in the request (for the Host line and the certificate), but the connection is made to the checked address only.
      const pinned = (_host: string, options: { all?: boolean }, cb: (...a: unknown[]) => void) => {
        if (options && options.all) cb(null, [{ address: req.address, family: req.family }]);
        else cb(null, req.address, req.family);
      };
      const clientRequest = (secure ? https : http).request(
        {
          host: req.url.hostname,
          port: req.url.port === "" ? (secure ? 443 : 80) : Number(req.url.port),
          path: `${req.url.pathname}${req.url.search}`,
          method: "GET",
          headers: req.headers,
          agent: false,
          lookup: pinned as never,
          ...(secure ? { servername: req.url.hostname } : {}),
        },
        (res) => {
          const length = Number(res.headers["content-length"]);
          if (Number.isFinite(length) && length > req.maxBytes) {
            settle(() => {
              clientRequest.destroy();
              reject(new TransportError("too-big"));
            });
            return;
          }
          const chunks: Buffer[] = [];
          let total = 0;
          res.on("data", (chunk: Buffer) => {
            total += chunk.length;
            if (total > req.maxBytes) {
              settle(() => {
                clientRequest.destroy();
                reject(new TransportError("too-big"));
              });
              return;
            }
            chunks.push(chunk);
          });
          res.on("end", () => {
            const headers: Record<string, string> = {};
            for (const [k, v] of Object.entries(res.headers)) if (v !== undefined) headers[k] = Array.isArray(v) ? v.join(", ") : v;
            settle(() => resolve({ status: res.statusCode ?? 0, headers, body: Buffer.concat(chunks) }));
          });
          res.on("error", () => settle(() => reject(new TransportError("network"))));
          res.on("aborted", () => settle(() => reject(new TransportError("network"))));
        },
      );
      timers.push(
        setTimeout(() => {
          settle(() => {
            clientRequest.destroy();
            reject(new TransportError("timeout"));
          });
        }, Math.max(1, req.timeoutMs)),
      );
      clientRequest.on("error", () => settle(() => reject(new TransportError("network"))));
      clientRequest.end();
    });
  },
};
