import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type BrowserContext, type Page, type Route, type TestInfo } from "@playwright/test";

// What every browser spec shares (AU-4).
//  - Every /api call is answered HERE. One the test did not give an answer for is stopped and fails the test: nothing reaches the server's routes.
//  - Any console error or page error fails the test. The one exception: when a test ITSELF answers with an error status, the browser writes
//    "Failed to load resource ... status of N" to the console; the test says how many of which status it expects, and no more and no fewer pass.
//  - Screenshots (e2e/screenshots, not committed) and an accessibility scan with a stored count that may only go down.
//  - THE WORDS: at every screenshot the page's words are compared with e2e/text-baseline.json (recorded on the unstyled page). A change of the
//    look may not change, add or remove a word.

export type Answer = { status?: number; json: unknown };
export type Call = { path: string; body: { lines?: string[]; firstLine?: number; text?: string }; headers: Record<string, string> };

export class FakeApi {
  calls: Call[] = [];
  unanswered: string[] = [];
  private answers = new Map<string, (call: Call, n: number) => Answer>();

  answer(path: string, give: (call: Call, n: number) => Answer) {
    this.answers.set(path, give);
  }
  of(path: string) {
    return this.calls.filter((c) => c.path === path);
  }
  async handle(route: Route) {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const give = this.answers.get(path);
    if (!give) {
      this.unanswered.push(path);
      return route.abort();
    }
    const call: Call = { path, body: request.postDataJSON() ?? {}, headers: request.headers() };
    this.calls.push(call);
    const a = give(call, this.of(path).length);
    await route.fulfill({ status: a.status ?? 200, contentType: "application/json", body: JSON.stringify(a.json) });
  }
}

export class Guard {
  private errors: string[] = [];
  private expected: number[] = [];

  expectStatus(status: number, times = 1) {
    for (let i = 0; i < times; i++) this.expected.push(status);
  }
  watch(page: Page) {
    page.on("console", (m) => {
      if (m.type() === "error") this.errors.push(`console: ${m.text()}`);
    });
    page.on("pageerror", (e) => this.errors.push(`page: ${e.message}`));
  }
  // What is wrong: every error that was not announced, and every announced one that did not come.
  problems(): string[] {
    const open = [...this.expected];
    const unwanted = this.errors.filter((e) => {
      const m = /Failed to load resource: the server responded with a status of (\d{3})/.exec(e);
      const at = m ? open.indexOf(Number(m[1])) : -1;
      if (at === -1) return true;
      open.splice(at, 1);
      return false;
    });
    return [...unwanted, ...open.map((s) => `expected an answer with status ${s} that never came`)];
  }
}

export const test = base.extend<{ guard: Guard; api: FakeApi }>({
  guard: [
    async ({ context }, run) => {
      const guard = new Guard();
      context.on("page", (p) => guard.watch(p));
      for (const p of context.pages()) guard.watch(p);
      await run(guard);
      expect(guard.problems(), "console errors and page errors").toEqual([]);
    },
    { auto: true },
  ],
  api: [
    async ({ context }, run) => {
      const api = new FakeApi();
      await context.route("**/api/**", (route) => api.handle(route));
      await run(api);
      expect(api.unanswered, "every /api call must be answered by the test").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function snap(page: Page, info: TestInfo, name: string) {
  const dir = join("e2e", "screenshots", info.project.name);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true });
  await sameWords(page, info, name);
  await goodLayout(page, name);
}

// ST-1: the layout rules, at every screenshot. No sideways scroll; text in boxes and fields at least 16px (the CV box is 14px monospace, as asked);
// on the phone every tick box has a touch area at least 44px high (its label). ST-6b: no text anywhere below 13px; paragraphs of fine print (14px)
// have loose lines (1.55) and no line of more than 75 real characters (about 65 asked); a button looks pale exactly when it is disabled.
export async function goodLayout(page: Page, state: string) {
  // Against the real width of the screen: on a phone the browser WIDENS the page to hold what sticks out, so the page's own width says nothing.
  const found = await page.evaluate((screenWidth) => {
    const seen = (el: Element) => el.checkVisibility();
    const px = (el: Element, name: string) => parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0;
    const opacity = (el: Element | null): number => (el ? Number(getComputedStyle(el).opacity) * opacity(el.parentElement) : 1);
    const said = (el: Element) => (el.textContent ?? "").trim().slice(0, 30);
    const ownText = [...document.querySelectorAll("body *")].filter((el) => !el.closest("svg") && seen(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim() !== ""));
    const fine = [...document.querySelectorAll("p")].filter((el) => seen(el) && px(el, "font-size") === 14 && said(el) !== "");
    return {
      tinyText: ownText.filter((el) => px(el, "font-size") < 13).map(said),
      tightLines: fine.filter((el) => px(el, "line-height") < 14 * 1.54).map(said),
      longLines: fine
        .map((el) => {
          // the real characters on each drawn line of this paragraph
          const lines = new Map<number, number>();
          const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let node = walk.nextNode(); node; node = walk.nextNode()) {
            for (let i = 0; i < node.textContent!.length; i++) {
              const range = document.createRange();
              range.setStart(node, i);
              range.setEnd(node, i + 1);
              const rect = range.getClientRects()[0];
              if (rect) lines.set(Math.round(rect.top / 6), (lines.get(Math.round(rect.top / 6)) ?? 0) + 1);
            }
          }
          return { longest: Math.max(0, ...lines.values()), text: said(el) };
        })
        .filter((p) => p.longest > 75)
        .map((p) => `${p.longest}: ${p.text}`),
      wrongPale: [...document.querySelectorAll("button, label[for=cv-file]")]
        .filter(seen)
        .filter((el) => {
          const input = el.matches("label") ? document.getElementById((el as HTMLLabelElement).htmlFor) : el;
          const off = (input as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true";
          return off !== opacity(el) < 1;
        })
        .map(said),
      sideways: Math.max(0, document.documentElement.scrollWidth - screenWidth),
      smallText: [...document.querySelectorAll("input:not([type=checkbox]):not([type=file]), textarea, select")]
        .filter((el) => seen(el) && el.id !== "cv-text" && parseFloat(getComputedStyle(el).fontSize) < 16)
        .map((el) => el.id || el.tagName),
      smallTicks:
        screenWidth < 500
          ? [...document.querySelectorAll("input[type=checkbox]")].filter(seen).filter((el) => (el.closest("label") ?? el).getBoundingClientRect().height < 44).length
          : 0,
    };
  }, page.viewportSize()!.width);
  expect(found, `layout of ${state}`).toEqual({ sideways: 0, smallText: [], smallTicks: 0, tinyText: [], tightLines: [], longLines: [], wrongPale: [] });
}

// Everything a person can read or hear on the page: the visible text (white space collapsed), every aria-label, alt, title and placeholder, the text
// inside closed "details", any text inside a drawing, the document title and the meta description.
const wordsOf = (page: Page) =>
  page.evaluate(() => {
    const flat = (s: string) => s.replace(/\s+/g, " ").trim();
    const attributes = [...document.querySelectorAll("[aria-label], [alt], [title], [placeholder]")].flatMap((el) =>
      ["aria-label", "alt", "title", "placeholder"].filter((a) => el.hasAttribute(a)).map((a) => `${a}: ${el.getAttribute(a)}`),
    );
    return {
      text: flat(document.body.innerText),
      attributes,
      folded: [...document.querySelectorAll("details:not([open])")].map((d) => flat(d.textContent ?? "")),
      drawn: [...document.querySelectorAll("svg title, svg desc, svg text")].map((el) => flat(el.textContent ?? "")),
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? null,
    };
  });

// `UPDATE_TEXT_BASELINE=1 npm run e2e` writes the file again: only when the owner approved a change of words.
const WORDS = join("e2e", "text-baseline.json");
type Words = Awaited<ReturnType<typeof wordsOf>>;
const storedWords = (): Record<string, Record<string, Words>> => (existsSync(WORDS) ? JSON.parse(readFileSync(WORDS, "utf8")) : {});

async function sameWords(page: Page, info: TestInfo, state: string) {
  const found = await wordsOf(page);
  if (process.env.UPDATE_TEXT_BASELINE === "1") {
    const all = storedWords();
    all[info.project.name] = { ...all[info.project.name], [state]: found };
    writeFileSync(WORDS, `${JSON.stringify(all, null, 1)}\n`);
    return;
  }
  const before = storedWords()[info.project.name]?.[state];
  expect(before, `no stored words for ${info.project.name} ${state}`).toBeDefined();
  expect(found, `the words of ${info.project.name} ${state} changed`).toEqual(before);
}

// The accessibility scan. The page is not styled yet, so today's counts of serious and critical findings (elements) are stored in
// e2e/axe-baseline.json and a test fails only when a count goes UP. `UPDATE_AXE_BASELINE=1 npm run e2e` writes the file again.
const BASELINE = join("e2e", "axe-baseline.json");
type Counts = Record<string, Record<string, { serious: number; critical: number }>>;
const stored = (): Counts => (existsSync(BASELINE) ? (JSON.parse(readFileSync(BASELINE, "utf8")) as Counts) : {});

export async function scan(page: Page, info: TestInfo, state: string) {
  const result = await new AxeBuilder({ page }).analyze();
  const bad = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const count = (impact: string) => bad.filter((v) => v.impact === impact).reduce((n, v) => n + v.nodes.length, 0);
  const found = { serious: count("serious"), critical: count("critical") };
  console.log(`axe | ${info.project.name} | ${state} | serious ${found.serious} | critical ${found.critical} | ${bad.map((v) => `${v.id} x${v.nodes.length}`).join(", ") || "-"}`);
  if (process.env.UPDATE_AXE_BASELINE === "1") {
    const all = stored();
    all[info.project.name] = { ...all[info.project.name], [state]: found };
    writeFileSync(BASELINE, `${JSON.stringify(all, null, 2)}\n`);
    return;
  }
  const limit = stored()[info.project.name]?.[state];
  expect(limit, `no stored accessibility count for ${info.project.name} ${state}`).toBeDefined();
  expect(found.serious, `serious findings went up in ${state}`).toBeLessThanOrEqual(limit!.serious);
  expect(found.critical, `critical findings went up in ${state}`).toBeLessThanOrEqual(limit!.critical);
}

// The NAMES of everything the page keeps in the browser. Values are never read.
export async function storageNames(page: Page, context: BrowserContext) {
  const inPage = await page.evaluate(async () => ({
    localStorage: Object.keys(window.localStorage),
    sessionStorage: Object.keys(window.sessionStorage),
    indexedDB: (await window.indexedDB.databases()).map((d) => d.name ?? ""),
  }));
  return { ...inPage, cookies: (await context.cookies()).map((c) => c.name) };
}
