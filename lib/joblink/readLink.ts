import { matchAdapter } from "./adapters";
import { isBlockedSite } from "./blockedSites";
import { LINK_TEXT_LIMIT } from "./config";
import { pageToAdText } from "./extract";
import { guardedGet, nodeTransport, type GetFailure, type GetOptions, type GetResult, type Transport } from "./guardedGet";
import { checkLinkUrl } from "./linkUrl";
import { looksLikeAd } from "./looksLikeAd";
import { linkMessage, type LinkFailure } from "./messages";
import { RobotsCache, robotsAllows } from "./robots";
import { trimAd, type LeftOut } from "./trimAd";

// CR-56 B: read ONE job link and give back the text of the ad, or ONE plain sentence that says why not. The steps, in order:
//   1. the link is checked (lib/joblink/linkUrl.ts) and the refused sites are answered at once, with no request and nothing counted;
//   2. the daily cap of link reads is asked (once a read; a read that fails still used it);
//   3. a platform with a documented public read of one job (lib/joblink/adapters.ts) is read through that API; every other link is read as a generic page, after robots.txt (read once a site an hour);
//   4. every request goes through guardedGet, the one module that connects (the guard against misuse of our server);
//   5. the text is made by code and must look like a job ad (lib/joblink/looksLikeAd.ts);
//   6. CR-68: a page that took too long is asked once more (each try has the guard's 10 seconds and every one of its checks), and a text over the limit loses its non-job sections (lib/joblink/trimAd.ts).
// Nothing is stored or logged here: the link and the page stay in this function.

export type LinkResult = { ok: true; text: string; via: "greenhouse" | "lever" | "page"; leftOut?: LeftOut[] } | { ok: false; code: LinkFailure; message: string };
export type ReadLinkDeps = { allowRequest: () => boolean; transport?: Transport; robots?: RobotsCache };

const shared = new RobotsCache();
const fail = (code: LinkFailure): LinkResult => ({ ok: false, code, message: linkMessage(code) });
const fromGet = (code: GetFailure, status?: number): LinkResult => fail(code === "status" ? (status === 404 || status === 410 ? "status-missing" : "status") : code);

// the same read again, once, only when the first took too long
async function getTwice(url: string, opts: GetOptions, transport: Transport): Promise<GetResult> {
  const first = await guardedGet(url, opts, transport);
  return !first.ok && first.code === "timeout" ? guardedGet(url, opts, transport) : first;
}

// `leftOut` is there only when something was left out
const asAd = (read: string, via: "greenhouse" | "lever" | "page"): LinkResult => {
  const { text, leftOut } = trimAd(read, LINK_TEXT_LIMIT);
  return { ok: true, text, via, ...(leftOut.length > 0 ? { leftOut } : {}) };
};

export async function readLink(raw: string, deps: ReadLinkDeps): Promise<LinkResult> {
  const transport = deps.transport ?? nodeTransport;
  const robots = deps.robots ?? shared;
  const checked = checkLinkUrl(raw);
  if (!checked.ok) return fail("bad-link");
  const url = checked.url;
  if (isBlockedSite(url.hostname)) return fail("blocked-site");

  const adapter = matchAdapter(url);
  if (!deps.allowRequest()) return fail("cap");

  if (adapter) {
    const got = await getTwice(adapter.apiUrl, { accept: "json" }, transport);
    if (!got.ok) return fromGet(got.code, got.status);
    let json: unknown;
    try {
      json = JSON.parse(got.body);
    } catch {
      return fail("not-an-ad");
    }
    const text = adapter.parse(json);
    return text !== null && looksLikeAd(text) ? asAd(text, adapter.provider) : fail("not-an-ad");
  }

  // robots.txt of the site of EVERY hop (a redirect to another site is asked about too), read through the same guard. A site with no robots.txt (a 4xx, or something that is not text) allows the page; one
  // that cannot be reached, or answers 5xx, does not (RFC 9309).
  const approve = async (u: URL): Promise<GetFailure | null> => {
    const origin = `${u.protocol}//${u.host}`;
    let rules: string;
    try {
      rules = await robots.get(u.host, async () => {
        const r = await guardedGet(`${origin}/robots.txt`, { accept: "text" }, transport);
        if (r.ok) return r.body;
        if (r.code === "not-html" || (r.code === "status" && (r.status ?? 500) < 500)) return "";
        throw Object.assign(new Error("robots"), { code: r.code });
      });
    } catch (e) {
      const code = (e as { code?: unknown } | null)?.code;
      return typeof code === "string" ? (code as GetFailure) : "network";
    }
    return robotsAllows(rules, `${u.pathname}${u.search}`) ? null : "robots";
  };
  const got = await getTwice(url.href, { accept: "html", approve }, transport);
  if (!got.ok) return fromGet(got.code, got.status);
  const text = pageToAdText(got.body);
  return looksLikeAd(text) ? asAd(text, "page") : fail("not-an-ad");
}
