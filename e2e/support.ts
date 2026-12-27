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
      // CR-139: the site's content policy forbids code made from text. A page whose own code asks for it (eval, new Function) is refused, also when the code
      // catches the refusal, and Firefox then writes an error. Every browser test hears the refusal and fails on it, in every browser.
      await context.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (e) => {
          if (e.blockedURI === "eval") console.error(`the page's own code asked for eval or new Function (${e.sourceFile}:${e.lineNumber})`);
        });
      });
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

// ST-8: a dark project shares the stored words and accessibility counts of its screen size; only a light project writes them.
const sizeOf = (info: TestInfo) => info.project.name.replace(/-dark$/, "");
const writes = (info: TestInfo, name: string) => process.env[name] === "1" && sizeOf(info) === info.project.name;

export async function snap(page: Page, info: TestInfo, name: string) {
  const dir = join("e2e", "screenshots", info.project.name);
  mkdirSync(dir, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0)); // ST-8: or the bar that stays at the top is drawn across the middle of the picture
  await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true });
  await sameWords(page, info, name);
  await goodLayout(page, name);
}

// ST-1: the layout rules, at every screenshot. No sideways scroll; text in boxes and fields at least 16px (the CV box is 14px monospace, as asked);
// on the phone every tick box has a touch area at least 44px high (its label). ST-6b: no text anywhere below 13px; paragraphs of fine print (14px)
// have loose lines (1.55); a button looks pale exactly when it is disabled. ST-7a (the owner): text fills its box (halfEmptyText below); the cards
// are 44rem wide, so a line stays about 95 characters (more than 110 fails).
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
        .filter((p) => p.longest > 110)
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
  expect(await halfEmptyText(page), `text that does not fill its box in ${state}`).toEqual([]);
}

// ST-7a: a box never holds a half-empty text column. Every block of text that WRAPS (two or more lines) inside a card (or a callout that stands on
// its own) must reach at least 90% of the way across the card's inner width. What stands beside it on the right (a button in a row) counts as
// reached; what stands on its LEFT (a tick box, the status chip's column, a list mark) is not held against it.
// How many drawn lines a set of boxes makes: boxes that overlap up and down by more than half the smaller one are on one line.
const COUNT_LINES = `(rects) => {
  const lines = [];
  for (const r of [...rects].sort((a, b) => a.top - b.top)) {
    const line = lines.find((l) => Math.min(l.bottom, r.bottom) - Math.max(l.top, r.top) > Math.min(l.bottom - l.top, r.height) / 2);
    if (line) { line.top = Math.min(line.top, r.top); line.bottom = Math.max(line.bottom, r.bottom); line.count++; }
    else lines.push({ top: r.top, bottom: r.bottom, count: 1 });
  }
  return lines;
}`;

// CR-67b: `more` names boxes beside ".card" to hold to the same rule (it only ever adds boxes).
export function halfEmptyText(page: Page, more = "") {
  return page.evaluate(([source, boxes]) => {
    const countLines = new Function(`return ${source}`)() as (rects: DOMRect[]) => { count: number }[];
    const px = (el: Element, name: string) => parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0;
    const isInline = (el: Element) => getComputedStyle(el).display === "inline";
    const blockOf = (node: Node) => {
      let el = node.parentElement!;
      while (isInline(el) && el.parentElement) el = el.parentElement;
      return el;
    };
    // the drawn lines of each block's own text
    const lines = new Map<Element, DOMRect[]>();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (node.textContent!.trim() === "" || node.parentElement!.closest("button, .chip, svg, select, textarea, script, style")) continue;
      const block = blockOf(node);
      if (!block.checkVisibility()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width === 0) continue;
        if (!lines.has(block)) lines.set(block, []);
        lines.get(block)!.push(r);
      }
    }
    const out: string[] = [];
    for (const [block, rects] of lines) {
      const box = block.parentElement?.closest(boxes) ?? block.closest(boxes) ?? block.closest(".callout");
      if (!box || countLines(rects).length < 2) continue;
      const b = box.getBoundingClientRect();
      const left = b.left + px(box, "border-left-width") + px(box, "padding-left");
      const inner = b.right - px(box, "border-right-width") - px(box, "padding-right") - left;
      let right = block.getBoundingClientRect().right;
      for (let node: Element = block; node !== box && node.parentElement; node = node.parentElement) {
        const own = node.getBoundingClientRect();
        for (const other of node.parentElement.children) {
          if (other === node || !other.checkVisibility()) continue;
          const r = other.getBoundingClientRect();
          if (r.left >= right - 1 && r.top < own.bottom && r.bottom > own.top) right = Math.max(right, r.right);
        }
      }
      const reach = (right - left) / inner;
      if (reach < 0.9) out.push(`${Math.round(reach * 100)}%: ${(block.textContent ?? "").trim().slice(0, 40)}`);
    }
    return out;
  }, [COUNT_LINES, [".card", more].filter(Boolean).join(", ")]);
}

// The longest drawn line of running text on the page, in characters.
export function longestLine(page: Page) {
  return page.evaluate((source) => {
    const countLines = new Function(`return ${source}`)() as (rects: DOMRect[]) => { count: number }[];
    let longest = 0;
    for (const el of document.querySelectorAll("p, li, .detail")) {
      if (!el.checkVisibility()) continue;
      const rects: DOMRect[] = [];
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        for (let i = 0; i < node.textContent!.length; i++) {
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getClientRects()[0];
          if (rect) rects.push(rect);
        }
      }
      longest = Math.max(longest, ...countLines(rects).map((l) => l.count), 0);
    }
    return longest;
  }, COUNT_LINES);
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
  if (writes(info, "UPDATE_TEXT_BASELINE")) {
    const all = storedWords();
    all[info.project.name] = { ...all[info.project.name], [state]: found };
    writeFileSync(WORDS, `${JSON.stringify(all, null, 1)}\n`);
    return;
  }
  const before = storedWords()[sizeOf(info)]?.[state];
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
  if (writes(info, "UPDATE_AXE_BASELINE")) {
    const all = stored();
    all[info.project.name] = { ...all[info.project.name], [state]: found };
    writeFileSync(BASELINE, `${JSON.stringify(all, null, 2)}\n`);
    return;
  }
  const limit = stored()[sizeOf(info)]?.[state];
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
