import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ResultNav from "@/app/v2/ResultNav";
import ResultView from "@/app/v2/ResultView";
import { cardCounts } from "@/lib/v2/live/cards";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import { liveReport, otherReport } from "../../e2e/v2liveMaterial";
import { words } from "./pageText";

// CR-65 B3 and B4: the result as in the app mockups. Every figure comes from the counts the code already makes (lib/v2/verdict.ts); nothing of the mockups without a feature is shown. Written BEFORE the
// components. WORKED BY HAND from tests/v2live/standIns.ts:
//   report A (liveReport):  must-haves R1 met, R2 missing (code: language level), R3 partly, R5 met (code: hours) -> met 2, partly 1, missing 1, of 4; "Long shot" (a language is missing)
//   report B (otherReport): the model says R1 and R3 missing and R3 is only "nice" -> must-haves R1 missing, R2 missing, R5 met -> met 1, partly 0, missing 2, of 3
// Every one of the four figures differs between A and B, so a typed number cannot pass both.

const draw = (report: LiveReport) => words(createElement(ResultView, { report, onAgain: () => {} })).split("\n");
const has = (lines: string[], ...wanted: string[]) => {
  const flat = lines.join(" ");
  for (const w of wanted) expect(flat, w).toContain(w);
};

describe("CR-65 B3: the figures", () => {
  it("RV1: the card counts are the verdict's own; missing is what was judged and is neither met nor partly", () => {
    expect(cardCounts({ level: "Good", judged: 9, mustTotal: 5, mustJudged: 3, mustMet: 1, mustPartly: 0, points: 2, blocker: false, qualities: 0 })).toEqual({ met: 1, partly: 0, missing: 2, total: 5 });
  });
  it("RV2: report A: 2 met, 1 partly, 1 missing, 2 of 4", async () => {
    const page = draw(await liveReport());
    has(page, "You meet 2 of 4 must-have requirements", "2/4", "Long shot", "2 met", "1 partly", "1 missing");
  });
  it("RV3: report B: 1 met, 0 partly, 2 missing, 1 of 3", async () => {
    const page = draw(await otherReport());
    has(page, "You meet 1 of 3 must-have requirements", "1/3", "1 met", "0 partly", "2 missing");
    expect(page.join(" ")).not.toMatch(/\b2\/4\b|\b2 met\b/);
  });
  // CR-70 B2: the round takes the zero cards away: with no must-have the page has its heading and its one sentence, and no card of any kind.
  it("RV4: with no must-have at all there is no claim of meeting any and no zero card, only the sentence", async () => {
    const a = await liveReport();
    const report = { ...a, verdict: { ...a.verdict, mustTotal: 0, mustJudged: 0, mustMet: 0, mustPartly: 0 } };
    const page = draw(report);
    has(page, L.LIVE_VERDICT_TITLE, L.LIVE_NO_MUSTS);
    expect(page.join(" ")).not.toContain("You meet");
    expect(page.join(" ")).not.toMatch(/0\/0|\b0 met\b|\b0 partly\b|\b0 missing\b|Must-haves met/);
    expect(renderToStaticMarkup(createElement(ResultView, { report, onAgain: () => {} }))).not.toContain("data-card");
  });
  it("RV5: each requirement keeps its CV line as proof, and the approved sentences stay", async () => {
    const report = await liveReport();
    has(draw(report), "L3:", "Built weekly sales reports in Excel and SQL", L.LIVE_CITED, L.LIVE_VERDICT_LINE(report.verdict), L.LIVE_BLOCKER, L.LIVE_DROPPED(1), L.LIVE_REQUIREMENTS_TITLE, L.LIVE_QUALITIES_TITLE, L.LIVE_AGAIN);
  });
});

describe("CR-65 B3: the sidebar", () => {
  const html = renderToStaticMarkup(createElement(ResultNav, { onNew: () => {} }));
  it("RV6: a new check, your fit (the current place) and privacy in a new tab, with the proof card", () => {
    for (const w of ["New check", "Your fit", "Privacy", "Proof, not a score", "The CV lines shown with a match are your own, word for word."]) expect(html, w).toContain(w);
    expect(html).toMatch(/aria-current="page"[^>]*>(<[^>]*>)*Your fit/);
    expect(html).toMatch(/<a[^>]*target="_blank"[^>]*href="\/privacy"|<a[^>]*href="\/privacy"[^>]*target="_blank"|target="_blank"[^>]*href="\/privacy"/);
  });
});

describe("CR-65 B4: what the mockups show with nothing behind it is not shown", () => {
  it("RV7: no past checks, saved CV page, search, avatar, download, advice, account section or access code button", async () => {
    const page = createElement("div", null, createElement(ResultNav, { onNew: () => {} }), createElement(ResultView, { report: await liveReport(), onAgain: () => {} }));
    const all = words(page);
    expect(all).not.toMatch(/Past checks|past checks|Your CV page|Search|Notifications|Download|Before you apply|Show all|Account\b|Enter access code|example report/);
    expect(all.split("\n")).not.toContain("Your CV"); // "Your CV lines" is the proof's own label
    expect(renderToStaticMarkup(page)).not.toContain('type="search"');
  });
});

describe("CR-65: the new words (DRAFT), exactly", () => {
  it("RV8: the words", () => {
    expect([L.LIVE_HERO_TITLE, L.LIVE_HERO_LINE, L.LIVE_HEADLINE(1, 1), L.LIVE_HEADLINE(7, 11), L.LIVE_CHECKED_LINE, L.LIVE_FIT_LABEL]).toEqual([
      "See how well you fit a job before you apply",
      "Add your CV and paste a job ad. You see where you stand, requirement by requirement, with lines from your own CV as proof.",
      "You meet 1 of 1 must-have requirement",
      "You meet 7 of 11 must-have requirements",
      "Checked against your CV, line by line.",
      "Must-haves met",
    ]);
    expect([L.LIVE_CARD_WORD, L.LIVE_CARD_NOTE]).toEqual([
      { met: "met", partly: "partly", missing: "missing" },
      { met: "Must-haves you meet", partly: "Must-haves you meet in part", missing: "Must-haves you do not meet" },
    ]);
    expect([L.LIVE_NAV_NAME, L.LIVE_NAV_NEW, L.LIVE_NAV_FIT, L.LIVE_PROOF_TITLE, L.LIVE_PROOF_LINE, L.LIVE_MENU, L.LIVE_MENU_CLOSE]).toEqual([
      "Main", "New check", "Your fit", "Proof, not a score", "The CV lines shown with a match are your own, word for word.", "Menu", "Close menu",
    ]);
  });
});
