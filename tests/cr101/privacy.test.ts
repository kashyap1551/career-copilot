import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import PrivacyOn from "@/app/privacy/v2/page";
import { AFTER_SOURCES } from "@/lib/privacy/facts";
import * as A from "@/lib/privacy/messagesAfter";
import * as M from "@/lib/privacy/messagesMarket";

// CR-101: the privacy page says what advice for the gaps, interview prep under one ad and the CV file check send and keep, each only when its own switch is on, with or without the Market view.
// Written before the page. The sentences are copied from docs/market/WORDS-TO-APPROVE.md (section "CR-101") and docs/ats/WORDS-TO-APPROVE.md (section 2); they are DRAFT, not approved. By hand: the section
// "Advice and interview questions under a result" shows when GAPS or INTERVIEW is on and the Market view is off (with it on, the Market view's own sentences say it) (AS3, AS4 and the logging sentence always; AS1 and AS6 with GAPS; AS2 and AS7 with INTERVIEW); the CV file check's
// section when ATS is on; both stand before "The limits of a check". The Market view's own section and its two replacements follow MARKET_ENABLED alone, as in CR-94.

const WORDS: Record<string, string> = {
  ASH: "Advice and interview questions under a result",
  AS1: "“Get advice for the gaps”, under a result, sends your CV lines and up to 8 must-haves you do not fully meet from that ad to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5). Our server checks the CV lines again and refuses them if it still finds an email address, a phone number or a web link. The requirement lines come from the ad and are not cleaned.",
  AS2: "“Prepare for the interview”, under a result, sends your CV lines, the ad's title and up to 8 of its requirements to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5). Our server checks the CV lines again and refuses them if it still finds an email address, a phone number or a web link. The title and the requirement lines come from the ad and are not cleaned.",
  AS3: "Each of these requests asks OpenRouter for no data collection and for Zero Data Retention. If an answer comes back in the wrong form, our server asks once more, with the same text and the first answer.",
  AS4: "The advice and the questions are shown on that page only. They are not saved, not in this browser and not on our server. Closing or reloading the page removes them.",
  AS6: "Each running copy of our server answers at most 60 requests for advice a day, so the site as a whole can answer more.",
  AS7: "Each running copy of our server answers at most 40 interview prep requests a day.",
  AT1: "CV file check",
  AT2: "A PDF you choose on the CV file check page is read in your browser, on your device. The file and the text in it are not sent to our server or to an AI, and they are not saved. Closing or reloading the page removes them.",
};
const BEFORE = "The limits of a check";
const NAMES = ["MARKET_ENABLED", "GAPS_ENABLED", "INTERVIEW_ENABLED", "ATS_ENABLED"] as const;

const textOf = (): string[] =>
  renderToStaticMarkup(createElement(PrivacyOn))
    .replace(/<\/(h1|h2|p|li|a)>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&")
    .split("\n")
    .filter(Boolean);

function page(...on: (typeof NAMES)[number][]): string[] {
  vi.stubEnv("V2_ENABLED", "true");
  for (const name of NAMES) vi.stubEnv(name, on.includes(name) ? "true" : "");
  return textOf();
}
afterEach(() => vi.unstubAllEnvs());

// what the new sections add to the page of the same Market-view setting, standing before "The limits of a check"
function expected(on: (typeof NAMES)[number][]): string[] {
  const base = page(...on.filter((n) => n === "MARKET_ENABLED" || (n === "INTERVIEW_ENABLED" && on.includes("MARKET_ENABLED"))));
  const gaps = on.includes("GAPS_ENABLED");
  const interview = on.includes("INTERVIEW_ENABLED");
  const add: string[] = [];
  if (!on.includes("MARKET_ENABLED") && (gaps || interview)) add.push(WORDS.ASH, ...(gaps ? [WORDS.AS1] : []), ...(interview ? [WORDS.AS2] : []), WORDS.AS3, WORDS.AS4, M.MARKET_PM5, ...(gaps ? [WORDS.AS6] : []), ...(interview ? [WORDS.AS7] : []));
  if (on.includes("ATS_ENABLED")) add.push(WORDS.AT1, WORDS.AT2);
  const at = base.indexOf(BEFORE);
  return [...base.slice(0, at), ...add, ...base.slice(at)];
}

describe("CR-101: the privacy page and the four switches", () => {
  it("PV1: nothing new with every one of them off", () => {
    const off = page();
    for (const [id, sentence] of Object.entries(WORDS)) expect(off.includes(sentence), id).toBe(false);
  });
  it("PV2: all 16 combinations say what their switches say and nothing else", () => {
    for (let bits = 0; bits < 16; bits++) {
      const on = NAMES.filter((_, i) => bits & (1 << i));
      expect(page(...on), on.join("+") || "none").toEqual(expected([...on]));
    }
  });
  it("PV3: GAPS alone: advice only; INTERVIEW alone: questions only; ATS alone: the file check only", () => {
    const gaps = page("GAPS_ENABLED");
    expect([gaps.includes(WORDS.AS1), gaps.includes(WORDS.AS2), gaps.includes(WORDS.AT2)]).toEqual([true, false, false]);
    const interview = page("INTERVIEW_ENABLED");
    expect([interview.includes(WORDS.AS1), interview.includes(WORDS.AS2), interview.includes(WORDS.AT2), interview.includes(M.MARKET_PI1)]).toEqual([false, true, false, false]);
    const ats = page("ATS_ENABLED");
    expect([ats.includes(WORDS.AS1), ats.includes(WORDS.AS2), ats.includes(WORDS.AT2), ats.includes(WORDS.ASH)]).toEqual([false, false, true, false]);
  });
  it("PV4: the file check says its file is not sent anywhere, and the advice sections say what is sent", () => {
    expect(WORDS.AT2).toContain("not sent to our server or to an AI");
    expect(WORDS.AS1).toContain("to our server, and from there to OpenRouter");
    expect(WORDS.AS2).toContain("to our server, and from there to OpenRouter");
    expect(WORDS.AS4).toContain("not saved");
  });
  it("PV5: the constants are those words, each has a source with a date, every file named is there, and the words are marked approved (by the reviewer, 2026-12-15, CR-103)", () => {
    expect(Object.values(WORDS)).toEqual([A.AFTER_AS_H, A.AFTER_AS1, A.AFTER_AS2, A.AFTER_AS3, A.AFTER_AS4, A.AFTER_AS6, A.AFTER_AS7, A.AFTER_AT1, A.AFTER_AT2]);
    expect(A.AFTER_PRIVACY_APPROVED).toBe(true);
    expect([...new Set(AFTER_SOURCES.flatMap((s) => s.sentences))].sort()).toEqual(["AS1", "AS2", "AS3", "AS4", "AS6", "AS7", "AT2"]);
    for (const s of AFTER_SOURCES) {
      expect(s.date, s.source).toMatch(/^2026-\d{2}-\d{2}$/);
      for (const file of s.source.split(", ")) expect(existsSync(file), file).toBe(true);
    }
  });
  it("PV6: no legal claim in the new words", () => {
    for (const [id, sentence] of Object.entries(WORDS)) expect(/GDPR|DSGVO|compliant|compliance|lawful|certified|guarantee|legally|secure|consent/i.test(sentence), id).toBe(false);
  });
});
