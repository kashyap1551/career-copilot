import { describe, expect, it } from "vitest";
import { LinkCap, linkReadsDailyCap, LINK_READS_DEFAULT_CAP } from "@/lib/joblink/config";
import { handleLink, type LinkHandlerDeps } from "@/lib/joblink/handler";
import { LINK_BAD, LINK_BLOCKED, LINK_DAILY } from "@/lib/joblink/messages";
import { readLink, type LinkResult } from "@/lib/joblink/readLink";
import { RobotsCache } from "@/lib/joblink/robots";
import { html, PAGE_HTML, PAGE_TEXT, plain, world } from "./material";

// CR-56 B6: POST /api/link, door by door, with stand-ins. Worked BY HAND: the access code is asked FIRST; the body is exactly one link; the daily cap is LINK_READS_DAILY_CAP (default 100) counted per read;
// the answer has the text or one sentence, never the link.

const SECRET_LINK = "https://careers.example.org/jobs/line-cook?token=abc123";
const post = (body: unknown, raw?: string) => new Request("http://localhost/api/link", { method: "POST", headers: { "content-type": "application/json" }, body: raw ?? JSON.stringify(body) });
const denyAll = () => new Response(JSON.stringify({ error: "need code" }), { status: 401 });

function deps(over: Partial<LinkHandlerDeps> = {}) {
  const calls: string[] = [];
  const w = world({ "careers.example.org/robots.txt": plain(""), "careers.example.org/jobs/line-cook?token=abc123": html(PAGE_HTML) });
  const d: LinkHandlerDeps = {
    env: {},
    access: () => null,
    cap: new LinkCap(),
    read: (url, rd) => (calls.push(url), readLink(url, { ...rd, transport: w.transport, robots: new RobotsCache() })),
    ...over,
  };
  return { d, calls, w };
}

describe("CR-56 B6: the doors of POST /api/link", () => {
  it("H1: the access code is checked FIRST: nothing is read, counted or requested without it", async () => {
    const cap = new LinkCap();
    const { d, calls, w } = deps({ access: denyAll, cap });
    const res = await handleLink(post({ url: SECRET_LINK }), d);
    expect(res.status).toBe(401);
    expect(calls).toEqual([]);
    expect(w.requests).toEqual([]);
    expect(cap.take(1).used).toBe(1); // the cap was untouched: this first take is the first use
    // and a body that is not even JSON gets the same refusal, not a 400
    expect((await handleLink(post(null, "not json"), d)).status).toBe(401);
  });
  it("H2: a link is read and the answer is the text, with no-store", async () => {
    const { d, calls } = deps();
    const res = await handleLink(post({ url: `  ${SECRET_LINK}  ` }), d);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ text: PAGE_TEXT, via: "page" });
    expect(calls).toEqual([SECRET_LINK]);
  });
  it("H3: a body that is not JSON, not exactly { url }, or not exactly one link is refused with 400 and the link sentence; nothing is read", async () => {
    const { d, calls } = deps();
    expect((await handleLink(post(null, "not json"), d)).status).toBe(400);
    for (const body of [{}, { url: 5 }, { url: null }, { url: "" }, { url: "not a link" }, { url: "ftp://careers.example.org/a" }, { url: `${SECRET_LINK}\nhttps://careers.example.org/b` }, { url: `${SECRET_LINK} https://careers.example.org/b` }, { url: SECRET_LINK, extra: 1 }, { urls: [SECRET_LINK] }, [SECRET_LINK], "text", { url: `https://careers.example.org/${"a".repeat(2100)}` }]) {
      const res = await handleLink(post(body), d);
      expect(res.status, JSON.stringify(body).slice(0, 60)).toBe(400);
    }
    const res = await handleLink(post({ url: "not a link" }), d);
    expect(await res.json()).toEqual({ error: LINK_BAD, code: "bad-link" });
    expect(calls).toEqual([]);
  });
  it("H4: a read that fails is 422 with one sentence and a code; the link is not in the answer", async () => {
    const { d } = deps();
    const res = await handleLink(post({ url: "https://www.linkedin.com/jobs/view/123?token=abc123" }), d);
    expect(res.status).toBe(422);
    const text = JSON.stringify(await res.json());
    expect(text).toBe(JSON.stringify({ error: LINK_BLOCKED, code: "blocked-site" }));
    expect(text).not.toContain("linkedin");
    expect(text).not.toContain("abc123");
  });
  it("H5: the daily cap: LINK_READS_DAILY_CAP reads a day, then 429 and the sentence; refused links use none of it", async () => {
    const { d, w } = deps({ env: { LINK_READS_DAILY_CAP: "2" } });
    for (let i = 0; i < 3; i++) await handleLink(post({ url: "https://www.linkedin.com/jobs/view/1" }), d); // a refused site: no read used
    for (let i = 0; i < 2; i++) expect((await handleLink(post({ url: SECRET_LINK }), d)).status).toBe(200);
    const third = await handleLink(post({ url: SECRET_LINK }), d);
    expect(third.status).toBe(429);
    expect(await third.json()).toEqual({ error: LINK_DAILY, code: "cap" });
    const before = w.requests.length;
    await handleLink(post({ url: SECRET_LINK }), d);
    expect(w.requests.length).toBe(before); // nothing is requested once the cap is reached
  });
  it("H6: the cap starts again on a new UTC day", async () => {
    let now = Date.UTC(2026, 11, 7, 23, 0, 0);
    const cap = new LinkCap(() => now);
    const { d } = deps({ env: { LINK_READS_DAILY_CAP: "1" }, cap });
    expect((await handleLink(post({ url: SECRET_LINK }), d)).status).toBe(200);
    expect((await handleLink(post({ url: SECRET_LINK }), d)).status).toBe(429);
    now = Date.UTC(2026, 11, 8, 0, 0, 1);
    expect((await handleLink(post({ url: SECRET_LINK }), d)).status).toBe(200);
  });
  it("H7: the reading of LINK_READS_DAILY_CAP: default 100; a whole number is used; anything else is the default", () => {
    expect(LINK_READS_DEFAULT_CAP).toBe(100);
    expect(linkReadsDailyCap({})).toBe(100);
    expect(linkReadsDailyCap({ LINK_READS_DAILY_CAP: "5" })).toBe(5);
    expect(linkReadsDailyCap({ LINK_READS_DAILY_CAP: " 7 " })).toBe(7);
    expect(linkReadsDailyCap({ LINK_READS_DAILY_CAP: "0" })).toBe(0);
    for (const bad of ["", "abc", "-3", "2.5", "1e3"]) expect(linkReadsDailyCap({ LINK_READS_DAILY_CAP: bad }), bad).toBe(100);
  });
  it("H8: one link per request: the reader is called once per request", async () => {
    const seen: string[] = [];
    const { d } = deps({ read: async (url): Promise<LinkResult> => (seen.push(url), { ok: true, text: "t", via: "page" }) });
    await handleLink(post({ url: SECRET_LINK }), d);
    expect(seen).toHaveLength(1);
  });
});
