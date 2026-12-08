import { describe, expect, it } from "vitest";
import { RobotsCache, robotsAllows } from "@/lib/joblink/robots";

// CR-56 B3: robots.txt for our user agent. Rules per RFC 9309, worked by hand: the group of the most specific matching user-agent is used (our token "CareerCopilot", else "*", else no rules = allowed);
// inside the group the LONGEST matching path wins, and on a tie Allow wins; "*" matches any run of characters and "$" ends the path.

const ok = (txt: string, path: string) => robotsAllows(txt, path);

describe("CR-56 B3: robotsAllows", () => {
  it("empty or missing rules allow everything", () => {
    expect(ok("", "/jobs/1")).toBe(true);
    expect(ok("# only a comment\n", "/jobs/1")).toBe(true);
  });
  it("Disallow: / in the * group blocks every path", () => {
    expect(ok("User-agent: *\nDisallow: /", "/jobs/1")).toBe(false);
    expect(ok("User-agent: *\nDisallow: /", "/")).toBe(false);
  });
  it("an empty Disallow allows everything", () => {
    expect(ok("User-agent: *\nDisallow:", "/jobs/1")).toBe(true);
  });
  it("a path prefix", () => {
    const t = "User-agent: *\nDisallow: /private";
    expect(ok(t, "/private")).toBe(false);
    expect(ok(t, "/private/a")).toBe(false);
    expect(ok(t, "/privateer")).toBe(false); // a prefix match, as the standard says
    expect(ok(t, "/jobs/1")).toBe(true);
  });
  it("the longest match wins, and Allow wins a tie", () => {
    const t = "User-agent: *\nDisallow: /jobs\nAllow: /jobs/open";
    expect(ok(t, "/jobs/closed")).toBe(false);
    expect(ok(t, "/jobs/open/1")).toBe(true);
    expect(ok("User-agent: *\nDisallow: /a\nAllow: /a", "/a")).toBe(true);
    expect(ok("User-agent: *\nAllow: /a\nDisallow: /a", "/a")).toBe(true); // the order of two equal rules does not matter (RFC 9309: the least restrictive wins)
    expect(ok("User-agent: *\nAllow: /jobs/open\nDisallow: /jobs\nDisallow: /jobs/open", "/jobs/open/1")).toBe(true);
  });
  it("* and $", () => {
    const t = "User-agent: *\nDisallow: /*.pdf$\nDisallow: /search?*q=";
    expect(ok(t, "/files/cv.pdf")).toBe(false);
    expect(ok(t, "/files/cv.pdf?x=1")).toBe(true);
    expect(ok(t, "/search?a=1&q=x")).toBe(false);
    expect(ok(t, "/files/cv.html")).toBe(true);
  });
  it("our own group beats the * group, in either order, and names match without case", () => {
    const allowedForUs = "User-agent: *\nDisallow: /\n\nUser-agent: careercopilot\nAllow: /";
    expect(ok(allowedForUs, "/jobs/1")).toBe(true);
    const blockedForUs = "User-agent: CareerCopilot\nDisallow: /jobs\n\nUser-agent: *\nAllow: /";
    expect(ok(blockedForUs, "/jobs/1")).toBe(false);
    expect(ok(blockedForUs, "/other")).toBe(true); // our group has no rule for it, and the * group is not read
  });
  it("one group for several agents", () => {
    expect(ok("User-agent: Googlebot\nUser-agent: CareerCopilot\nDisallow: /jobs", "/jobs/1")).toBe(false);
    expect(ok("User-agent: Googlebot\nDisallow: /jobs", "/jobs/1")).toBe(true); // a group for another agent is not ours
  });
  it("comments, spaces, capitals and a missing blank line", () => {
    expect(ok("USER-AGENT : *   # all\nDISALLOW : /jobs # no\n", "/jobs/1")).toBe(false);
  });
  it("a rule before any user-agent line is ignored", () => {
    expect(ok("Disallow: /\nUser-agent: *\nAllow: /", "/jobs/1")).toBe(true);
  });
  it("a path with a query is matched as path plus query", () => {
    expect(ok("User-agent: *\nDisallow: /view?id=", "/view?id=5")).toBe(false);
    expect(ok("User-agent: *\nDisallow: /view?id=", "/view")).toBe(true);
  });
});

describe("CR-56 B3: RobotsCache, one read per site per hour", () => {
  it("keeps an answer for one hour, per site, and reads again after", async () => {
    let now = 1_000_000;
    const cache = new RobotsCache(() => now);
    let reads = 0;
    const load = async () => {
      reads++;
      return "User-agent: *\nDisallow: /x";
    };
    expect(await cache.get("a.example.org", load)).toBe("User-agent: *\nDisallow: /x");
    expect(await cache.get("a.example.org", load)).toBe("User-agent: *\nDisallow: /x");
    expect(reads).toBe(1);
    await cache.get("b.example.org", load);
    expect(reads).toBe(2); // another site is its own read
    now += 59 * 60 * 1000;
    await cache.get("a.example.org", load);
    expect(reads).toBe(2);
    now += 2 * 60 * 1000; // 61 minutes after the first read
    await cache.get("a.example.org", load);
    expect(reads).toBe(3);
  });
  it("does not keep a failed read, so the next link asks again", async () => {
    const cache = new RobotsCache(() => 5);
    let reads = 0;
    const bad = async () => {
      reads++;
      throw new Error("down");
    };
    await expect(cache.get("a.example.org", bad)).rejects.toThrow("down");
    await expect(cache.get("a.example.org", bad)).rejects.toThrow("down");
    expect(reads).toBe(2);
  });
  it("holds at most 500 sites", async () => {
    const cache = new RobotsCache(() => 5);
    for (let i = 0; i < 600; i++) await cache.get(`s${i}.example.org`, async () => "");
    expect(cache.size()).toBeLessThanOrEqual(500);
  });
});
