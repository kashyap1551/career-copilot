import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { DEMO_ADS } from "../lib/demo/data";
import { DEMO2_BACK } from "../lib/v2/demo/wording";
import { record, type Severity } from "./findings";
import { LIVE_URL, LOCAL_URL } from "./targets";

// CR-76: the real site, read only, at 1440 by 900 and at 390 by 844 (adapted from Pipefinch's PF-64). Every request that is not a read is aborted before it leaves the browser, and so is every call to the
// site's own /api: nothing here can write to the live site or make a check. Only the pages anyone can open: the front page, the demo (all ten ads) and the privacy page. No access code is typed, none is
// read, and the access-code box is never used. The demo's ads are invented.
// Each check is one line of evidence in screenshots/cr-76/verdict.txt. "block" = the site must not ship if it fails; "fix" = it can ship, and this is to be fixed.

const PAGES = [
  { name: "home", path: "/" },
  { name: "demo", path: "/demo" },
  { name: "privacy", path: "/privacy" },
];
const FIRST_VALUE_SLOW_SECONDS = 5;

/** Runs one check, records it with its evidence, and remembers a failed "block" check so that the test can fail at its end. */
function checks(info: TestInfo) {
  const failedBlocks: string[] = [];
  return {
    async run(check: string, severity: Severity, fn: () => Promise<string | void>) {
      try {
        record({ project: info.project.name, check, severity, ok: true, evidence: (await fn()) || "ok" });
      } catch (error) {
        const evidence = (error as Error).message.split("\n").find((line) => line.trim()) ?? String(error);
        record({ project: info.project.name, check, severity, ok: false, evidence: evidence.slice(0, 1200) });
        if (severity === "block") failedBlocks.push(check);
      }
    },
    finish: () => expect(failedBlocks, "checks that must pass").toEqual([]),
  };
}

/** What a page did while it was open: the site's own requests that failed, other hosts, console errors; and every request that was not let through. */
function watch(page: Page) {
  const own: string[] = [];
  const blocked: string[] = [];
  const outside = new Set<string>();
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const from = m.location().url;
    if (from && !from.startsWith(LIVE_URL) && !from.startsWith(LOCAL_URL)) return;
    errors.push(m.text().replace(/\s+/g, " ").slice(0, 160));
  });
  page.on("pageerror", (e) => errors.push(`page: ${e.message.slice(0, 160)}`));
  page.on("response", (r) => {
    if (r.url().startsWith(LIVE_URL) && r.status() >= 400) own.push(`${r.status()} ${new URL(r.url()).pathname}`);
  });
  const ready = page.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.url().startsWith(LIVE_URL)) {
      if (!["GET", "HEAD"].includes(request.method()) || url.pathname.startsWith("/api/")) {
        blocked.push(`${request.method()} ${url.pathname}`);
        return route.abort();
      }
    } else if (!request.url().startsWith("data:") && !request.url().startsWith("blob:") && !request.url().startsWith(LOCAL_URL)) outside.add(url.host);
    return route.continue();
  });
  return { own, blocked, outside, errors, ready };
}

const picture = (page: Page, name: string, info: TestInfo) =>
  page.screenshot({ path: `screenshots/cr-76/${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${info.project.name}.jpg`, type: "jpeg", quality: 70, animations: "disabled" });

const settled = (page: Page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect!.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));

async function axeOf(page: Page) {
  await settled(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  const words = (list: typeof violations) => list.map((v) => `${v.id} (${v.nodes.length})`).join(", ");
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  return { bad, words, total: violations.length };
}

/** The words a visitor can read on the page, one line each, spaces squeezed. */
const wordsOf = async (page: Page) => ((await page.locator("body").innerText()) as string).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);

/** The first line that differs, or null. */
function firstDifference(live: string[], local: string[]): string | null {
  for (let i = 0; i < Math.max(live.length, local.length); i++) if (live[i] !== local[i]) return `line ${i + 1}: live “${(live[i] ?? "(none)").slice(0, 90)}” against local “${(local[i] ?? "(none)").slice(0, 90)}”`;
  return null;
}

const isPhone = (page: Page) => page.viewportSize()!.width < 1024;
const jobOf = (n: number) => `${DEMO_ADS[n - 1].title}, ${DEMO_ADS[n - 1].company}`;

for (const { name, path } of PAGES) {
  test(`live: ${name}`, async ({ page, context }, info) => {
    const c = checks(info);
    const seen = watch(page);
    await seen.ready;
    const started = Date.now();
    const response = await page.goto(path, { waitUntil: "load" });
    await page.waitForLoadState("networkidle");

    await c.run(`${name}: status 200`, "block", async () => {
      expect(response?.status(), "status").toBe(200);
      return `200 in ${((Date.now() - started) / 1000).toFixed(1)} s`;
    });
    await c.run(`${name}: no console error, no failed request of the site's own`, "block", async () => {
      expect(seen.errors, "console errors").toEqual([]);
      expect(seen.own, "the site's own requests that failed").toEqual([]);
      return `none; other hosts opened: ${seen.outside.size === 0 ? "none" : [...seen.outside].join(", ")}`;
    });
    await c.run(`${name}: axe, no serious or critical violation`, "fix", async () => {
      const { bad, words, total } = await axeOf(page);
      expect(bad.map((v) => v.id), `serious or critical: ${words(bad)}`).toEqual([]);
      return `${total} findings, none serious or critical`;
    });
    // CR-79 B5: what a chat shows when the link is pasted: the page's title and description, repeated for Open Graph and Twitter, and a picture that loads
    await c.run(`${name}: sharing tags and picture`, "fix", async () => {
      const tag = (sel: string) => page.locator(sel).first().getAttribute("content", { timeout: 1500 }).catch(() => null);
      const title = await page.title();
      const description = await tag('meta[name="description"]');
      const missing = [];
      if (!title) missing.push("title");
      if (!description) missing.push("description");
      if ((await tag('meta[property="og:title"]')) !== title) missing.push("og:title");
      if ((await tag('meta[property="og:description"]')) !== description) missing.push("og:description");
      if ((await tag('meta[name="twitter:card"]')) !== "summary_large_image") missing.push("twitter:card");
      const image = await tag('meta[property="og:image"]');
      if (!image) missing.push("og:image");
      expect(missing, "sharing tags that are missing or not the page's own").toEqual([]);
      const answer = await context.request.get(image!);
      expect(answer.status(), "the picture").toBe(200);
      expect(answer.headers()["content-type"] ?? "").toContain("image/");
      return `title “${title}”, picture ${new URL(image!).pathname} loads`;
    });
    await c.run(`${name}: the visible words are the local build's`, "fix", async () => {
      const local = await context.newPage();
      await local.goto(`${LOCAL_URL}${path}`, { waitUntil: "load" });
      await local.waitForLoadState("networkidle");
      const [live, build] = [await wordsOf(page), await wordsOf(local)];
      await local.close();
      const diff = firstDifference(live, build);
      expect(diff, "first difference").toBeNull();
      return `${live.length} lines, identical`;
    });
    await picture(page, name, info);

    if (name === "demo") {
      await c.run("demo: ten ads listed", "block", async () => {
        await expect(page.locator("button.demo-row")).toHaveCount(10);
      });
      for (let n = 1; n <= 10; n++) {
        await c.run(`demo: ad ${n}: its result heading is in view after the click, and names the ad`, "block", async () => {
          if (isPhone(page) && n > 1) await page.getByRole("button", { name: DEMO2_BACK }).click();
          await page.locator("button.demo-row").nth(n - 1).click();
          const headline = page.locator("#verdict-headline");
          await expect(page.locator("section.demo-result .app-top-job")).toHaveText(jobOf(n));
          await expect(headline).toBeInViewport({ ratio: 0.99 });
          return `${jobOf(n)}: “${((await headline.textContent()) ?? "").trim().slice(0, 60)}”`;
        });
      }
      await c.run("demo: axe on a result, no serious or critical violation", "fix", async () => {
        const { bad, words, total } = await axeOf(page);
        expect(bad.map((v) => v.id), `serious or critical: ${words(bad)}`).toEqual([]);
        return `${total} findings, none serious or critical`;
      });
      await picture(page, "demo-result", info);
    }
    await c.run(`${name}: nothing was sent`, "block", async () => {
      return seen.blocked.length === 0 ? "no request was refused" : `the page tried ${seen.blocked.join(", ")} (refused here)`;
    });
    c.finish();
  });
}

// the time from the page being asked for to the first result a visitor can read: the demo, at its first ad (beside the list it is there from the start; on a phone it takes one tap)
test("live: time to first value on the demo", async ({ page }, info) => {
  const c = checks(info);
  const seen = watch(page);
  await seen.ready;
  await c.run("demo: time to the first result", "fix", async () => {
    const started = Date.now();
    await page.goto("/demo", { waitUntil: "load" });
    if (isPhone(page)) await page.locator("button.demo-row").first().click();
    await expect(page.locator("#verdict-headline")).toBeInViewport({ ratio: 0.99 });
    const seconds = (Date.now() - started) / 1000;
    expect(seconds, "seconds").toBeLessThan(FIRST_VALUE_SLOW_SECONDS);
    return `${seconds.toFixed(1)} s${isPhone(page) ? " with one tap" : ""}`;
  });
  c.finish();
});
