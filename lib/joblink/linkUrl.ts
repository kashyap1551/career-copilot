// CR-56 B: what counts as a link in the ad box, and the checks on a link before any request. Pure: no network, no DNS. No node: import, because the page uses isJobLink too.

export type LinkDetail = "not-a-link" | "too-long" | "scheme" | "port" | "credentials" | "ip-literal" | "bad-host";
export type LinkCheck = { ok: true; url: URL } | { ok: false; detail: LinkDetail };

export const MAX_LINK_CHARS = 2000;

// A single line, with no space in it, that starts with http:// or https:// (any case). Anything else in the box is an ad's text.
export function isJobLink(text: string): boolean {
  const t = text.trim();
  return /^https?:\/\/[^\s]+$/i.test(t);
}

const LOCAL_SUFFIXES = [".localhost", ".local", ".internal", ".localdomain", ".home.arpa", ".lan", ".intranet"];

export function checkLinkUrl(raw: string): LinkCheck {
  const text = raw.trim();
  if (text.length > MAX_LINK_CHARS) return { ok: false, detail: "too-long" };
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { ok: false, detail: "not-a-link" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false, detail: "scheme" };
  if (url.username !== "" || url.password !== "") return { ok: false, detail: "credentials" };
  if (url.port !== "" && url.port !== "80" && url.port !== "443") return { ok: false, detail: "port" };
  // The URL parser has already turned every odd IPv4 form (one decimal number, hex, octal, short) into dotted decimal, and IPv6 stays in brackets. Every address written into a link is refused,
  // public or not: job pages are reached by name, and the name is resolved and checked by the guard.
  let host = url.hostname.toLowerCase();
  if (host.startsWith("[") || /^[0-9.]+$/.test(host)) return { ok: false, detail: "ip-literal" };
  if (host.endsWith(".")) host = host.slice(0, -1);
  if (host === "") return { ok: false, detail: "not-a-link" };
  if (host === "localhost" || !host.includes(".") || LOCAL_SUFFIXES.some((s) => host.endsWith(s)) || host.length > 253) return { ok: false, detail: "bad-host" };
  url.hostname = host;
  url.hash = "";
  return { ok: true, url };
}
