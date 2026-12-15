import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INTERVIEW_TOO_COSTLY } from "@/lib/v2/interview/wording";
import * as W from "@/lib/v2/market/wording";

// CR-97: the Market view's sentences in plain words, and a number never stands without its noun. Every expected sentence is typed here by hand. The list in docs/market/WORDS-TO-APPROVE.md and the code
// say the same.

describe("CR-97 W: a number has its noun", () => {
  it("W1: how many ads ask for a skill", () => {
    expect(W.MARKET_ASKED(5, 8, 3, 2)).toBe("5 of 8 ads (3 as a must-have, 2 as a nice-to-have)");
    expect(W.MARKET_ASKED(1, 1, 1, 0)).toBe("1 of 1 ad (1 as a must-have, 0 as a nice-to-have)");
  });
  it("W2: in how many of them it is met", () => {
    expect(W.MARKET_MET(2, 5, 1, 1)).toBe("in 2 of 5 ads, partly in 1, can’t tell in 1");
    expect(W.MARKET_MET(0, 1, 0, 0)).toBe("in 0 of 1 ad");
  });
  it("W3: the must-haves of one ad", () => {
    expect(W.MARKET_MUSTS(3, 4, 4)).toBe("3 of 4 must-haves met");
    expect(W.MARKET_MUSTS(1, 1, 1)).toBe("1 of 1 must-have met");
    expect(W.MARKET_MUSTS(3, 4, 5)).toBe("3 of 4 must-haves met, 1 could not be judged");
  });
  it("W4: never 0 of 0", () => {
    expect(W.MARKET_MUSTS(0, 0, 3)).toBe("no must-have could be judged");
    expect(W.MARKET_MUSTS(0, 0, 0)).toBe("no must-haves in this ad");
  });
  it("W5: the skills that lift the most ads", () => {
    expect(W.MARKET_OPENS(2)).toBe("would make 2 more ads a good fit");
    expect(W.MARKET_OPENS(1)).toBe("would make 1 more ad a good fit");
  });
});

describe("CR-97 S: the rewritten sentences", () => {
  it.each([
    [W.MARKET_UNREADABLE, "Your saved Market view cannot be read. Clear it to start again."],
    [W.MARKET_NOT_SAVED, "Your browser did not save it. This can happen in private browsing or when storage is full."],
    [W.MARKET_LEGEND, "Grey bar: ads that ask for the skill, darker for a must-have. Green bar: ads where you meet it, lighter for partly."],
    [W.MARKET_OPENERS_TITLE, "Skills that would make the most ads a good fit"],
    [W.MARKET_OPENERS_NOTE, "This counts ads that are not a Good or Strong fit now, but would be if you met the skill."],
    [W.MARKET_NO_OPENERS, "No single skill would make another ad a good fit."],
    [W.MARKET_NO_TITLE, "Untitled job ad"],
    [W.MARKET_GAP_SENDS, "Getting advice sends the AI your CV lines and the must-haves you do not fully meet."],
    [W.MARKET_ADVICE_LABEL, "Advice, written by AI. Code removes parts that seem to claim experience your CV does not show, but it can miss some. Read it before you repeat it."],
    [W.MARKET_ADD_SENDS, "Compare this ad with others. Adding it sends nothing: the result and your CV lines are saved only in this browser."], // CR-100: adding no longer asks the AI
    [W.MARKET_OTHER_CV, "Market view holds ads checked with another CV. Clear Market view first."],
    [W.MARKET_FULL, "Market view is full at 30 ads. Remove one first."],
    [W.MARKET_ADVICE_DEMO, "Advice written by hand for this demo, not by AI."],
    [W.MARKET_YEARS_SOME, "A project cannot add years, but it can show the kind of work. Be open about how long you have worked."],
    [INTERVIEW_TOO_COSTLY, "This ad and CV are too long for interview prep, so nothing was sent."],
  ])("%j", (said, expected) => expect(said).toBe(expected));
});

describe("CR-97 L: the list to approve says what the code says", () => {
  const list = readFileSync("docs/market/WORDS-TO-APPROVE.md", "utf8");
  // a sentence made from numbers: the example the list shows
  const made: Record<string, string> = {
    MARKET_INTRO: W.MARKET_INTRO(8),
    MARKET_ASKED: W.MARKET_ASKED(5, 8, 3, 2),
    MARKET_MET: W.MARKET_MET(2, 5, 1, 1),
    MARKET_MUSTS: W.MARKET_MUSTS(3, 4, 5),
    MARKET_OPENS: W.MARKET_OPENS(2),
    MARKET_PROJECT: W.MARKET_PROJECT("1"),
    MARKET_LEFT_OUT: W.MARKET_LEFT_OUT(2),
    MARKET_GROUP_WAITING: W.MARKET_GROUP_WAITING(3),
    MARKET_GROUP_DONE: W.MARKET_GROUP_DONE(8, 12),
    MARKET_GROUP_LEFT_OUT: W.MARKET_GROUP_LEFT_OUT({ twice: 1, left: 2, unnamed: 1 })!,
    MARKET_GROUP_IGNORED: W.MARKET_GROUP_IGNORED(2),
    MARKET_LINES_SHOW: W.MARKET_LINES_SHOW(3), // CR-102
    MARKET_MOVE_LABEL: W.MARKET_MOVE_LABEL("Knows SQL"),
  };
  it("L1: every sentence of the screen is on it", () => {
    const said = Object.entries(W).map(([name, value]) => [name, typeof value === "function" ? made[name] : value]);
    expect(said.filter(([, sentence]) => sentence === undefined || !list.includes(sentence as string))).toEqual([]);
  });
  it("L2: the two interview sentences that are still DRAFT", () => {
    expect(readFileSync("docs/interview/WORDS-TO-APPROVE.md", "utf8")).toContain(INTERVIEW_TOO_COSTLY);
  });
});
