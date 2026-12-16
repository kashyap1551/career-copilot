import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { AFTER_AS1, AFTER_AS2, AFTER_AS6, AFTER_AS7, AFTER_AS_H, AFTER_AT1, AFTER_AT2 } from "../lib/privacy/messagesAfter";
import { MARKET_PH } from "../lib/privacy/messagesMarket";
import { ATS_TITLE } from "../lib/v2/ats/wording";
import { INTERVIEW_DEMO_NOTE, INTERVIEW_TITLE } from "../lib/v2/interview/wording";
import { record, type Severity } from "./findings";
import { LIVE_URL, LOCAL_URL } from "./targets";

// CR-104: the live check of the three switches that work on one checked ad (ATS_ENABLED, INTERVIEW_ENABLED, GAPS_ENABLED), read only, for the reviewer to run once the switches are set in Vercel:
//
//     ATS_ENABLED=true INTERVIEW_ENABLED=true GAPS_ENABLED=true npm run smoke:live
//
// The same words in front of the command do two things: the local build the live site is compared with is built with those switches on (playwright.live.config.ts hands the shell's variables on), and this file
// reads them as what the live site must show. A switch that is not named is expected OFF. With none named it checks that every one of these pages answers "not found" and the Market view's two pages do too, which is
// the check CR-103 did by hand. Nothing here writes to the live site: every request that is not a read, and every call to the site's own /api, is aborted (as in live.smoke.ts), so no access code is used, no file is
// chosen and no AI call can be made. What the three features say AFTER a check (the tick, the buttons, the advice, the questions) needs a real check with the access code and costs a few cents, so it is not here;
// SWITCH-ON.md lists it for the owner by hand. Adapted from live.smoke.ts (the helpers are copied so that file stays as it was).
// Every check is one line of evidence in screenshots/cr-76/verdict.txt. "block": the site must not ship if it fails. "fix": it can ship, and this is to be fixed.

const isOn = (name: string) => process.env[name]?.trim().toLowerCase() === "true";
const WANT = { ats: isOn("ATS_ENABLED"), interview: isOn("INTERVIEW_ENABLED"), gaps: isOn("GAPS_ENABLED") };
const NOT_FOUND = "This page could not be found";
const squeeze = (s: string) => s.replace(/\s+/g, " ").trim();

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

/** What a page did while it was open: the site's own requests that failed, console errors, and every request that was not let through. */
function watch(page: Page) {
  const own: string[] = [];
  const blocked: string[] = [];
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const from = m.location().url;
    if (from && !from.startsWith(LIVE_URL) && !from.startsWith(LOCAL_URL)) return;
    errors.push(m.text().replace(/\s+/g, " ").slice(0, 160));
  });
  page.on("pageerror", (e) => errors.push(`page: ${e.message.slice(0, 160)}`));
  page.on("response", (r) => {
    // a page that says "not found" may answer 200 (it has started to load when it decides); only a failure of anything else counts
    if (r.url().startsWith(LIVE_URL) && r.status() >= 400 && r.request().resourceType() !== "document") own.push(`${r.status()} ${new URL(r.url()).pathname}`);
  });
  const ready = page.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.url().startsWith(LIVE_URL) && (!["GET", "HEAD"].includes(request.method()) || url.pathname.startsWith("/api/"))) {
      blocked.push(`${request.method()} ${url.pathname}`);
      return route.abort();
    }
    return route.continue();
  });
  return { own, blocked, errors, ready };
}

const wordsOf = async (page: Page) => ((await page.locator("body").innerText()) as string).split("\n").map(squeeze).filter(Boolean);
const settled = (page: Page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect!.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));

/** A page of the site: opened, and whether it says "not found". */
async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle");
  const text = squeeze(await page.locator("body").innerText());
  return { text, notFound: text.includes(NOT_FOUND) };
}

test("live: the three switches (each on or off as named in the command), and the Market view off", async ({ page, context }, info) => {
  const c = checks(info);
  const seen = watch(page);
  await seen.ready;
  const word = (on: boolean) => (on ? "on" : "off");

  // 1. the Market view: never on
  for (const path of ["/v2/market", "/v2/market/demo"]) {
    await c.run(`${path}: still not found (the Market view stays off)`, "block", async () => {
      const got = await open(page, path);
      expect(got.notFound, `${path} says "not found"`).toBe(true);
      return "says not found";
    });
  }

  // 2. the CV file check: its page, only with ATS_ENABLED
  await c.run(`/v2/ats: ${word(WANT.ats)}`, "block", async () => {
    const got = await open(page, "/v2/ats");
    expect(got.notFound, WANT.ats ? "the page says 'not found' though ATS_ENABLED is named" : "the page is shown though ATS_ENABLED is not named").toBe(!WANT.ats);
    if (!WANT.ats) return "says not found, as expected";
    await expect(page.getByRole("heading", { level: 1, name: ATS_TITLE })).toBeVisible();
    return `heading “${ATS_TITLE}” is there`;
  });

  // 3. interview prep: its example page, only with INTERVIEW_ENABLED
  await c.run(`/v2/interview/demo: ${word(WANT.interview)}`, "block", async () => {
    const got = await open(page, "/v2/interview/demo");
    expect(got.notFound, WANT.interview ? "the page says 'not found' though INTERVIEW_ENABLED is named" : "the page is shown though INTERVIEW_ENABLED is not named").toBe(!WANT.interview);
    if (!WANT.interview) return "says not found, as expected";
    await expect(page.getByRole("heading", { level: 1, name: INTERVIEW_TITLE })).toBeVisible();
    expect(got.text, "the note that no AI is used").toContain(INTERVIEW_DEMO_NOTE);
    await expect(page.locator('[data-testid="interview-questions"]')).toHaveCount(3);
    await expect(page.locator('[data-testid="interview-questions"] > li')).toHaveCount(24);
    return "3 invented ads, 24 questions, the demo note";
  });

  // 4. the privacy page: each switch adds its own sentences, and the Market view none
  await c.run(`/privacy: the sections of the three switches are ${word(WANT.gaps || WANT.interview)} / ${word(WANT.ats)} as named, and each sentence only with its switch`, "block", async () => {
    const got = await open(page, "/privacy");
    expect(got.notFound, "the privacy page").toBe(false);
    const shows = (sentence: string) => got.text.includes(squeeze(sentence));
    const headings = await page.getByRole("heading", { level: 2 }).allTextContents();
    expect(headings.map(squeeze).includes(AFTER_AS_H), `the section “${AFTER_AS_H}”`).toBe(WANT.gaps || WANT.interview);
    expect(headings.map(squeeze).includes(AFTER_AT1), `the section “${AFTER_AT1}”`).toBe(WANT.ats);
    expect(shows(AFTER_AS1), "the advice sentence AS1").toBe(WANT.gaps);
    expect(shows(AFTER_AS6), "the advice limit AS6").toBe(WANT.gaps);
    expect(shows(AFTER_AS2), "the interview sentence AS2").toBe(WANT.interview);
    expect(shows(AFTER_AS7), "the interview limit AS7").toBe(WANT.interview);
    expect(shows(AFTER_AT2), "the file check sentence AT2").toBe(WANT.ats);
    expect(headings.map(squeeze).includes(MARKET_PH), "a “Market view” section").toBe(false);
    return `gaps ${word(WANT.gaps)}, interview ${word(WANT.interview)}, file check ${word(WANT.ats)}; no Market view section`;
  });

  // 5. the words of the pages that are on are the local build's (which was built with the same switches)
  for (const [path, on] of [["/v2/ats", WANT.ats], ["/v2/interview/demo", WANT.interview], ["/v2/market", false]] as const) {
    await c.run(`${path}: the visible words are the local build's`, "fix", async () => {
      await open(page, path);
      const local = await context.newPage();
      await local.goto(`${LOCAL_URL}${path}`, { waitUntil: "load" });
      await local.waitForLoadState("networkidle");
      const [live, build] = [await wordsOf(page), await wordsOf(local)];
      await local.close();
      for (let i = 0; i < Math.max(live.length, build.length); i++) expect(live[i], `line ${i + 1} (${on ? "on" : "off"})`).toBe(build[i]);
      return `${live.length} lines, identical`;
    });
  }

  // 6. the pages that are on: accessible and without a console error
  for (const [path, on] of [["/v2/ats", WANT.ats], ["/v2/interview/demo", WANT.interview]] as const) {
    if (!on) continue;
    await c.run(`${path}: no console error, no failed request of the site's own, axe`, "fix", async () => {
      seen.errors.length = 0;
      seen.own.length = 0;
      await open(page, path);
      await settled(page);
      expect(seen.errors, "console errors").toEqual([]);
      expect(seen.own, "the site's own requests that failed").toEqual([]);
      const { violations } = await new AxeBuilder({ page }).analyze();
      const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${v.id} (${v.nodes.length})`), "serious or critical violations").toEqual([]);
      return `${violations.length} findings, none serious or critical`;
    });
  }

  await c.run("switches: nothing was sent", "block", async () => (seen.blocked.length === 0 ? "no request was refused" : `the page tried ${seen.blocked.join(", ")} (refused here)`));
  c.finish();
});
