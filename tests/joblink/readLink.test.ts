import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { matchAdapter } from "@/lib/joblink/adapters";
import * as M from "@/lib/joblink/messages";
import { readLink } from "@/lib/joblink/readLink";
import { RobotsCache } from "@/lib/joblink/robots";
import { GREENHOUSE_JOB, GREENHOUSE_TEXT, html, json, LEVER_JOB, LEVER_TEXT, NEWS_HTML, PAGE_HTML, PAGE_TEXT, plain, redirectTo, status, world } from "./material";

// CR-56 B1, B2, B3, B5, B6, B10: the link reader with a STAND-IN transport (no network) on invented jobs. Texts worked BY HAND from tests/joblink/material.ts: title, place, then the description's
// paragraphs, a heading, one "- " line per list item.

const GH = "https://boards.greenhouse.io/exampleworks/jobs/4012345";
const GH_API = "https://boards-api.greenhouse.io/v1/boards/exampleworks/jobs/4012345";
const LV = "https://jobs.lever.co/exampleworks/0a1b2c3d-1111-2222-3333-444455556666";
const LV_API = "https://api.lever.co/v0/postings/exampleworks/0a1b2c3d-1111-2222-3333-444455556666";
const allow = () => ({ allowRequest: () => true, robots: new RobotsCache() });

describe("CR-56 B1: platforms with a documented public read of one job", () => {
  it("A1: Greenhouse (both job-board addresses): the API of the docs, the text of the job", async () => {
    for (const link of [GH, "https://job-boards.greenhouse.io/exampleworks/jobs/4012345", `${GH}/`, `${GH}?gh_src=abc#apply`]) {
      const w = world({ "boards-api.greenhouse.io/v1/boards/exampleworks/jobs/4012345": json(GREENHOUSE_JOB) });
      const r = await readLink(link, { ...allow(), transport: w.transport });
      expect(r, link).toEqual({ ok: true, text: GREENHOUSE_TEXT, via: "greenhouse" });
      expect(w.requests, link).toEqual([GH_API]); // one request, to the API: no robots.txt, no page
    }
  });
  it("A2: Lever, global and EU, with or without /apply", async () => {
    for (const [link, api, host] of [
      [LV, LV_API, "api.lever.co"],
      [`${LV}/apply`, LV_API, "api.lever.co"],
      ["https://jobs.eu.lever.co/exampleworks/0a1b2c3d-1111-2222-3333-444455556666", "https://api.eu.lever.co/v0/postings/exampleworks/0a1b2c3d-1111-2222-3333-444455556666", "api.eu.lever.co"],
    ]) {
      const w = world({ [`${host}/v0/postings/exampleworks/0a1b2c3d-1111-2222-3333-444455556666`]: json(LEVER_JOB) });
      const r = await readLink(link, { ...allow(), transport: w.transport });
      expect(r, link).toEqual({ ok: true, text: LEVER_TEXT, via: "lever" });
      expect(w.requests, link).toEqual([api]);
    }
  });
  it("A3: a link that is NOT the shape of one job is not read through an API (a board page, odd ids, a look-alike host, an extra path)", () => {
    const no = [
      "https://boards.greenhouse.io/exampleworks", "https://boards.greenhouse.io/exampleworks/jobs/abc", "https://boards.greenhouse.io/exampleworks/jobs/1/extra", "https://boards.greenhouse.io/a b/jobs/1",
      "https://boards.greenhouse.io.evil.example.org/exampleworks/jobs/1", "https://evil.example.org/exampleworks/jobs/1", "https://greenhouse.io/exampleworks/jobs/1", "https://boards.greenhouse.io/exampleworks/jobs/1%2F..%2F..",
      "https://jobs.lever.co/exampleworks", "https://jobs.lever.co/exampleworks/not-a-uuid", "https://jobs.lever.co.evil.example.org/exampleworks/0a1b2c3d-1111-2222-3333-444455556666", "https://jobs.lever.co/exampleworks/0a1b2c3d-1111-2222-3333-444455556666/other",
      "https://jobs.ashbyhq.com/exampleworks/0a1b2c3d-1111-2222-3333-444455556666", "https://apply.workable.com/exampleworks/j/ABC123/", "https://jobs.smartrecruiters.com/Exampleworks/74399900-line-cook", "https://exampleworks.recruitee.com/o/line-cook", "https://exampleworks.jobs.personio.de/job/123",
    ];
    for (const l of no) expect(matchAdapter(new URL(l)), l).toBeNull();
  });
  it("A4: the adapter's address is built only from the link's checked parts: the API host is fixed", () => {
    const a = matchAdapter(new URL(GH));
    expect(a?.apiUrl).toBe(GH_API);
    expect(new URL(a!.apiUrl).hostname).toBe("boards-api.greenhouse.io");
  });
  it("A5: a missing job (404), an API that answers something else, and a job with no description", async () => {
    const gone = world({});
    expect(await readLink(GH, { ...allow(), transport: gone.transport })).toEqual({ ok: false, code: "status-missing", message: M.LINK_MISSING });
    const garbage = world({ "boards-api.greenhouse.io/v1/boards/exampleworks/jobs/4012345": html("<p>not json</p>") });
    expect(await readLink(GH, { ...allow(), transport: garbage.transport })).toEqual({ ok: false, code: "not-html", message: M.LINK_NOT_PAGE });
    const bad = world({ "boards-api.greenhouse.io/v1/boards/exampleworks/jobs/4012345": { status: 200, headers: { "content-type": "application/json" }, body: Buffer.from("{nope") } });
    expect(await readLink(GH, { ...allow(), transport: bad.transport })).toEqual({ ok: false, code: "not-an-ad", message: M.LINK_NOT_AN_AD });
    const empty = world({ "boards-api.greenhouse.io/v1/boards/exampleworks/jobs/4012345": json({ title: "Line Cook", content: "" }) });
    expect(await readLink(GH, { ...allow(), transport: empty.transport })).toEqual({ ok: false, code: "not-an-ad", message: M.LINK_NOT_AN_AD });
  });
});

describe("CR-56 B2 and B3: any other page, read generically after robots.txt", () => {
  const PAGE = "https://careers.example.org/jobs/line-cook?ref=1";
  it("R1: robots.txt first, then the page; the text is the main part", async () => {
    const w = world({ "careers.example.org/robots.txt": plain("User-agent: *\nDisallow: /admin"), "careers.example.org/jobs/line-cook?ref=1": html(PAGE_HTML) });
    expect(await readLink(PAGE, { ...allow(), transport: w.transport })).toEqual({ ok: true, text: PAGE_TEXT, via: "page" });
    expect(w.requests).toEqual(["https://careers.example.org/robots.txt", "https://careers.example.org/jobs/line-cook?ref=1"]);
  });
  it("R2: a page the site's robots.txt disallows for us is not requested, and the answer is the 'doesn't let us' sentence", async () => {
    for (const rules of ["User-agent: *\nDisallow: /", "User-agent: CareerCopilot\nDisallow: /jobs", "User-agent: *\nDisallow: /jobs/line-cook?ref"]) {
      const w = world({ "careers.example.org/robots.txt": plain(rules), "careers.example.org/jobs/line-cook?ref=1": html(PAGE_HTML) });
      expect(await readLink(PAGE, { ...allow(), transport: w.transport }), rules).toEqual({ ok: false, code: "robots", message: M.LINK_BLOCKED });
      expect(w.requests, rules).toEqual(["https://careers.example.org/robots.txt"]);
    }
  });
  it("R3: no robots.txt (404), a page that is not text, or an empty one allow the page; one that cannot be reached or answers 5xx does not", async () => {
    for (const robots of [status(404), status(410), { status: 200, headers: { "content-type": "application/octet-stream" }, body: Buffer.from("\u0000") }, plain(""), html("<html><body>Page not found</body></html>")]) {
      const w = world({ "careers.example.org/robots.txt": robots, "careers.example.org/jobs/line-cook?ref=1": html(PAGE_HTML) });
      expect((await readLink(PAGE, { ...allow(), transport: w.transport })).ok).toBe(true);
    }
    const down = world({ "careers.example.org/robots.txt": status(503), "careers.example.org/jobs/line-cook?ref=1": html(PAGE_HTML) });
    expect(await readLink(PAGE, { ...allow(), transport: down.transport })).toEqual({ ok: false, code: "status", message: M.LINK_UNREACHABLE });
    expect(down.requests).toEqual(["https://careers.example.org/robots.txt"]);
  });
  it("R4: robots.txt of a site is read once, and once an hour, across links", async () => {
    let t = 0;
    const robots = new RobotsCache(() => t);
    const w = world({ "careers.example.org/robots.txt": plain("User-agent: *\nAllow: /"), "careers.example.org/jobs/line-cook?ref=1": html(PAGE_HTML) });
    const deps = { allowRequest: () => true, robots, transport: w.transport };
    await readLink(PAGE, deps);
    await readLink(PAGE, deps);
    expect(w.requests.filter((r) => r.endsWith("/robots.txt"))).toHaveLength(1);
    t += 61 * 60 * 1000;
    await readLink(PAGE, deps);
    expect(w.requests.filter((r) => r.endsWith("/robots.txt"))).toHaveLength(2);
  });
  it("R5: a redirect to ANOTHER site is checked against that site's robots.txt too", async () => {
    const w = world({
      "careers.example.org/robots.txt": plain("User-agent: *\nAllow: /"),
      "careers.example.org/jobs/line-cook?ref=1": redirectTo("https://other.example.net/j/9"),
      "other.example.net/robots.txt": plain("User-agent: *\nDisallow: /j"),
      "other.example.net/j/9": html(PAGE_HTML),
    });
    expect(await readLink(PAGE, { ...allow(), transport: w.transport })).toEqual({ ok: false, code: "robots", message: M.LINK_BLOCKED });
    expect(w.requests).not.toContain("https://other.example.net/j/9");
  });
  it("R6: a page that is not a job ad (too short, or a cookie notice) is answered with the round's sentence, and the text is not passed on", async () => {
    for (const body of [NEWS_HTML, "<html><body><main><p>Hello</p></main></body></html>", "<html><body></body></html>"]) {
      const w = world({ "careers.example.org/robots.txt": plain(""), "careers.example.org/jobs/line-cook?ref=1": html(body) });
      expect(await readLink(PAGE, { ...allow(), transport: w.transport })).toEqual({ ok: false, code: "not-an-ad", message: "This page doesn't look like a job ad. Paste the ad's text instead." });
    }
  });
  it("R7: statuses and kinds of content come back as one sentence each", async () => {
    const page = (a: ReturnType<typeof html>) => world({ "careers.example.org/robots.txt": plain(""), "careers.example.org/jobs/line-cook?ref=1": a });
    expect(await readLink(PAGE, { ...allow(), transport: page(status(404)).transport })).toMatchObject({ code: "status-missing", message: M.LINK_MISSING });
    expect(await readLink(PAGE, { ...allow(), transport: page(status(403)).transport })).toMatchObject({ code: "status", message: M.LINK_UNREACHABLE });
    expect(await readLink(PAGE, { ...allow(), transport: page({ status: 200, headers: { "content-type": "application/pdf" }, body: Buffer.from("%PDF") }).transport })).toMatchObject({ code: "not-html", message: M.LINK_NOT_PAGE });
  });
});

describe("CR-56 B3: sites we do not read are answered at once, with no request", () => {
  for (const link of ["https://www.linkedin.com/jobs/view/123", "https://de.indeed.com/viewjob?jk=1", "https://www.glassdoor.com/job-listing/x", "https://www.stepstone.de/stellenangebote--x", "https://www.xing.com/jobs/x", "https://www.monster.de/job/x", "https://lnkd.in/abc"]) {
    it(`B1: ${link}`, async () => {
      const w = world({});
      let asked = 0;
      const r = await readLink(link, { allowRequest: () => (asked++, true), transport: w.transport });
      expect(r).toEqual({ ok: false, code: "blocked-site", message: "This site doesn't let us read its job pages. Copy the ad's text and paste it here instead." });
      expect(w.lookups).toEqual([]);
      expect(w.requests).toEqual([]);
      expect(asked).toBe(0); // a refused site uses nothing of the daily cap
    });
  }
});

describe("CR-56 B6: the daily cap counts a read once, when the network is about to be used", () => {
  it("C1: one read, however many requests it makes (robots.txt, a redirect, the page)", async () => {
    const w = world({ "careers.example.org/robots.txt": plain(""), "careers.example.org/a": redirectTo("https://careers.example.org/b"), "careers.example.org/b": html(PAGE_HTML) });
    let asked = 0;
    const r = await readLink("https://careers.example.org/a", { allowRequest: () => (asked++, true), robots: new RobotsCache(), transport: w.transport });
    expect(r.ok).toBe(true);
    expect(w.requests.length).toBeGreaterThanOrEqual(3);
    expect(asked).toBe(1);
  });
  it("C2: when the cap says no, nothing is requested and the sentence says so", async () => {
    const w = world({});
    expect(await readLink(GH, { allowRequest: () => false, transport: w.transport })).toEqual({ ok: false, code: "cap", message: M.LINK_DAILY });
    expect(await readLink("https://careers.example.org/a", { allowRequest: () => false, transport: w.transport })).toMatchObject({ code: "cap" });
    expect(w.lookups).toEqual([]);
  });
  it("C3: a link that is refused before the network (a bad link) uses nothing of the cap", async () => {
    let asked = 0;
    for (const bad of ["http://127.0.0.1/", "ftp://x.example.org/", "https://u:p@x.example.org/", "https://x.example.org:8443/", "http://localhost/"]) {
      const r = await readLink(bad, { allowRequest: () => (asked++, true), transport: world({}).transport });
      expect(r).toEqual({ ok: false, code: "bad-link", message: M.LINK_BAD });
    }
    expect(asked).toBe(0);
  });
});

describe("CR-56 B: the sentences", () => {
  it("S1: each way a read stops has one plain sentence that says why and asks for the text; two are the round's own words", () => {
    expect(M.LINK_BLOCKED).toBe("This site doesn't let us read its job pages. Copy the ad's text and paste it here instead.");
    expect(M.LINK_NOT_AN_AD).toBe("This page doesn't look like a job ad. Paste the ad's text instead.");
    const codes = ["bad-link", "blocked-site", "robots", "not-public", "too-many-redirects", "timeout", "too-big", "not-html", "network", "status", "status-missing", "not-an-ad", "cap"] as const;
    for (const c of codes) {
      const s = M.linkMessage(c);
      expect(s, c).toMatch(/\.$/);
      expect(s, c).toMatch(/[Pp]aste/);
      expect(s, c).not.toMatch(/https?:|\d{3}/); // no link, no status number, no address
    }
  });
});

describe("CR-56 B: nothing is kept or printed by the link reader", () => {
  it("P1: no file under lib/joblink writes a file, prints, or uses a store of the browser", () => {
    const dir = join(process.cwd(), "lib/joblink");
    for (const f of readdirSync(dir)) {
      const code = readFileSync(join(dir, f), "utf8").split("\n").filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*")).join("\n");
      for (const re of [/\bconsole\./, /node:fs/, /\bwriteFile/, /localStorage|sessionStorage|indexedDB|document\.cookie/, /process\.stdout/]) expect(re.test(code), `${f}: ${re}`).toBe(false);
    }
  });
});
