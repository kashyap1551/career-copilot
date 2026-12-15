import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import PrivacyOn from "@/app/privacy/v2/page";
import { MARKET_SOURCES } from "@/lib/privacy/facts";
import { CLAIM_C9 } from "@/lib/privacy/messages";
import * as M from "@/lib/privacy/messagesMarket";
import { V2_P6 } from "@/lib/privacy/messagesV2";

// CR-94: the privacy page says what the Market view and interview prep send and keep, and only when their switch is on. Written before the page. The sentences are copied from
// docs/market/WORDS-TO-APPROVE.md (section 3) and docs/interview/WORDS-TO-APPROVE.md (section 4); a change to one needs approval again. The page with both switches off is held whole by
// tests/v2live/privacyPage.test.ts.

const WORDS: Record<string, string> = {
  PH: "Market view",
  PM1: "If you press “Add to Market view” on a result, that ad's title, company and requirements, what the check found for each, and your CV lines are saved in this browser (localStorage). Market view also keeps the advice you ask for and your notes there. None of it is saved on our server.",
  PM2: "“Group the skills” sends the requirement lines of all the ads saved in this browser (the must-haves and nice-to-haves, not the conditions), to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5), to say what each line is about and to put the skills into groups. It sends them again each time you press it. “Add to Market view” sends nothing. Your CV is not sent for this.",
  PM3: "“Get advice for the gaps” sends your CV lines and up to 8 must-haves you do not fully meet the same way. Our server checks the CV lines again and refuses them if it still finds an email address, a phone number or a web link. The requirement lines come from the ad and are not cleaned.",
  PM4: "Both requests ask OpenRouter for no data collection and for Zero Data Retention. If an answer comes back in the wrong form, our server asks once more, with the same text and the first answer.",
  PM5: "Each time, our server logs one short line: which step it was, which model, which version of our instructions, whether it worked and any error number, how many tokens were sent and received, an estimated cost and how long it took. It never holds your CV, the ad, a name, a quote, your access code or your IP address.",
  PM6: "Each running copy of our server answers at most 60 Market view requests a day, so the site as a whole can answer more.",
  PI1: "“Prepare for the interview” sends your CV lines, the ad's title and up to 8 of its requirements to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5). Our server checks the CV lines again and refuses them if it still finds an email address, a phone number or a web link. The title and the requirement lines come from the ad and are not cleaned. The request asks OpenRouter for no data collection and for Zero Data Retention. If an answer comes back in the wrong form, our server asks once more, with the same text and the first answer.",
  PI2: "The questions are kept in your browser with the ad, and go when you remove the ad or clear Market view. None of it is saved on our server.",
  PI3: "Each time, our server logs the same one short line as for Market view. Each running copy answers at most 40 interview prep requests a day.",
  R1: "Our server code keeps nothing from a check: no database, no file, no cache. The result is shown on the screen and is not saved, unless you press “Add to Market view”.",
  R2: "'Delete everything saved on this device' removes your saved profile, all your saved ads and your Market view from this browser, and forgets the access code and the tick kept in this tab. It does not delete anything held by the AI service or the hosting service.",
};
const MARKET = ["PH", "PM1", "PM2", "PM3", "PM4", "PM5", "PM6"];
const INTERVIEW = ["PI1", "PI2", "PI3"];
const BEFORE = "The limits of a check"; // the Market view's section stands before this heading

const textOf = (): string[] =>
  renderToStaticMarkup(createElement(PrivacyOn))
    .replace(/<\/(h1|h2|p|li|a)>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&")
    .split("\n")
    .filter(Boolean);

function page(env: { V2_ENABLED?: string; MARKET_ENABLED?: string; INTERVIEW_ENABLED?: string }): string[] {
  for (const name of ["V2_ENABLED", "MARKET_ENABLED", "INTERVIEW_ENABLED"] as const) vi.stubEnv(name, env[name] ?? "");
  return textOf();
}
afterEach(() => vi.unstubAllEnvs());

// the page with nothing new switched on, and what switching on does to it: two sentences are replaced and a section goes in
function expected(extra: string[]): string[] {
  const off = page({ V2_ENABLED: "true" }).map((l) => (l === V2_P6 ? WORDS.R1 : l === CLAIM_C9 ? WORDS.R2 : l));
  const at = off.indexOf(BEFORE);
  return [...off.slice(0, at), ...extra.map((id) => WORDS[id]), ...off.slice(at)];
}

describe("CR-94: the privacy page and the two switches", () => {
  it("MP1: both off: none of the new sentences, and the two old ones as they are", () => {
    const off = page({ V2_ENABLED: "true" });
    for (const [id, sentence] of Object.entries(WORDS)) expect(off.includes(sentence), id).toBe(false);
    expect([off.includes(V2_P6), off.includes(CLAIM_C9), off.includes(BEFORE)]).toEqual([true, true, true]);
  });
  it("MP2: the Market view on: its section and the two replacements, and nothing of interview prep", () => {
    const want = expected(MARKET);
    expect(page({ V2_ENABLED: "true", MARKET_ENABLED: "true" })).toEqual(want);
  });
  it("MP3: interview prep on too: its three sentences end the section", () => {
    const want = expected([...MARKET, ...INTERVIEW]);
    expect(page({ V2_ENABLED: "true", MARKET_ENABLED: "true", INTERVIEW_ENABLED: "true" })).toEqual(want);
  });
  // CR-101 (changed with the owner's round: interview prep and the gap plans no longer need the Market view): the Market view's three interview sentences still need the Market view; what the
  // other switches say alone is held by tests/cr101/privacy.test.ts
  it("MP4: interview prep without the Market view says none of the Market view's sentences about it", () => {
    const alone = page({ V2_ENABLED: "true", INTERVIEW_ENABLED: "true" });
    for (const id of [...MARKET, ...INTERVIEW].filter((id) => id !== "PM5")) expect(alone.includes(WORDS[id]), id).toBe(false); // PM5, the log line, is said again under the new section
    expect(page({ MARKET_ENABLED: "true", INTERVIEW_ENABLED: "true" })).toEqual(page({ V2_ENABLED: "true" })); // without V2_ENABLED nothing is on
  });
  it("MP5: the constants are those words, each has a source with a date, and every file named is there", () => {
    expect([M.MARKET_PH, M.MARKET_PM1, M.MARKET_PM2, M.MARKET_PM3, M.MARKET_PM4, M.MARKET_PM5, M.MARKET_PM6, M.MARKET_PI1, M.MARKET_PI2, M.MARKET_PI3, M.MARKET_R1, M.MARKET_R2]).toEqual(Object.values(WORDS));
    expect(M.MARKET_PRIVACY_APPROVED_ON).toBe("2026-12-14");
    expect([...new Set(MARKET_SOURCES.flatMap((s) => s.sentences))].sort()).toEqual(Object.keys(WORDS).filter((k) => k !== "PH").sort());
    for (const s of MARKET_SOURCES) {
      expect(s.date, s.source).toMatch(/^2026-\d{2}-\d{2}$/);
      for (const file of s.source.split(", ")) expect(existsSync(file), file).toBe(true);
    }
  });
  it("MP6: no legal claim in the new words", () => {
    for (const [id, sentence] of Object.entries(WORDS)) expect(/GDPR|DSGVO|compliant|compliance|lawful|certified|guarantee|legally|secure|consent/i.test(sentence), id).toBe(false);
  });
});
