import type { Page } from "@playwright/test";

// CR-79: the probe of the dead-click sweep (e2e/sweep.e2e.ts, CR-74 C), copied word for word so that the live walk (scripts/liveWalk.ts) judges a click the way the browser tests do: which controls are on the
// screen, and what a visitor can see before and after. Not part of `npm run verify`.

export type Control = { i: number; label: string; tag: string; width: number; height: number; skip: string | null };

// every visible, enabled control, in page order, each marked with its number; an open modal dialog hides everything else
export const controls = (page: Page, within: string | undefined) =>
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
export const sight = (page: Page, i: number) =>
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

