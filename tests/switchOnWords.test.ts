import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as PA from "@/lib/privacy/messagesAfter";
import * as AW from "@/lib/v2/afterCheckWording";
import * as ATS from "@/lib/v2/ats/wording";
import { buildDemoInterview } from "@/lib/v2/interview/demo/build";
import * as IW from "@/lib/v2/interview/wording";
import { INTERVIEW_INSTRUCTIONS } from "@/lib/v2/interview/plan";
import { GAP_INSTRUCTIONS } from "@/lib/v2/market/gap";
import * as SW from "@/lib/v2/market/sayWording";
import * as MW from "@/lib/v2/market/wording";

// CR-103: docs/SWITCH-ON-WORDS.md is what the reviewer approves before GAPS_ENABLED, INTERVIEW_ENABLED and ATS_ENABLED go on. This test keeps it and the code together: a sentence a visitor can read with one
// of the three switches on, and that is still DRAFT, must be in the file; the two instructions must be the ones whose hashes the file names; the numbers run S1, S2, ... without a gap; and the Market view's own words
// stay out. The list of constants below is written by hand from what app/v2/AfterCheck.tsx, PlanView, InterviewView, the file check page and app/privacy/v2/page.tsx render.

const doc = readFileSync("docs/SWITCH-ON-WORDS.md", "utf8");
const escaped = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
// a whole table cell, so that a short sentence is not found inside a longer one (the button's words are also inside a privacy sentence)
const has = (s: string) => doc.includes(`| ${escaped(s)} |`);
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 10);

describe("CR-103: the words of the three switches", () => {
  it("SW1: the sentences shown under a result by advice and by interview prep that are still DRAFT are in the file", () => {
    const wanted = [
      AW.AFTER_GAPS_TITLE,
      AW.AFTER_NOT_SAVED,
      MW.MARKET_GAP_SENDS,
      MW.MARKET_GAP_BUTTON,
      MW.MARKET_GAP_BUSY,
      MW.MARKET_NO_GAPS,
      MW.MARKET_ADVICE_LABEL,
      MW.MARKET_PARTLY,
      MW.MARKET_MISSING,
      MW.MARKET_CLOSEST,
      MW.MARKET_NO_CLOSEST,
      MW.MARKET_PROJECT("1"),
      MW.MARKET_PROJECT("2").replace("2 weeks", "1 week"),
      MW.MARKET_SAY,
      MW.MARKET_YEARS_ONLY,
      MW.MARKET_YEARS_SOME,
      MW.MARKET_LEFT_OUT(2),
      MW.MARKET_NOT_ANSWERED,
      SW.SAY_CV("the CV line"),
      SW.SAY_NOT_YET("…"),
      SW.SAY_PLAN("…"),
      SW.SAY_NO_LENGTH,
      IW.INTERVIEW_CUT_OFF,
      IW.INTERVIEW_TOO_COSTLY,
      AW.GAP_DAILY_CAP_REACHED,
      AW.GAP_INVALID,
      AW.REQUIREMENTS_TOO_MANY,
    ];
    expect(wanted.filter((s) => !has(s))).toEqual([]);
  });

  it("SW2: every sentence of the CV file check that has no number or name in it is in the file, and so is the link", () => {
    expect(strings(ATS).filter((s) => !has(s))).toEqual([]);
    expect(has(ATS.ATS_TITLE)).toBe(true);
  });

  it("SW3: every privacy sentence that one of the three switches adds is in the file", () => {
    const wanted = [PA.AFTER_AS_H, PA.AFTER_AS1, PA.AFTER_AS2, PA.AFTER_AS3, PA.AFTER_AS4, PA.AFTER_AS6, PA.AFTER_AS7, PA.AFTER_AT1, PA.AFTER_AT2];
    expect(wanted.filter((s) => !has(s))).toEqual([]);
  });

  it("SW4: every hint of the interview example page is in the file", async () => {
    const { ads } = await buildDemoInterview();
    const hints = ads.flatMap((a) => a.prep.items.flatMap((q) => q.outline.map((l) => l.say).filter((s): s is string => !!s)));
    expect(hints.length).toBeGreaterThan(0);
    expect(hints.filter((s) => !has(s))).toEqual([]);
  });

  it("SW5: the two instructions are in the file whole, with the hashes the file names", () => {
    expect(hash(GAP_INSTRUCTIONS)).toBe("773bc0cd3a");
    expect(hash(INTERVIEW_INSTRUCTIONS)).toBe("d748a5f7ec"); // CR-107: the hash of the DRAFT instruction with the coaching phrase (was 2a7cc0affc)
    expect(doc).toContain(GAP_INSTRUCTIONS);
    expect(doc).toContain(INTERVIEW_INSTRUCTIONS);
    expect(doc).toContain("`773bc0cd3a`");
    expect(doc).toContain("`d748a5f7ec`");
  });

  it("SW6: the numbers run S1, S2, ... with none missing and none twice", () => {
    const found = [...doc.matchAll(/^\| S(\d+) \|/gm), ...doc.matchAll(/^\*\*S(\d+)\./gm)].map((m) => Number(m[1])).sort((a, b) => a - b);
    expect(found.length).toBeGreaterThan(100);
    expect(found).toEqual(found.map((_, i) => i + 1));
  });

  it("SW7: the Market view's own words are not in the file, and the file names the three switches", () => {
    for (const s of [MW.MARKET_GROUP_BUTTON, MW.MARKET_GROUP_SENDS, MW.MARKET_SKILLS_TITLE, MW.MARKET_FITS_TITLE, MW.MARKET_OPENERS_TITLE, MW.MARKET_ADD, MW.MARKET_CLEAR]) expect(has(s), s).toBe(false);
    for (const name of ["GAPS_ENABLED", "INTERVIEW_ENABLED", "ATS_ENABLED"]) expect(doc).toContain(name);
    expect(doc).not.toMatch(/MARKET_ENABLED=/);
  });
  it("SW8: the guide's list of numbers to approve for each switch is exactly the rows of the words file that name that switch", () => {
    const guide = readFileSync("docs/SWITCH-ON.md", "utf8");
    const where = new Map<number, string>();
    for (const line of doc.split("\n")) {
      const cells = line.split(" | ");
      const m = /^\| S(\d+)$/.exec(cells[0]);
      if (m && cells.length >= 4) where.set(Number(m[1]), cells[2]);
    }
    for (const m of doc.matchAll(/^\*\*S(\d+)\. .*?\((\w+_ENABLED)\)/gm)) where.set(Number(m[1]), m[2]);
    expect(where.size).toBeGreaterThan(100);
    const expand = (list: string) =>
      [...list.matchAll(/S(\d+)(?: to S(\d+))?/g)].flatMap((m) => {
        const a = Number(m[1]);
        return Array.from({ length: Number(m[2] ?? m[1]) - a + 1 }, (_, i) => a + i);
      });
    for (const name of ["ATS_ENABLED", "INTERVIEW_ENABLED", "GAPS_ENABLED"]) {
      const row = guide.split("\n").find((l) => l.startsWith("|") && l.includes(`\`${name}\``) && l.includes(" S"));
      expect(row, name).toBeDefined();
      const listed = expand(row!.split("|")[5]).sort((a, b) => a - b);
      const named = [...where].filter(([, w]) => w.includes(name)).map(([n]) => n).sort((a, b) => a - b);
      expect(listed, name).toEqual(named);
    }
  });
});
