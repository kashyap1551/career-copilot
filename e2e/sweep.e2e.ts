import type { Browser, Page, TestInfo } from "@playwright/test";
import { NEED_CODE_MESSAGE, USE_CODE_LABEL, ACCESS_LABEL } from "../lib/ai/accessMessages";
import { LINK_BLOCKED, LINK_READ_BUTTON, LINK_TEXT_READ } from "../lib/joblink/messages";
import { TOP_DEMO } from "../lib/shell/wording";
import * as L from "../lib/v2/live/wording";
import { V2_BACK } from "../lib/v2/wording";
import { LIVE_AD, LIVE_CV, liveReport } from "./v2liveMaterial";
import { expect, FakeApi, Guard, test } from "./support";

// CR-74 C: the dead-click sweep (the owner's rule: a click must show its result where the visitor is looking). Every state a visitor can reach is opened, every visible, enabled control in it is clicked from a
// fresh browser, and the click passes only if one of these happens: the address changes; a new tab or the file chooser opens; a dialog, side panel or labelled region appears; focus moves to a heading, region or
// dialog; the words inside the viewport change; or the control's own tick or pressed state changes. A change below the fold does not count. The same walk measures every hit area (at least 40 by 40 px).
// Skipped: links that leave the site, downloads, and controls marked data-qa-skip="{reason}". The AI and every /api call is a stand-in. It runs with the switch on (playwright.v2live.config.ts).

type State = { name: string; open: (page: Page, api: FakeApi, guard: Guard) => Promise<unknown>; within?: string; only?: RegExp; skipOn?: "desktop" | "phone" };

const toAd = async (page: Page, ad = LIVE_AD) => {
  await page.goto("/");
  await settled(page);
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill(ad);
};
const toResult = async (page: Page, api: FakeApi) => {
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await toAd(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
};
const toAccess = async (page: Page, api: FakeApi, guard: Guard) => {
  guard.expectStatus(401, 1);
  api.answer("/api/v2/check", () => ({ status: 401, json: { error: NEED_CODE_MESSAGE } }));
  await toAd(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByLabel(ACCESS_LABEL)).toBeVisible();
};
// the page's code has arrived: a click before that does nothing and says nothing about the page
const settled = (page: Page) => page.waitForLoadState("networkidle");
const at = (path: string) => async (page: Page) => {
  await page.goto(path);
  await settled(page);
};

const STATES: State[] = [
  { name: "front page", open: at("/") },
  { name: "front page, CV typed", open: async (page) => (await at("/")(page), page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV)), only: new RegExp(L.LIVE_NEXT_AD) },
  { name: "the job ad step", open: (page) => toAd(page), within: "#job" },
  { name: "the job ad step with a link", open: async (page, api) => (api.answer("/api/link", () => ({ json: { text: LIVE_AD, via: "page" } })), toAd(page, "https://careers.example.org/jobs/line-cook")), within: "#job", only: /Read this link/ },
  { name: "asking for the access code", open: toAccess, within: "#job .callout" },
  { name: "with an access code kept", open: async (page, api, guard) => (await toAccess(page, api, guard), await page.getByLabel(ACCESS_LABEL).fill("invented-code-for-the-test"), page.getByRole("button", { name: USE_CODE_LABEL }).click()), within: "#job .callout" },
  { name: "the result", open: toResult },
  { name: "the result, menu open", open: async (page, api) => (await toResult(page, api), page.getByRole("button", { name: L.LIVE_MENU, exact: true }).click()), within: "dialog.side-drawer", skipOn: "desktop" },
  { name: "delete everything, asked", open: async (page) => (await at("/")(page), page.getByRole("button", { name: "Delete everything saved on this device" }).click()), only: /delete everything|^Cancel/i },
  { name: "demo", open: at("/demo") },
  ...Array.from({ length: 10 }, (_, i): State => ({ name: `demo ad ${i + 1}`, open: at(`/demo?ad=${i + 1}`), within: ".demo-result" })),
  // CR-141: the plan's own buttons, after a check and in the demo (Print opens the browser's window, which the page cannot show: it is marked skipped, and PL-1 presses it)
  { name: "the plan", open: async (page, api) => (await toResult(page, api), page.getByTestId("open-plan").click()), within: "[data-testid=cv-plan]" },
  { name: "the demo's plan", open: async (page) => (await at("/demo?ad=4")(page), page.getByTestId("open-plan").click()), within: "[data-testid=cv-plan]" },
  { name: "privacy", open: at("/privacy") },
  { name: "plans", open: at("/plans") },
  { name: "applications", open: at("/applications") },
  { name: "demo applications", open: at("/demo/applications") },
];

type Control = { i: number; label: string; tag: string; width: number; height: number; skip: string | null };

// every visible, enabled control, in page order, each marked with its number; an open modal dialog hides everything else
const controls = (page: Page, within: string | undefined) =>
  page.evaluate(
    ([scope]) => {
      const NATIVE = 'button, a[href], summary, select, input[type=checkbox], input[type=radio], label[for="cv-file"], [role=button], [role=tab], [role=link]';
      const modal = document.querySelector("dialog:modal");
      const root = modal ?? (scope ? document.querySelector(scope) : document.body);
      if (!root) return [];
      const seen = (el: Element) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 1 && el.getBoundingClientRect().height > 1;
      const looksClickable = (el: Element) =>
        getComputedStyle(el).cursor === "pointer" && el.parentElement !== null && getComputedStyle(el.parentElement).cursor !== "pointer" && !el.closest(NATIVE) && !el.querySelector(NATIVE) && !el.closest("label");
      const found = [...root.querySelectorAll("*")].filter((el) => (el.matches(NATIVE) || looksClickable(el)) && seen(el) && !el.matches(":disabled, [aria-disabled=true]"));
      return found.map((el, i) => {
        el.setAttribute("data-qa-i", String(i));
        const box = (el.matches("input") ? (el.closest("label") ?? el) : el).getBoundingClientRect();
        const label = (el.getAttribute("aria-label") || (el.matches("input") ? el.closest("label")?.textContent : el.textContent) || el.tagName).replace(/\s+/g, " ").trim().slice(0, 60);
        let skip = el.getAttribute("data-qa-skip");
        if (el instanceof HTMLAnchorElement) {
          if (el.protocol !== "http:" && el.protocol !== "https:") skip = `leads outside the site (${el.protocol})`;
          else if (el.origin !== window.location.origin) skip = "leads to another site";
          else if (el.hasAttribute("download")) skip = "a download";
        }
        return { i, label, tag: el.tagName.toLowerCase(), width: Math.round(box.width), height: Math.round(box.height), skip };
      });
    },
    [within ?? null],
  );

// what the visitor can see right now
const sight = (page: Page, i: number) =>
  page.evaluate((n) => {
    const words: string[] = [];
    const visible = (el: Element, r: DOMRect) => {
      if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || r.width <= 1 || r.height <= 1) return false;
      // its middle is well inside the screen: a word half over the edge is not read, and must not flicker in and out
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      if (x < 0 || x >= window.innerWidth || y < 8 || y > window.innerHeight - 8) return false;
      const top = document.elementFromPoint(x, y);
      return !top || el.contains(top) || top.contains(el);
    };
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const text = node.textContent!.trim();
      if (!text) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      if ([...range.getClientRects()].some((r) => visible(node.parentElement!, r))) words.push(text);
    }
    for (const box of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("textarea, input:not([type=checkbox]):not([type=file])")) if (visible(box, box.getBoundingClientRect())) words.push(`box:${box.value}`);
    const places = [...document.querySelectorAll("dialog[open], [role=dialog], details[open], [role=region][aria-label], section[aria-label], section[aria-labelledby]")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return el.checkVisibility({ visibilityProperty: true }) && r.top < window.innerHeight - 40 && r.bottom > 40;
      })
      .map((el) => el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.tagName);
    const active = document.activeElement;
    const box = active?.getBoundingClientRect();
    const heading = active && box && box.top < window.innerHeight - 8 && box.bottom > 8 && active.matches("h1, h2, h3, h4, [role=region], section, dialog, [role=dialog]") ? `${active.tagName}:${(active.textContent ?? "").slice(0, 40)}` : "";
    const target = document.querySelector(`[data-qa-i="${n}"]`);
    const own = target ? `${(target as HTMLInputElement).checked ?? ""}|${target.getAttribute("aria-pressed") ?? ""}` : "";
    return { words: words.join("\n"), places, heading, own, all: document.body.innerHTML.length };
  }, i);

async function fresh(browser: Browser, info: TestInfo) {
  const { viewport, hasTouch, isMobile, baseURL, colorScheme } = info.project.use;
  const context = await browser.newContext({ viewport, hasTouch, isMobile, baseURL, colorScheme, reducedMotion: "reduce" });
  const api = new FakeApi();
  const guard = new Guard();
  context.on("page", (p) => guard.watch(p));
  await context.route("**/api/**", (route) => api.handle(route));
  const page = await context.newPage();
  const done = async () => {
    await context.close();
    expect(guard.problems(), "console errors and page errors").toEqual([]);
    expect(api.unanswered, "every /api call is answered by the test").toEqual([]);
  };
  return { context, page, api, guard, done };
}

// SWEEP_WHY=1 prints which words came or went: for finding out why a click passed
const changed = (a: string, b: string) => {
  const count = (text: string) => text.split("\n").reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map<string, number>());
  const was = count(a);
  const is = count(b);
  return [...new Set([...was.keys(), ...is.keys()])]
    .filter((w) => was.get(w) !== is.get(w))
    .map((w) => `${w}: ${was.get(w) ?? 0} to ${is.get(w) ?? 0}`)
    .join(" / ")
    .slice(0, 300) || `order only, at line ${a.split("\n").findIndex((w, i) => w !== b.split("\n")[i])}`;
};

// one click, from a fresh browser: what it did, or null for nothing a visitor can see
async function click(browser: Browser, info: TestInfo, state: State, control: Control) {
  const { context, page, api, guard, done } = await fresh(browser, info);
  await state.open(page, api, guard);
  const again = await controls(page, state.within);
  expect(again[control.i]?.label, `${state.name}: the same control on a fresh page`).toBe(control.label);
  const target = page.locator(`[data-qa-i="${control.i}"]`);
  await target.evaluate((el) => el.scrollIntoView({ block: "center" }));
  // clicked where it is drawn, so that nothing scrolls the page on the click's behalf; and the mouse is put there BEFORE the page is looked at, so that a hover (or the end of one) does not pass for the click's work
  const spot = await target.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return { x, y, free: top !== null && (el.contains(top) || top.contains(el)) };
  });
  expect(spot.free, `${state.name}: "${control.label}" is not covered by something else`).toBe(true);
  await page.mouse.move(spot.x, spot.y);
  // the page has to be still first, or a late redraw would pass for the click's own work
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
      else if (after.words !== before.words) result = `the words in view change${process.env.SWEEP_WHY === "1" ? ` [${changed(before.words, after.words)}]` : ""}`;
      else if (after.own !== before.own) result = "its own tick or pressed state changes";
    }
  }
  const missed = result ? null : after.all !== before.all ? "only out of view" : "nothing";
  await done();
  return { result, missed };
}

for (const state of STATES) {
  test(`SW: ${state.name}: every control shows its result, and is at least 40 by 40 px`, async ({ browser }, info) => {
    test.skip(info.project.name.endsWith("-dark"), "the sweep runs once at each screen size");
    test.skip(state.skipOn === info.project.name, "this state is not there at this size");
    test.setTimeout(240_000);
    const first = await fresh(browser, info);
    await state.open(first.page, first.api, first.guard);
    const all = (await controls(first.page, state.within)).filter((c) => !state.only || state.only.test(c.label));
    await first.done();
    expect(all.length, "the state has controls").toBeGreaterThan(0);
    const dead: string[] = [];
    const small: string[] = [];
    const size = `${info.project.use.viewport!.width}x${info.project.use.viewport!.height}`;
    for (const control of all) {
      const who = `${state.name} | "${control.label}" | ${size}`;
      if (control.width < 40 || control.height < 40) small.push(`${who} | ${control.width}x${control.height}`);
      if (control.skip) {
        console.log(`sweep | ${who} | skipped | ${control.skip}`);
        continue;
      }
      const { result, missed } = await click(browser, info, state, control);
      console.log(`sweep | ${who} | ${result ?? `DEAD: ${missed}`}`);
      if (!result) dead.push(`${who} | ${missed}`);
    }
    expect.soft(dead, "clicks that show nothing").toEqual([]);
    expect.soft(small, "hit areas under 40 by 40 px").toEqual([]);
  });
}

// CR-74 F: every control has a focus ring a keyboard visitor can see
for (const state of STATES.filter((s) => ["front page", "the job ad step", "the result", "demo", "privacy", "applications"].includes(s.name))) {
  test(`SW-focus: ${state.name}: Tab shows where it is`, async ({ page, api, guard }, info) => {
    test.skip(info.project.name !== "desktop", "a keyboard is a computer's");
    await state.open(page, api, guard);
    const unseen: string[] = [];
    for (let n = 0; n < 60; n++) {
      await page.keyboard.press("Tab");
      const lost = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const ring = (x: Element | null) => {
          if (!x) return false;
          const s = getComputedStyle(x);
          return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none";
        };
        // the hidden file box and a tick box show their ring on their label
        return ring(el) || ring(el.closest("label")) || ring(el.nextElementSibling?.matches("label") ? el.nextElementSibling : null) ? null : (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 50);
      });
      if (lost !== null) unseen.push(lost);
    }
    expect([...new Set(unseen)], "controls with no visible focus").toEqual([]);
  });
}

// CR-74 D: the click-path audit's findings (docs/rounds/CR-74-report.md, CLICK-PATH-n). Each starts with the button at the BOTTOM of the screen, as a visitor who has just scrolled to it has it.
const press = async (page: Page, name: string) => {
  const button = page.getByRole("button", { name, exact: true });
  await button.evaluate((el) => el.scrollIntoView({ block: "end" }));
  await button.click();
};
const ticked = async (page: Page) => {
  await toAd(page);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
};
const once = (info: TestInfo) => test.skip(info.project.name.endsWith("-dark"), "once at each screen size");
const LINK = "https://careers.example.org/jobs/line-cook";
const WHOLE = { ratio: 0.99 }; // all of it, give or take a fraction of a pixel at the edge

test("CP-1: a check that is refused says so where the visitor is looking", async ({ page, api, guard }, info) => {
  once(info);
  guard.expectStatus(429, 2);
  api.answer("/api/v2/check", () => ({ status: 429, json: { error: L.DAILY_CAP_REACHED } }));
  await ticked(page);
  await press(page, L.LIVE_CHECK);
  const said = page.getByRole("alert").filter({ hasText: L.DAILY_CAP_REACHED });
  await expect(said).toBeInViewport(WHOLE);
  await press(page, L.LIVE_CHECK); // and the second time too
  await expect(said).toBeInViewport(WHOLE);
});

test("CP-2: being asked for the access code is seen, with its box", async ({ page, api, guard }, info) => {
  once(info);
  guard.expectStatus(401, 1);
  api.answer("/api/v2/check", () => ({ status: 401, json: { error: "x" } }));
  await ticked(page);
  await press(page, L.LIVE_CHECK);
  await expect(page.getByRole("alert").filter({ hasText: NEED_CODE_MESSAGE })).toBeInViewport(WHOLE);
  await expect(page.getByLabel(ACCESS_LABEL)).toBeInViewport(WHOLE);
});

test("CP-3: a link that cannot be read says so where the visitor is looking", async ({ page, api, guard }, info) => {
  once(info);
  guard.expectStatus(422, 1);
  api.answer("/api/link", () => ({ status: 422, json: { error: LINK_BLOCKED } }));
  await toAd(page, LINK);
  await press(page, LINK_READ_BUTTON);
  await expect(page.getByRole("alert").filter({ hasText: LINK_BLOCKED })).toBeInViewport(WHOLE);
});

test("CP-4: a link read that answers late does not write over what was typed meanwhile", async ({ page }, info) => {
  once(info);
  let answer = () => {};
  const waited = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/link", async (route) => {
    await waited;
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ text: LIVE_AD, via: "page" }) });
  });
  await toAd(page, LINK);
  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await page.getByLabel(L.LIVE_AD_LABEL).fill("The ad I pasted myself while waiting.");
  const arrived = page.waitForResponse("**/api/link");
  answer();
  await arrived;
  await page.waitForTimeout(300);
  await expect(page.getByLabel(L.LIVE_AD_LABEL)).toHaveValue("The ad I pasted myself while waiting.");
  await expect(page.getByText(LINK_TEXT_READ)).toHaveCount(0);
});

test("CP-5: 'Check another ad' leaves no note about the link read before", async ({ page, api }, info) => {
  once(info);
  const report = await liveReport();
  api.answer("/api/link", () => ({ json: { text: LIVE_AD, via: "page" } }));
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await toAd(page, LINK);
  await page.getByRole("button", { name: LINK_READ_BUTTON, exact: true }).click();
  await expect(page.getByText(LINK_TEXT_READ)).toBeVisible();
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await page.getByRole("button", { name: L.LIVE_AGAIN }).click();
  await expect(page.getByLabel(L.LIVE_AD_LABEL)).toHaveValue("");
  await expect(page.getByText(LINK_TEXT_READ)).toHaveCount(0);
});

test("CP-6: each step of the way to a result shows its own heading, with a long CV", async ({ page, api }, info) => {
  once(info);
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  await at("/")(page);
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(Array.from({ length: 60 }, (_, i) => `Invented line ${i + 1} of a long CV`).join("\n"));
  await press(page, L.LIVE_NEXT_AD);
  await expect(page.getByRole("heading", { name: "The job ad" })).toBeInViewport(WHOLE);
  await press(page, V2_BACK);
  await expect(page.getByRole("heading", { name: "Your CV", exact: true })).toBeInViewport(WHOLE);
  await press(page, L.LIVE_NEXT_AD);
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await press(page, L.LIVE_CHECK);
  await expect(page.locator("#verdict-headline")).toBeInViewport(WHOLE);
  await expect(page.getByTestId("verdict-level")).toBeInViewport(WHOLE);
});

// CR-74 G: time to the first meaningful result, from the front page. Counted: clicks (a paste or a typed word is not a click, and is said apart) and seconds on the page. The AI is a stand-in, so the seconds of the
// real check are the page's own; a real check adds the AI's time (SET-2's timings: 20 to 150 seconds), which no test here can measure.
test("TV-1: from the front page to the first result: the demo, and the check of the visitor's own CV", async ({ page, api }, info) => {
  once(info);
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  const phone = info.project.name === "phone";
  const out: string[] = [];

  // 1. the demo: "Try the demo", then (on a phone) the tap on an ad; on a computer the first result is there on arrival
  let clicks = 0;
  const started = Date.now();
  await page.goto("/");
  await page.getByRole("link", { name: TOP_DEMO, exact: true }).first().click();
  clicks += 1;
  if (phone) {
    await page.locator(".demo-row").first().click();
    clicks += 1;
  }
  await expect(page.locator("#verdict-headline")).toBeInViewport(WHOLE);
  const demoSeconds = (Date.now() - started) / 1000;
  out.push(`time-to-first-value | ${info.project.name} | the demo | ${clicks} clicks | ${demoSeconds.toFixed(1)} s`);
  expect(clicks).toBeLessThanOrEqual(2);

  // 2. the visitor's own CV: paste the CV, "Next: the job ad", paste the ad, tick, "Check my fit" (the result is the stand-in's)
  clicks = 0;
  const began = Date.now();
  await page.goto("/");
  await settled(page);
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  clicks += 1;
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  clicks += 1;
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  clicks += 1;
  await expect(page.locator("#verdict-headline")).toBeInViewport(WHOLE);
  const ownSeconds = (Date.now() - began) / 1000;
  out.push(`time-to-first-value | ${info.project.name} | own CV, 2 pastes | ${clicks} clicks | ${ownSeconds.toFixed(1)} s, AI stood in for`);
  expect(clicks).toBeLessThanOrEqual(3);
  for (const line of out) console.log(line);
});
