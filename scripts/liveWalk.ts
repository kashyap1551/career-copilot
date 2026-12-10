import { mkdirSync, writeFileSync } from "node:fs";
import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { controls, sight, type Control } from "./liveWalk/probe";

// CR-79: the live site, walked the way a recruiter will meet it: read only. `npx tsx scripts/liveWalk.ts` (also `npm run live:walk`). NOT part of `npm run verify`. It writes screenshots and a report to private/live-check/
// (git ignores the folder) and prints a summary.
//   - Only GET requests leave the browser, and never one to the site's own /api: every other request is aborted before it is sent, so nothing can call the AI or a paid service.
//   - Controls whose label is on SKIP are never pressed (anything that would send the CV or the ad, read a link, or take an access code). No access code is typed or read.
//   - The pages are found by following the site's own links from the front page; the ten demo ads are opened by their own address.
// What it records, at 1280 by 800 and at 390 by 844: status, load time, console errors and warnings, failed requests, sideways scroll, controls under 40 by 40 px, clicks that show nothing, the sharing tags, the links.

const LIVE = process.env.LIVE_URL ?? "https://career-copilot-theta-seven.vercel.app";
// CR-86: `LIVE_SCHEME=dark npm run live:walk` walks the same way with a dark system, into its own folder
const SCHEME = process.env.LIVE_SCHEME === "dark" ? "dark" : "light";
const OUT = SCHEME === "dark" ? "private/live-check-dark" : "private/live-check";
const SIZES = [
  { name: "desktop", viewport: { width: 1280, height: 800 }, touch: false },
  { name: "phone", viewport: { width: 390, height: 844 }, touch: true },
];
// what would call an AI service, read a link, send text, or take an access code: never pressed here
const SKIP = /check my fit|read (the|this) (link|ad|job|text)|read the link|send for reading|use (the |an )?(access )?code|access code|^next|delete everything|submit|send feedback/i;
const SWEEP_PAGES = new Set(["/", "/demo", "/privacy", "/plans", "/applications", "/demo/applications", "/demo?ad=1", "/demo?ad=10"]);

type Row = { page: string; size: string; kind: string; detail: string };
const findings: Row[] = [];
const note = (page: string, size: string, kind: string, detail: string) => findings.push({ page, size, kind, detail });
const log: string[] = [];
const say = (line: string) => {
  log.push(line);
  console.log(line);
};

async function guarded(browser: Browser, size: (typeof SIZES)[number]): Promise<{ context: BrowserContext; refused: string[] }> {
  const context = await browser.newContext({ viewport: size.viewport, hasTouch: size.touch, isMobile: size.touch, baseURL: LIVE, reducedMotion: "reduce", colorScheme: SCHEME });
  const refused: string[] = [];
  await context.addInitScript("window.__name = (f) => f;"); // tsx names the functions it compiles; the page has no such helper
  await context.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.url().startsWith(LIVE) && (!["GET", "HEAD"].includes(request.method()) || url.pathname.startsWith("/api/"))) {
      refused.push(`${request.method()} ${url.pathname}`);
      return route.abort();
    }
    return route.continue();
  });
  return { context, refused };
}

function watch(page: Page, label: string, size: string) {
  page.on("console", (m) => {
    if (m.type() !== "error" && m.type() !== "warning") return;
    note(label, size, `console ${m.type()}`, `${m.text().replace(/\s+/g, " ").slice(0, 200)} (${m.location().url.slice(0, 80)})`);
  });
  page.on("pageerror", (e) => note(label, size, "page error", e.message.slice(0, 200)));
  page.on("response", (r) => {
    if (r.url().startsWith(LIVE) && r.status() >= 400) note(label, size, "failed request", `${r.status()} ${new URL(r.url()).pathname}`);
  });
}

const shot = (page: Page, name: string, size: string) => page.screenshot({ path: `${OUT}/${name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home"}-${size}.jpg`, type: "jpeg", quality: 70, animations: "disabled" });

// 1. the first minute, cold: from the front page to the product doing its main job on demo data
async function firstMinute(browser: Browser, size: (typeof SIZES)[number]) {
  const { context } = await guarded(browser, size);
  const page = await context.newPage();
  const started = Date.now();
  await page.goto("/", { waitUntil: "load" });
  const paint = await page.evaluate(() => Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1));
  const loaded = Date.now() - started;
  let clicks = 0;
  const demo = page.getByRole("link", { name: /try the demo/i }).first();
  await demo.click();
  clicks++;
  await page.waitForLoadState("networkidle");
  if (!(await page.locator("#verdict-headline").isVisible().catch(() => false))) {
    await page.locator("button.demo-row").first().click();
    clicks++;
  }
  await page.locator("#verdict-headline").waitFor({ state: "visible" });
  const seconds = (Date.now() - started) / 1000;
  const text = ((await page.locator("#verdict-headline").textContent()) ?? "").trim();
  say(`FIRST MINUTE | ${size.name} | first paint ${paint} ms, page loaded ${loaded} ms | ${clicks} click${clicks === 1 ? "" : "s"} from the front page to a result on demo data | ${seconds.toFixed(1)} s in all | "${text}"`);
  await context.close();
  return { paint, loaded, clicks, seconds };
}

// the pages: the front page's own links, followed one step further
async function discover(browser: Browser): Promise<string[]> {
  const { context } = await guarded(browser, SIZES[0]);
  const page = await context.newPage();
  const found = new Set<string>(["/"]);
  const queue = ["/"];
  for (let depth = 0; depth < 2; depth++) {
    const next: string[] = [];
    for (const path of queue) {
      await page.goto(path, { waitUntil: "load" });
      await page.waitForLoadState("networkidle");
      const hrefs = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => (a as HTMLAnchorElement).href));
      for (const h of hrefs) {
        const u = new URL(h);
        if (u.origin !== new URL(LIVE).origin || u.pathname.startsWith("/api") || /\.(png|jpe?g|svg|ico|pdf)$/.test(u.pathname)) continue;
        const key = `${u.pathname}${u.search}`;
        if (!found.has(key)) {
          found.add(key);
          next.push(key);
        }
      }
    }
    queue.splice(0, queue.length, ...next);
  }
  await context.close();
  for (const known of ["/plans", "/demo/applications"]) found.add(known); // no page links to them; the README and the plans line do
  for (let n = 1; n <= 10; n++) found.add(`/demo?ad=${n}`);
  return [...found].sort();
}

// 3 and 5: console, layout, hit areas, sharing tags
async function visit(browser: Browser, size: (typeof SIZES)[number], path: string) {
  const { context, refused } = await guarded(browser, size);
  const page = await context.newPage();
  watch(page, path, size.name);
  const response = await page.goto(path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle");
  if (response?.status() !== 200) note(path, size.name, "status", String(response?.status()));
  const facts = await page.evaluate(() => {
    const meta = (sel: string) => document.querySelector(sel)?.getAttribute("content") ?? null;
    return {
      title: document.title,
      description: meta('meta[name="description"]'),
      ogTitle: meta('meta[property="og:title"]'),
      ogDescription: meta('meta[property="og:description"]'),
      ogImage: meta('meta[property="og:image"]'),
      twitter: meta('meta[name="twitter:card"]'),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
      icon: document.querySelector('link[rel~="icon"]')?.getAttribute("href") ?? null,
      lang: document.documentElement.lang,
      viewport: meta('meta[name="viewport"]'),
      h1: document.querySelectorAll("h1").length,
      sideways: document.documentElement.scrollWidth - window.innerWidth,
      noAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length,
      loading: [...document.querySelectorAll('[aria-busy="true"]')].length + (/\bLoading…?\b/.test(document.body.innerText) ? 1 : 0),
      emptyMain: (document.querySelector("main")?.innerText ?? "").trim().length < 20,
    };
  });
  if (facts.sideways > 1) note(path, size.name, "sideways scroll", `${facts.sideways} px wider than the screen`);
  if (facts.h1 !== 1) note(path, size.name, "headings", `${facts.h1} h1 headings`);
  if (!facts.lang) note(path, size.name, "html", "no lang attribute");
  if (facts.noAlt) note(path, size.name, "images", `${facts.noAlt} images without alt`);
  if (facts.loading) note(path, size.name, "stuck", "a loading state is still showing after the page settled");
  if (facts.emptyMain) note(path, size.name, "empty", "the main area shows (almost) nothing");
  if (size.name === "desktop") {
    for (const [k, v] of Object.entries({ title: facts.title, description: facts.description, "og:title": facts.ogTitle, "og:description": facts.ogDescription, "og:image": facts.ogImage, "twitter:card": facts.twitter, icon: facts.icon })) {
      if (!v) note(path, "both", "sharing", `no ${k}`);
    }
    say(`TAGS | ${path} | title "${facts.title}" | description ${facts.description ? `"${facts.description.slice(0, 80)}"` : "none"} | og:image ${facts.ogImage ?? "none"} | twitter:card ${facts.twitter ?? "none"}`);
    if (facts.ogImage) {
      const r = await context.request.get(new URL(facts.ogImage, LIVE).href);
      if (r.status() !== 200 || !(r.headers()["content-type"] ?? "").startsWith("image/")) note(path, "both", "sharing", `og:image answers ${r.status()} ${r.headers()["content-type"] ?? ""}`);
    }
  }
  const all = await controls(page, undefined);
  for (const c of all) if (c.width < 40 || c.height < 40) note(path, size.name, "small hit area", `"${c.label}" ${c.width}x${c.height}`);
  await shot(page, path, size.name);
  const hrefs = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => (a as HTMLAnchorElement).href));
  if (refused.length) say(`REFUSED (a page asked for it; not sent) | ${path} | ${size.name} | ${[...new Set(refused)].join(", ")}`);
  await context.close();
  return { controls: all, hrefs };
}

// 2: the dead-click sweep, each click from a fresh page (the method of e2e/sweep.e2e.ts)
async function sweep(browser: Browser, size: (typeof SIZES)[number], path: string, all: Control[]) {
  let pressed = 0;
  for (const control of all) {
    const who = `"${control.label}"`;
    if (control.skip || SKIP.test(control.label)) {
      say(`sweep | ${path} | ${size.name} | ${who} | skipped | ${control.skip ?? "it would send text, read a link or take an access code"}`);
      continue;
    }
    const { context } = await guarded(browser, size);
    const page = await context.newPage();
    await page.goto(path, { waitUntil: "load" });
    await page.waitForLoadState("networkidle");
    const again = await controls(page, undefined);
    if (again[control.i]?.label !== control.label) {
      await context.close();
      note(path, size.name, "unstable", `${who} is not the same control on a fresh page`);
      continue;
    }
    const target = page.locator(`[data-qa-i="${control.i}"]`);
    await target.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const spot = await target.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const top = document.elementFromPoint(x, y);
      return { x, y, free: top !== null && (el.contains(top) || top.contains(el)) };
    });
    if (!spot.free) {
      note(path, size.name, "covered", `${who} is covered by something else where it is drawn`);
      await context.close();
      continue;
    }
    await page.mouse.move(spot.x, spot.y);
    let before = await sight(page, control.i);
    for (let tries = 0; tries < 20; tries++) {
      await page.waitForTimeout(150);
      const next = await sight(page, control.i);
      const still = next.words === before.words && next.all === before.all;
      before = next;
      if (still) break;
    }
    const url = page.url();
    let opened: string | null = null;
    context.on("page", () => (opened = "a new tab opens"));
    page.on("filechooser", () => (opened = "the file chooser opens"));
    page.on("download", () => (opened = "a download starts"));
    await page.mouse.down();
    await page.mouse.up();
    pressed++;
    let result: string | null = null;
    let after = before;
    for (let tries = 0; tries < 20 && !result; tries++) {
      await page.waitForTimeout(100);
      if (opened) result = opened;
      else if (page.url() !== url) result = "the address changes";
      else {
        after = await sight(page, control.i);
        if (after.places.some((p) => !before.places.includes(p))) result = "a panel or region appears";
        else if (after.heading !== "" && after.heading !== before.heading) result = "focus moves to a heading or region";
        else if (after.words !== before.words) result = "the words in view change";
        else if (after.own !== before.own) result = "its own tick or pressed state changes";
      }
    }
    say(`sweep | ${path} | ${size.name} | ${who} | ${result ?? "DEAD"}`);
    if (!result) note(path, size.name, "dead click", `${who}: ${after.all !== before.all ? "only out of view" : "nothing"}`);
    await context.close();
  }
  return pressed;
}

// 4: the links
async function checkLinks(browser: Browser, hrefs: string[]) {
  const { context } = await guarded(browser, SIZES[0]);
  const unique = [...new Set(hrefs.filter((h) => /^https?:/.test(h)))];
  const own = unique.filter((h) => new URL(h).origin === new URL(LIVE).origin);
  const outside = unique.filter((h) => new URL(h).origin !== new URL(LIVE).origin);
  for (const h of own) {
    const r = await context.request.get(h);
    if (r.status() >= 400) note(h.replace(LIVE, ""), "both", "broken link", String(r.status()));
  }
  // the README's links, and its picture, on GitHub (the pages, never the API)
  const github = ["https://github.com/kashyap1551/career-copilot", "https://github.com/kashyap1551/career-copilot/blob/main/README.md", "https://github.com/kashyap1551/career-copilot/blob/main/docs/img/demo.jpg", "https://github.com/kashyap1551/career-copilot/blob/main/docs/HOW-IT-WORKS.md", "https://github.com/kashyap1551/career-copilot/blob/main/docs/CASE-STUDY.md"];
  for (const h of [...outside.filter((x) => !x.startsWith("mailto")), ...github]) {
    const r = await context.request.get(h, { timeout: 20_000 }).catch(() => null);
    if (!r || r.status() >= 400) note(h, "both", "broken link", String(r?.status() ?? "no answer"));
    else say(`LINK | ${h} | ${r.status()}`);
  }
  say(`LINKS | ${own.length} on the site, ${outside.length} to other sites | checked`);
  await context.close();
}

// C: what could differ live: the favicon, an unknown address, the robots file
async function oddities(browser: Browser) {
  const { context } = await guarded(browser, SIZES[0]);
  for (const p of ["/favicon.ico", "/robots.txt", "/sitemap.xml", "/this-page-does-not-exist"]) {
    const r = await context.request.get(`${LIVE}${p}`);
    say(`ODD | ${p} | ${r.status()} | ${r.headers()["content-type"] ?? ""}`);
  }
  const missing = await context.newPage();
  await missing.goto("/this-page-does-not-exist");
  say(`ODD | an unknown address shows: "${((await missing.locator("body").innerText()) as string).replace(/\s+/g, " ").slice(0, 120)}"`);
  await shot(missing, "not-found", "desktop");
  await context.close();
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const times = [];
  for (const size of SIZES) times.push(await firstMinute(browser, size));
  const paths = await discover(browser);
  say(`PAGES | ${paths.length} | ${paths.join(" ")}`);
  const hrefs: string[] = [];
  let pressedTotal = 0;
  for (const size of SIZES) {
    for (const path of paths) {
      const seen = await visit(browser, size, path);
      hrefs.push(...seen.hrefs);
      say(`PAGE | ${path} | ${size.name} | ${seen.controls.length} controls`);
      if (SWEEP_PAGES.has(path)) pressedTotal += await sweep(browser, size, path, seen.controls);
    }
  }
  await checkLinks(browser, hrefs);
  await oddities(browser);
  await browser.close();
  const byKind = new Map<string, number>();
  for (const f of findings) byKind.set(f.kind, (byKind.get(f.kind) ?? 0) + 1);
  say(`SUMMARY | ${findings.length} findings | ${[...byKind].map(([k, n]) => `${k} ${n}`).join(", ") || "none"} | ${pressedTotal} controls pressed`);
  for (const f of findings) say(`FINDING | ${f.page} | ${f.size} | ${f.kind} | ${f.detail}`);
  writeFileSync(`${OUT}/report.json`, JSON.stringify({ at: new Date().toISOString(), live: LIVE, times, findings }, null, 1));
  writeFileSync(`${OUT}/report.txt`, log.join("\n") + "\n");
}

void main();
