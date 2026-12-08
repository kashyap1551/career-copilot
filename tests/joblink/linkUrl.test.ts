import { describe, expect, it } from "vitest";
import { checkLinkUrl, isJobLink } from "@/lib/joblink/linkUrl";
import { isBlockedSite } from "@/lib/joblink/blockedSites";

// CR-56 B: what counts as a link in the ad box, and which links are refused before any request. Expectations worked BY HAND from the round's rules (B, points 3 and 4).

describe("CR-56 B: isJobLink, a single line that starts with http:// or https://", () => {
  it("yes", () => {
    for (const t of ["https://jobs.example.org/a/1", "http://jobs.example.org/a/1", "  https://jobs.example.org/a/1  ", "HTTPS://JOBS.EXAMPLE.ORG/A", "https://jobs.example.org/a?x=1&y=2#top", "https://jobs.example.org/a/1\n"]) expect(isJobLink(t), t).toBe(true);
  });
  it("no", () => {
    for (const t of ["", "   ", "Senior analyst at Example GmbH", "jobs.example.org/a/1", "www.example.org", "ftp://jobs.example.org/a", "see https://jobs.example.org/a/1", "https://jobs.example.org/a/1 and more words", "https://a.example.org/1\nhttps://b.example.org/2", "https://a.example.org/1\nSecond line of an ad", "mailto:recruiter@example.org", "javascript:alert(1)", "https://"]) expect(isJobLink(t), JSON.stringify(t)).toBe(false);
  });
});

describe("CR-56 B4: checkLinkUrl", () => {
  it("accepts a plain link and drops the fragment", () => {
    const r = checkLinkUrl("https://jobs.example.org/a/1?x=1#apply");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.url.href).toBe("https://jobs.example.org/a/1?x=1");
  });
  it("accepts ports 80 and 443 written out", () => {
    expect(checkLinkUrl("http://jobs.example.org:80/a").ok).toBe(true);
    expect(checkLinkUrl("https://jobs.example.org:443/a").ok).toBe(true);
  });
  const refused: [string, string, string][] = [
    // [link, detail, why]
    ["ftp://jobs.example.org/a", "scheme", "only http and https"],
    ["file:///etc/passwd", "scheme", "only http and https"],
    ["gopher://jobs.example.org/", "scheme", "only http and https"],
    ["javascript:alert(1)", "scheme", "only http and https"],
    ["data:text/html,hello", "scheme", "only http and https"],
    ["https://jobs.example.org:8080/a", "port", "port 8080"],
    ["http://jobs.example.org:22/", "port", "port 22"],
    ["https://jobs.example.org:6379/", "port", "port 6379"],
    ["https://jobs.example.org:0/", "port", "port 0"],
    ["https://user@jobs.example.org/a", "credentials", "a user name"],
    ["https://user:secret@jobs.example.org/a", "credentials", "a user name and password"],
    ["https://:secret@jobs.example.org/a", "credentials", "a password only"],
    ["http://127.0.0.1/", "ip-literal", "loopback written out"],
    ["http://8.8.8.8/", "ip-literal", "any address written in the link, even a public one"],
    ["http://169.254.169.254/latest/meta-data/", "ip-literal", "the cloud metadata address"],
    ["http://2130706433/", "ip-literal", "127.0.0.1 as one decimal number"],
    ["http://0x7f000001/", "ip-literal", "127.0.0.1 in hex"],
    ["http://0x7f.0x0.0x0.0x1/", "ip-literal", "127.0.0.1 in hex, four parts"],
    ["http://017700000001/", "ip-literal", "127.0.0.1 in octal"],
    ["http://0177.0.0.1/", "ip-literal", "127.0.0.1, first part in octal"],
    ["http://127.1/", "ip-literal", "127.0.0.1, short form"],
    ["http://0/", "ip-literal", "0.0.0.0 short form"],
    ["http://134744072/", "ip-literal", "8.8.8.8 as one decimal number: public, but in an odd form"],
    ["http://[::1]/", "ip-literal", "IPv6 loopback"],
    ["http://[::ffff:7f00:1]/", "ip-literal", "IPv4-mapped loopback"],
    ["http://[2606:4700:4700::1111]/", "ip-literal", "any IPv6 address written in the link"],
    ["http://localhost/", "bad-host", "localhost"],
    ["http://LOCALHOST/", "bad-host", "localhost in capitals"],
    ["http://a.localhost/", "bad-host", "a name under .localhost"],
    ["http://printer.local/", "bad-host", ".local"],
    ["http://db.internal/", "bad-host", ".internal"],
    ["http://intranet/", "bad-host", "a single-label name"],
    ["https://", "not-a-link", "no host"],
    ["not a link", "not-a-link", "not a link"],
    ["", "not-a-link", "empty"],
  ];
  for (const [link, detail, why] of refused) {
    it(`refuses ${JSON.stringify(link)} as ${detail} (${why})`, () => {
      const r = checkLinkUrl(link);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.detail).toBe(detail);
    });
  }
  it("refuses a link longer than 2,000 characters", () => {
    const r = checkLinkUrl(`https://jobs.example.org/${"a".repeat(2000)}`);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.detail).toBe("too-long");
  });
  it("a name with a trailing dot is read as the same name", () => {
    const r = checkLinkUrl("https://jobs.example.org./a");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.url.hostname).toBe("jobs.example.org");
  });
  it("a trailing-dot name of a refused kind is still refused", () => {
    const r = checkLinkUrl("http://localhost./");
    expect(r.ok).toBe(false);
  });
});

describe("CR-56 B3: sites we do not read", () => {
  const blocked = ["www.linkedin.com", "linkedin.com", "de.linkedin.com", "lnkd.in", "www.indeed.com", "de.indeed.com", "indeed.co.uk", "uk.indeed.com", "www.glassdoor.com", "glassdoor.de", "www.stepstone.de", "stepstone.com", "www.xing.com", "xing.com", "www.monster.com", "monster.de", "jobs.monster.co.uk", "WWW.LINKEDIN.COM"];
  const open = ["jobs.example.org", "boards.greenhouse.io", "jobs.lever.co", "notlinkedin.com", "linkedin.example.org", "indeedx.com", "myindeed.com", "stepstone.example.org", "xingx.com", "company.example.com", "careers.monsterpark.example"];
  for (const h of blocked) it(`blocks ${h}`, () => expect(isBlockedSite(h)).toBe(true));
  for (const h of open) it(`does not block ${h}`, () => expect(isBlockedSite(h)).toBe(false));
});
