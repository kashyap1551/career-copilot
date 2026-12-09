import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ResultView from "@/app/v2/ResultView";
import { looksLikeAd } from "@/lib/joblink/looksLikeAd";
import { seemsLikeJobAd } from "@/lib/v2/live/adWarning";
import * as L from "@/lib/v2/live/wording";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { AD_READ, AD_TEXT, CV_LINES, standIn, type Script } from "./standIns";

// CR-68 B1 and B2: a page that is not a job ad is said to be one, and a result with no must-haves says so in words. Every text is invented. Expected values are by hand, before the code was written.

const HELP_PAGE = [
  "How to reset your password",
  "For the best experience, use the newest version of the app. You will receive an email with a link. If you have not received it after a few minutes, check your spam folder, then ask again.",
  "Password requirements",
  "- At least 12 characters\n- One number\n- One symbol",
  "Our support team can help if you still cannot sign in. Your settings and your saved work stay as they were.",
].join("\n\n");

const SHORT_AD = "Barista wanted for a small café in Leipzig. You bring experience with espresso machines and a friendly manner. Part-time, mornings only.";
const HEADED_AD = "Delivery Planner\n\nWhat you will do\n\n- Plan the week's deliveries\n- Book the vans\n\nRequirements\n\n- Two years in an office\n- Spreadsheets";
const GERMAN_AD = "Wir suchen eine Aushilfe (m/w/d) für unsere Bäckerei in Leipzig. Du bringst Freude am Verkauf mit. Teilzeit, 20 Stunden pro Woche. Bewirb dich per E-Mail.";

describe("CR-68 B1: does the text look like a job ad", () => {
  it("LF1: the invented help page does not, though the link reader's own check let it through", () => {
    expect(looksLikeAd(HELP_PAGE)).toBe(true);
    expect(seemsLikeJobAd(HELP_PAGE)).toBe(false);
  });
  it("LF2: three invented ads do, the short one included; so does the ad the other tests use", () => {
    for (const ad of [SHORT_AD, HEADED_AD, GERMAN_AD, AD_TEXT]) expect(seemsLikeJobAd(ad), ad).toBe(true);
  });
  it("LF3: a few words are not an ad", () => {
    expect(seemsLikeJobAd("Barista wanted, part-time.")).toBe(false);
  });
  it("LF4: the warning's words (DRAFT)", () => {
    expect(L.LIVE_AD_WARNING).toBe("This doesn't look like a job ad. Check the text in the box before you run the check.");
  });
});

const report = async (script: Script = {}) => (await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate: standIn({ script }).generate, modelId: "m" })).report;
const page = async (script: Script = {}) => renderToStaticMarkup(createElement(ResultView, { report: await report(script), onAgain: () => {} }));
const text = (markup: string) => markup.replace(/<[^>]*>/g, "\n").replace(/&#x27;/g, "'");
const withRequirements = (requirements: unknown[]) => ({ ad: { ...AD_READ, requirements }, match: { results: [] } });

describe("CR-68 B2: no must-haves", () => {
  it("LF5: an ad that gave no requirements says so, with no 'Of 0' and no empty list", async () => {
    const out = await page(withRequirements([]));
    expect(text(out)).toContain(L.LIVE_NO_MUSTS);
    expect(text(out)).not.toContain("Of 0 must-have");
    expect(text(out)).not.toContain(L.LIVE_REQUIREMENTS_TITLE);
  });
  it("LF6: with only nice-to-haves, the sentence is there and the list still shows them", async () => {
    const out = await page(withRequirements([{ group: "nice", type: "tool", quote: "Excel and SQL", summary: "Excel", logistics: null }]));
    expect(text(out)).toContain(L.LIVE_NO_MUSTS);
    expect(text(out)).toContain(L.LIVE_REQUIREMENTS_TITLE);
  });
  it("LF7: with must-haves, the result is as before", async () => {
    const out = await page();
    expect(text(out)).not.toContain(L.LIVE_NO_MUSTS);
    expect(text(out)).toContain("You meet 2 of 4 must-have requirements"); // CR-81: the "Of 4 must-have requirements: ..." sentence is gone; the heading and the cards say it
    expect(text(out)).not.toContain("Of 4 must-have requirements");
  });
  it("LF8: the words (DRAFT)", () => {
    expect(L.LIVE_NO_MUSTS).toBe("No must-have requirements were found in this text, so there is nothing to count. Check that it is the job ad, with its requirements.");
  });
});

describe("CR-68 B3: an ad that is still too long says by how much", () => {
  it("LF9: the words (DRAFT)", () => {
    expect(L.LIVE_AD_OVER(1)).toBe("It is 1 character over.");
    expect(L.LIVE_AD_OVER(1_234)).toBe("It is 1,234 characters over.");
  });
});
