import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Page, TestInfo } from "@playwright/test";
import { AFTER_GAPS_TITLE } from "../lib/v2/afterCheckWording";
import * as A from "../lib/v2/ats/wording";
import * as W from "../lib/v2/interview/wording";
import * as L from "../lib/v2/live/wording";
import * as M from "../lib/v2/market/wording";
import { expect, test } from "./support";
import { LIVE_AD, LIVE_CV, LIVE_LINES, liveReport } from "./v2liveMaterial";

// CR-108: a first-time job seeker's walk, with the three switches that need nothing else on. It takes pictures (private/cr108-walk/<view>/, git-ignored) and measures what a look cannot say (a page wider than
// the screen, a control under 44 px, small text, an accessibility finding of any weight) into private/cr108-walk/<view>/measures.jsonl. It only asserts that the walk can be walked: no console error, no /api call
// the test has no answer for, no Market view. Every /api call is answered here with an invented, saved answer: no paid call. The CV and the ad are invented.

type Sent = { title?: string | null; lines: string[]; targets: { id: string; status: string; quote: string }[] };

const dir = (info: TestInfo) => `private/cr108-walk/${info.project.name}`;

async function shot(page: Page, info: TestInfo, name: string) {
  mkdirSync(dir(info), { recursive: true });
  await page.screenshot({ path: `${dir(info)}/${name}.png`, fullPage: true });
  const axe = (await new AxeBuilder({ page }).analyze()).violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
  const m = await page.evaluate(() => {
    const seen = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const label = (el: Element) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 50);
    const small = [...document.querySelectorAll("a, button, summary, input:not([type=hidden]), select, textarea, [role=button]")]
      .filter(seen)
      .map((el) => ({ el, r: (el.matches("input[type=checkbox], input[type=radio]") ? (el.closest("label") ?? el) : el).getBoundingClientRect() }))
      .filter(({ r }) => r.height < 44 || r.width < 44)
      .map(({ el, r }) => `${el.tagName.toLowerCase()} "${label(el)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    const tiny = new Set<string>();
    for (const el of document.querySelectorAll("body *")) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim() !== "") || !seen(el)) continue;
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 13) tiny.add(`${px}px "${(el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40)}"`);
    }
    return { overflowX: document.documentElement.scrollWidth - window.innerWidth, smallTargets: small, tinyText: [...tiny].slice(0, 8), height: document.documentElement.scrollHeight, title: document.title, h1: [...document.querySelectorAll("h1")].map((h) => h.textContent) };
  });
  appendFileSync(`${dir(info)}/measures.jsonl`, `${JSON.stringify({ shot: name, url: new URL(page.url()).pathname, axe, ...m })}\n`);
}

test("WALK: home, CV, ad, result, advice, interview prep, CV file check, privacy", async ({ page, api }, info) => {
  mkdirSync(dir(info), { recursive: true });
  writeFileSync(`${dir(info)}/measures.jsonl`, "");
  const report = await liveReport();
  api.answer("/api/v2/check", () => ({ json: { report } }));
  api.answer("/api/v2/market/gap", (call) => ({
    json: {
      rejected: 0,
      items: (call.body as unknown as Sent).targets.map((t, i) => ({
        ...t,
        answered: true,
        closest: i === 0 ? null : { id: "L2", text: LIVE_LINES[1] },
        say: ["I have not yet done this."],
        project: { title: "A small invented project", steps: ["Do one thing.", "Write down what you did."], weeks: "2" },
        leftOut: [],
      })),
    },
  }));
  api.answer("/api/v2/interview", (call) => {
    const { targets } = call.body as unknown as Sent;
    return {
      json: {
        asked: 8,
        dropped: 5,
        rejected: 0,
        items: targets.slice(0, 3).map((t, i) => ({
          id: `Q${i + 1}`,
          requirement: t.id,
          kind: t.status === "met" ? "strength" : "gap",
          status: t.status,
          quote: t.quote,
          summary: "invented",
          question: i === 0 ? "How would you describe this work?" : "Tell us about a time you worked with others.",
          outline: [{ id: "L1", text: LIVE_LINES[0], say: "Say what it was for" }],
        })),
      },
    };
  });

  // 1 home
  await page.goto("/");
  await expect(page.getByRole("heading", { name: L.LIVE_HERO_TITLE, level: 1 })).toBeVisible();
  await shot(page, info, "01-home");

  // 2 the CV step
  await page.goto("/v2");
  await shot(page, info, "02-cv-empty");
  await page.getByLabel("Your CV text (what was read from the file, or paste it here)").fill(LIVE_CV);
  await shot(page, info, "02b-cv-filled");

  // 3 the ad step, first without the tick
  await page.getByRole("button", { name: L.LIVE_NEXT_AD }).click();
  await shot(page, info, "03-ad-empty");
  await page.getByLabel(L.LIVE_AD_LABEL).fill(LIVE_AD);
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await shot(page, info, "03b-ad-no-tick");
  await page.getByRole("checkbox", { name: L.LIVE_TICK }).check();
  await shot(page, info, "03c-ad-ticked");

  // 4 the result
  await page.getByRole("button", { name: L.LIVE_CHECK }).click();
  await expect(page.getByTestId("verdict-level")).toBeVisible();
  await shot(page, info, "04-result");

  // 5 advice for the gaps
  await expect(page.getByRole("heading", { name: AFTER_GAPS_TITLE, level: 2 })).toBeVisible();
  await shot(page, info, "05-advice-before");
  await page.getByRole("button", { name: M.MARKET_GAP_BUTTON }).click();
  await expect(page.getByText(M.MARKET_ADVICE_LABEL)).toBeVisible();
  await shot(page, info, "05b-advice");

  // 6 interview prep
  await page.getByRole("button", { name: W.INTERVIEW_BUTTON }).click();
  await expect(page.getByText(W.INTERVIEW_LABEL)).toBeVisible();
  await shot(page, info, "06-interview");

  // 7 the CV file check, from the link under the result
  const opened = page.context().waitForEvent("page"); // since CR-108 (F1) the link opens a new tab; the walk goes on in it
  await page.getByRole("link", { name: A.ATS_TITLE }).first().click();
  page = await opened;
  await expect(page.getByRole("heading", { name: A.ATS_TITLE, level: 1 })).toBeVisible();
  await shot(page, info, "07-ats-empty");
  await page.getByLabel(A.ATS_CHOOSE).setInputFiles("fixtures/ats/good.pdf");
  await expect(page.getByText(A.ATS_COUNTS(7, 0, 0))).toBeVisible();
  await shot(page, info, "07b-ats-good");
  await page.getByLabel(A.ATS_CHOOSE).setInputFiles("fixtures/ats/two-columns.pdf");
  await expect(page.locator('li[data-check="order"]')).toContainText(/.+/);
  await shot(page, info, "07c-ats-faulty");

  // 8 the privacy page
  await page.goto("/privacy");
  await shot(page, info, "08-privacy");

  // the walk must not have used the Market view
  await expect(page.getByRole("link", { name: M.MARKET_SEE })).toHaveCount(0);
});
