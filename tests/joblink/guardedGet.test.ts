import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { guardedGet, nodeTransport, USER_AGENT, type Resolved, type Transport, type TransportRequest, type TransportResponse } from "@/lib/joblink/guardedGet";

// CR-56 B4: the guard against misuse of our server (SSRF), tested with a STAND-IN transport: no name is resolved and no byte leaves this computer. The stand-in records every address it is told to connect to.
// Expectations worked BY HAND from the round's rule: only http(s) on 80/443, no credentials; the resolved addresses must ALL be public; every redirect (at most 3) is checked again; the connection goes to the
// address that was checked (one lookup a hop), never to a name resolved again.

type Hop = { host: string; resolved: Resolved[]; answer: Partial<TransportResponse> | Error };
const html = (body = "<p>ok</p>", type = "text/html; charset=utf-8"): Partial<TransportResponse> => ({ status: 200, headers: { "content-type": type }, body: Buffer.from(body) });
const redirect = (to: string, status = 302): Partial<TransportResponse> => ({ status, headers: { location: to }, body: Buffer.alloc(0) });
const PUBLIC: Resolved[] = [{ address: "93.184.216.34", family: 4 }];

function standIn(hops: Record<string, Hop>, clock?: { t: number; spend?: Record<string, number> }) {
  const lookups: string[] = [];
  const requests: TransportRequest[] = [];
  const transport: Transport = {
    async lookup(host) {
      lookups.push(host);
      const h = hops[host];
      if (!h) throw new Error(`no stand-in for ${host}`);
      return h.resolved;
    },
    async request(req) {
      requests.push(req);
      const h = hops[req.url.hostname];
      if (clock) clock.t += clock.spend?.[req.url.hostname] ?? 0;
      if (h.answer instanceof Error) throw h.answer;
      return { status: 200, headers: {}, body: Buffer.alloc(0), ...h.answer };
    },
  };
  return { transport, lookups, requests };
}
const one = (answer: Partial<TransportResponse> | Error = html(), resolved: Resolved[] = PUBLIC): Record<string, Hop> => ({ "jobs.example.org": { host: "jobs.example.org", resolved, answer } });
const reasonError = (reason: string) => Object.assign(new Error(reason), { reason });

describe("CR-56 B4: a plain read", () => {
  it("G1: returns the page and connects to the address that was checked, after ONE lookup", async () => {
    const s = standIn(one());
    const r = await guardedGet("https://jobs.example.org/a/1?x=1#frag", { accept: "html" }, s.transport);
    expect(r).toEqual({ ok: true, status: 200, finalUrl: "https://jobs.example.org/a/1?x=1", contentType: "text/html; charset=utf-8", body: "<p>ok</p>" });
    expect(s.lookups).toEqual(["jobs.example.org"]);
    expect(s.requests).toHaveLength(1);
    expect(s.requests[0].address).toBe("93.184.216.34");
    expect(s.requests[0].family).toBe(4);
    expect(s.requests[0].url.href).toBe("https://jobs.example.org/a/1?x=1");
  });
  it("G15: our own plain user agent, no cookie, no login, no referrer, no compression", async () => {
    const s = standIn(one());
    await guardedGet("https://jobs.example.org/a", { accept: "html" }, s.transport);
    const h = s.requests[0].headers;
    expect(Object.keys(h).sort()).toEqual(["accept", "accept-encoding", "user-agent"]);
    expect(h["user-agent"]).toBe(USER_AGENT);
    expect(USER_AGENT).toContain("CareerCopilot");
    expect(h["accept-encoding"]).toBe("identity");
  });
  it("G15b: a Set-Cookie of the page is never sent back on the next hop", async () => {
    const s = standIn({
      "a.example.org": { host: "a.example.org", resolved: PUBLIC, answer: { status: 302, headers: { location: "https://b.example.org/x", "set-cookie": "id=1" }, body: Buffer.alloc(0) } },
      "b.example.org": { host: "b.example.org", resolved: PUBLIC, answer: html() },
    });
    await guardedGet("https://a.example.org/x", { accept: "html" }, s.transport);
    expect(Object.keys(s.requests[1].headers).map((k) => k.toLowerCase())).not.toContain("cookie");
  });
});

describe("CR-56 B4: a name that resolves to an address we must not connect to", () => {
  const bad = ["127.0.0.1", "127.8.8.8", "10.1.2.3", "172.16.5.5", "192.168.1.1", "169.254.1.1", "169.254.169.254", "100.64.0.9", "224.0.0.251", "0.0.0.0", "240.0.0.1", "::1", "::", "fe80::1", "fc00::1", "fd00:ec2::254", "::ffff:127.0.0.1", "::ffff:169.254.169.254", "64:ff9b::7f00:1", "2002:7f00:1::"];
  for (const address of bad) {
    it(`G2: refuses a name that resolves to ${address}, and makes no request`, async () => {
      const s = standIn(one(html(), [{ address, family: address.includes(":") ? 6 : 4 }]));
      const r = await guardedGet("https://jobs.example.org/a", { accept: "html" }, s.transport);
      expect(r).toEqual({ ok: false, code: "not-public" });
      expect(s.requests).toEqual([]);
    });
  }
  it("G3: refuses when ANY of the answers is not public (a public one next to a private one)", async () => {
    const s = standIn(one(html(), [PUBLIC[0], { address: "10.0.0.5", family: 4 }]));
    expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, s.transport)).toEqual({ ok: false, code: "not-public" });
    const s2 = standIn(one(html(), [{ address: "10.0.0.5", family: 4 }, PUBLIC[0]]));
    expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, s2.transport)).toEqual({ ok: false, code: "not-public" });
    expect(s.requests).toEqual([]);
    expect(s2.requests).toEqual([]);
  });
  it("G4: a name that resolves to nothing, or fails to resolve, is a network failure", async () => {
    expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, standIn(one(html(), [])).transport)).toEqual({ ok: false, code: "network" });
    expect(await guardedGet("https://unknown.example.org/a", { accept: "html" }, standIn(one()).transport)).toEqual({ ok: false, code: "network" });
  });
  it("G16: a name that would answer public the first time and private the second is connected to by the FIRST address, with one lookup", async () => {
    let calls = 0;
    const requests: TransportRequest[] = [];
    const transport: Transport = {
      async lookup() {
        calls++;
        return calls === 1 ? PUBLIC : [{ address: "127.0.0.1", family: 4 }];
      },
      async request(req) {
        requests.push(req);
        return { status: 200, headers: { "content-type": "text/html" }, body: Buffer.from("x") };
      },
    };
    const r = await guardedGet("https://jobs.example.org/a", { accept: "html" }, transport);
    expect(r.ok).toBe(true);
    expect(calls).toBe(1);
    expect(requests[0].address).toBe("93.184.216.34");
  });
});

describe("CR-56 B4: links the guard refuses before any lookup", () => {
  const bad = ["ftp://jobs.example.org/a", "file:///etc/passwd", "https://jobs.example.org:8443/a", "https://user:pw@jobs.example.org/a", "http://127.0.0.1/", "http://169.254.169.254/latest/meta-data/", "http://2130706433/", "http://0x7f.1/", "http://[::1]/", "http://localhost/", "not a link"];
  for (const link of bad) {
    it(`G5: ${link}`, async () => {
      const s = standIn(one());
      expect(await guardedGet(link, { accept: "html" }, s.transport)).toEqual({ ok: false, code: "bad-link" });
      expect(s.lookups).toEqual([]);
      expect(s.requests).toEqual([]);
    });
  }
  it("G5b: a refused site is answered with no lookup and no request", async () => {
    const s = standIn(one());
    expect(await guardedGet("https://www.linkedin.com/jobs/view/1", { accept: "html" }, s.transport)).toEqual({ ok: false, code: "blocked-site" });
    expect(s.lookups).toEqual([]);
  });
});

describe("CR-56 B4: redirects are checked again, at most 3", () => {
  const hops = (target: string, resolved: Resolved[] = PUBLIC): Record<string, Hop> => ({
    "jobs.example.org": { host: "jobs.example.org", resolved: PUBLIC, answer: redirect(target) },
    "next.example.org": { host: "next.example.org", resolved, answer: html("<p>there</p>") },
    "bad.example.org": { host: "bad.example.org", resolved: [{ address: "10.0.0.1", family: 4 }], answer: html("secret") },
  });
  it("G6: follows a redirect to a public name and reports the final address", async () => {
    const s = standIn(hops("https://next.example.org/b"));
    const r = await guardedGet("https://jobs.example.org/a", { accept: "html" }, s.transport);
    expect(r).toMatchObject({ ok: true, finalUrl: "https://next.example.org/b", body: "<p>there</p>" });
    expect(s.lookups).toEqual(["jobs.example.org", "next.example.org"]);
    expect(s.requests.map((q) => q.address)).toEqual(["93.184.216.34", "93.184.216.34"]);
  });
  it("G6b: a relative Location is read against the page it came from", async () => {
    const transport: Transport = {
      async lookup() {
        return PUBLIC;
      },
      async request(req): Promise<TransportResponse> {
        if (req.url.pathname === "/a/1") return { status: 301, headers: { location: "/b/c?x=1" }, body: Buffer.alloc(0) };
        return { status: 200, headers: { "content-type": "text/html" }, body: Buffer.from("done") };
      },
    };
    const r = await guardedGet("https://jobs.example.org/a/1", { accept: "html" }, transport);
    expect(r).toMatchObject({ ok: true, finalUrl: "https://jobs.example.org/b/c?x=1" });
  });
  it("G7: a redirect to a name that resolves to a private address is refused at that hop, and nothing is requested from it", async () => {
    const s = standIn(hops("https://bad.example.org/x"));
    const r = await guardedGet("https://jobs.example.org/a", { accept: "html" }, s.transport);
    expect(r).toEqual({ ok: false, code: "not-public" });
    expect(s.requests).toHaveLength(1);
  });
  for (const target of ["http://127.0.0.1/", "http://169.254.169.254/latest/", "http://2130706433/", "https://user:pw@next.example.org/", "https://next.example.org:8443/", "ftp://next.example.org/", "file:///etc/passwd", "http://[::1]/", "http://localhost/"]) {
    it(`G7b: a redirect to ${target} is refused`, async () => {
      const s = standIn(hops(target));
      expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, s.transport)).toEqual({ ok: false, code: "bad-link" });
      expect(s.requests).toHaveLength(1);
    });
  }
  it("G7c: a redirect to a refused site is refused with no lookup for it", async () => {
    const s = standIn(hops("https://www.indeed.com/viewjob?jk=1"));
    expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, s.transport)).toEqual({ ok: false, code: "blocked-site" });
    expect(s.lookups).toEqual(["jobs.example.org"]);
  });
  it("G8: three redirects are followed, the fourth is not", async () => {
    const chain = (n: number): Record<string, Hop> => {
      const out: Record<string, Hop> = {};
      for (let i = 0; i <= n; i++) out[`h${i}.example.org`] = { host: `h${i}.example.org`, resolved: PUBLIC, answer: i < n ? redirect(`https://h${i + 1}.example.org/`) : html("end") };
      return out;
    };
    const three = await guardedGet("https://h0.example.org/", { accept: "html" }, standIn(chain(3)).transport);
    expect(three).toMatchObject({ ok: true, body: "end", finalUrl: "https://h3.example.org/" });
    const four = standIn(chain(4));
    expect(await guardedGet("https://h0.example.org/", { accept: "html" }, four.transport)).toEqual({ ok: false, code: "too-many-redirects" });
    expect(four.requests).toHaveLength(4); // the fourth redirect is not followed: no fifth request
  });
  it("G8b: a redirect with no Location is an answer with a status", async () => {
    const s = standIn(one({ status: 302, headers: {}, body: Buffer.alloc(0) }));
    expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, s.transport)).toEqual({ ok: false, code: "status", status: 302 });
  });
  it("G9: the caller's approval (robots) is asked for EVERY hop, and its answer stops the read", async () => {
    const asked: string[] = [];
    const s = standIn(hops("https://next.example.org/b"));
    const r = await guardedGet("https://jobs.example.org/a", { accept: "html", approve: async (u) => (asked.push(u.href), u.hostname === "next.example.org" ? "robots" : null) }, s.transport);
    expect(asked).toEqual(["https://jobs.example.org/a", "https://next.example.org/b"]);
    expect(r).toEqual({ ok: false, code: "robots" });
    expect(s.requests).toHaveLength(1);
  });
});

describe("CR-56 B2/B4: statuses, kinds of content, size and time", () => {
  it("G11: a status that is not 2xx is a failure that carries the status", async () => {
    for (const status of [400, 401, 403, 404, 410, 429, 500, 503]) {
      expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, standIn(one({ status, headers: { "content-type": "text/html" }, body: Buffer.from("x") })).transport)).toEqual({ ok: false, code: "status", status });
    }
  });
  it("G12: HTML only for a page; JSON only for a documented endpoint; text for robots.txt", async () => {
    const type = (t: string, accept: "html" | "json" | "text") => guardedGet("https://jobs.example.org/a", { accept }, standIn(one(html("x", t))).transport).then((r) => (r.ok ? "ok" : r.code));
    expect(await type("text/html", "html")).toBe("ok");
    expect(await type("application/xhtml+xml", "html")).toBe("ok");
    expect(await type("TEXT/HTML; charset=iso-8859-1", "html")).toBe("ok");
    for (const t of ["application/pdf", "image/png", "application/octet-stream", "application/json", "text/plain", "application/zip", "video/mp4", ""]) expect(await type(t, "html"), t).toBe("not-html");
    expect(await type("application/json", "json")).toBe("ok");
    expect(await type("application/json; charset=utf-8", "json")).toBe("ok");
    expect(await type("application/vnd.api+json", "json")).toBe("ok");
    for (const t of ["text/html", "application/pdf", "text/plain", ""]) expect(await type(t, "json"), t).toBe("not-html");
    expect(await type("text/plain; charset=utf-8", "text")).toBe("ok");
    for (const t of ["application/pdf", "image/png", "application/octet-stream"]) expect(await type(t, "text"), t).toBe("not-html");
  });
  it("G13: a body over the limit is refused even when the transport let it through; the limit passed on is 2 MB", async () => {
    const s = standIn(one(html("x".repeat(2 * 1024 * 1024 + 1))));
    expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, s.transport)).toEqual({ ok: false, code: "too-big" });
    expect(s.requests[0].maxBytes).toBe(2 * 1024 * 1024);
    const exact = standIn(one(html("x".repeat(2 * 1024 * 1024))));
    expect((await guardedGet("https://jobs.example.org/a", { accept: "html" }, exact.transport)).ok).toBe(true);
  });
  it("G13b: what the transport reports (too big, time, network) is passed on", async () => {
    for (const reason of ["too-big", "timeout", "network"] as const) {
      expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, standIn(one(reasonError(reason))).transport)).toEqual({ ok: false, code: reason });
    }
    expect(await guardedGet("https://jobs.example.org/a", { accept: "html" }, standIn(one(new Error("boom"))).transport)).toEqual({ ok: false, code: "network" });
  });
  it("G14: 10 seconds for the whole read, not a hop: the time left shrinks, and none left is a timeout", async () => {
    const chain = (): Record<string, Hop> => ({
      "a.example.org": { host: "a.example.org", resolved: PUBLIC, answer: redirect("https://b.example.org/") },
      "b.example.org": { host: "b.example.org", resolved: PUBLIC, answer: redirect("https://c.example.org/") },
      "c.example.org": { host: "c.example.org", resolved: PUBLIC, answer: html() },
    });
    // By hand: hop 1 gets 10,000 ms and uses 6,000; hop 2 gets 4,000 and uses 3,000; hop 3 gets 1,000.
    const clock = { t: 0, spend: { "a.example.org": 6000, "b.example.org": 3000 } as Record<string, number> };
    const s = standIn(chain(), clock);
    expect((await guardedGet("https://a.example.org/", { accept: "html", now: () => clock.t }, s.transport)).ok).toBe(true);
    expect(s.requests.map((q) => q.timeoutMs)).toEqual([10000, 4000, 1000]);
    // By hand: hop 2 uses 4,000, so 6,000 + 4,000 = 10,000: nothing is left for hop 3, which is not asked.
    const spent = { t: 0, spend: { "a.example.org": 6000, "b.example.org": 4000 } as Record<string, number> };
    const s2 = standIn(chain(), spent);
    expect(await guardedGet("https://a.example.org/", { accept: "html", now: () => spent.t }, s2.transport)).toEqual({ ok: false, code: "timeout" });
    expect(s2.requests).toHaveLength(2);
  });
  it("G17: the page's letters: the declared charset, a meta charset, else UTF-8", async () => {
    const latin = Buffer.from([0x4b, 0xfc, 0x63, 0x68, 0x65]); // "Küche" in ISO-8859-1
    const a = await guardedGet("https://jobs.example.org/a", { accept: "html" }, standIn(one({ status: 200, headers: { "content-type": "text/html; charset=iso-8859-1" }, body: latin })).transport);
    expect(a.ok && a.body).toBe("Küche");
    const meta = Buffer.concat([Buffer.from('<meta charset="windows-1252"><p>'), latin]);
    const b = await guardedGet("https://jobs.example.org/a", { accept: "html" }, standIn(one({ status: 200, headers: { "content-type": "text/html" }, body: meta })).transport);
    expect(b.ok && b.body).toBe('<meta charset="windows-1252"><p>Küche');
    const c = await guardedGet("https://jobs.example.org/a", { accept: "html" }, standIn(one({ status: 200, headers: { "content-type": "text/html" }, body: Buffer.from("Küche", "utf8") })).transport);
    expect(c.ok && c.body).toBe("Küche");
  });
});

// The REAL transport, against a server on THIS computer's loopback (no outside network): it must connect to the address it is GIVEN, not to the name in the link, and keep the limits.
describe("CR-56 B4: the real transport connects to the address it is given", () => {
  let server: Server;
  let port = 0;
  const seen: { host: string | undefined; cookie: string | undefined; ua: string | undefined }[] = [];
  beforeAll(async () => {
    server = createServer((req, res) => {
      seen.push({ host: req.headers.host, cookie: req.headers.cookie, ua: req.headers["user-agent"] });
      if (req.url === "/big") {
        res.writeHead(200, { "content-type": "text/html" });
        res.end("x".repeat(5000));
      } else if (req.url === "/slow") {
        setTimeout(() => res.end("late"), 1500);
      } else {
        res.writeHead(200, { "content-type": "text/html", "x-test": "1" });
        res.end("hello");
      }
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    port = (server.address() as AddressInfo).port;
  });
  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));
  const req = (path: string, extra: Partial<TransportRequest> = {}): TransportRequest => ({ url: new URL(`http://jobs.example.org:${port}${path}`), address: "127.0.0.1", family: 4, headers: { "user-agent": USER_AGENT, accept: "text/html", "accept-encoding": "identity" }, timeoutMs: 5000, maxBytes: 1000, ...extra });
  it("G18: a name that does not exist is reached through the given address, with the name as Host", async () => {
    const r = await nodeTransport.request(req("/ok"));
    expect(r.status).toBe(200);
    expect(r.body.toString()).toBe("hello");
    expect(r.headers["content-type"]).toBe("text/html");
    expect(seen.at(-1)).toEqual({ host: `jobs.example.org:${port}`, cookie: undefined, ua: USER_AGENT });
  });
  it("G18b: a body over the limit stops the read as too-big", async () => {
    await expect(nodeTransport.request(req("/big"))).rejects.toMatchObject({ reason: "too-big" });
  });
  it("G18c: a slow answer stops as a timeout", async () => {
    await expect(nodeTransport.request(req("/slow", { timeoutMs: 200 }))).rejects.toMatchObject({ reason: "timeout" });
  });
  it("G18d: a connection that fails is a network failure", async () => {
    await expect(nodeTransport.request(req("/ok", { url: new URL("http://jobs.example.org:1/"), address: "127.0.0.1" }))).rejects.toMatchObject({ reason: "network" });
  });
});
