import { describe, expect, it } from "vitest";
import type { CheckedRequirement, CheckedResult } from "@/lib/v2/check";
import { parseAdKey, parsePairKey } from "@/lib/v2/keys";
import { bars, baseline, levelTable, mapKeyToRead, scoreAd, scorePair, type PairScore } from "@/lib/v2/score";
import { levelDistance } from "@/lib/v2/verdict";

// CR-44 part E: the scoring against the key, worked out by hand on one small invented case.
//
// THE KEY (ad t-1): r1 must tool "strong Excel"; r2 must language "fluent German"; r3 nice tool "SAP"; r4 task "place orders with suppliers";
//  r5 must quality "careful and structured".
// THE AI'S READING: R1 must "strong Excel"; R2 NICE "fluent German" (wrong group); R3 nice "SAP"; R4 task "place orders with suppliers"; R5 must with a
//  quote that is NOT in the ad (invented).
//  found: r1, r2, r3, r4 = 4 of 5 (r5 has no fitting quote). Musts and nices found: r1, r2, r3 = 3; group right: r1 and r3 = 2.
//  tasks: 1 of 1. The AI gave 5 items, 1 invented.
// THE PAIR KEY: r1 met L2; r2 partly L3; r3 missing; r4 cant_tell; r5 cant_tell.
// THE AI'S RESULTS: R1 met (stands); R2 partly (stands); R3 asked met but refused -> unconfirmed; R4 cant_tell; R5 missing.
//  compared 4 (r1 to r4). Status agrees: r1 yes, r2 yes, r3 (missing against unconfirmed) no, r4 yes = 3. Evidence agrees: r1, r2 yes; r3 none against none yes; r4 yes = 4.
//  Asked met or partly, for items whose quote is in the ad (R1 to R4): R1, R2, R3 = 3; refused: R3 = 1.
//  Key verdict: musts judged r1 met, r2 partly = 3 of 4 half points = 75% = Good (judged in all: r1, r2, r3 = 3). AI verdict: judged = R1 met, R2 partly = 2, fewer
//  than 3 -> "Not enough to judge"; the distance from Good is 3 (Not enough 0, Long shot 1, Stretch 2, Good 3).

const KEY = parseAdKey(`ad: t-1
lang: en
kind: junior-product
read: x
m|tool|strong Excel
m|language|fluent German
n|tool|SAP
t|experience|place orders with suppliers
m|quality|careful and structured
`);
const PAIR = parsePairKey("pair: P1\ncv: dev\nad: t-1\nr1 met L2\nr2 partly L3\nr3 missing\nr4 cant_tell\nr5 cant_tell\n", KEY);
const req = (id: string, group: CheckedRequirement["group"], type: CheckedRequirement["type"], quote: string, inAd = true): CheckedRequirement => ({ id, group, type, quote, summary: "s", inAd });
const READ: CheckedRequirement[] = [
  req("R1", "must", "tool", "strong Excel"),
  req("R2", "nice", "language", "fluent German"),
  req("R3", "nice", "tool", "SAP"),
  req("R4", "task", "experience", "place orders with suppliers"),
  req("R5", "must", "quality", "an invented sentence", false),
];
const res = (requirement: string, asked: CheckedResult["asked"], status: CheckedResult["status"], refused: CheckedResult["refused"] = null): CheckedResult => ({ requirement, asked, status, refused, lines: [] });
const RESULTS: CheckedResult[] = [res("R1", "met", "met"), res("R2", "partly", "partly"), res("R3", "met", "unconfirmed", "quote-not-in-line"), res("R4", "cant_tell", "cant_tell"), res("R5", "missing", "missing")];

describe("CR-44 scoring", () => {
  it("SC1: each key requirement is mapped to the AI's item whose quote fits; none for an invented one", () => {
    expect(mapKeyToRead(KEY, READ)).toEqual([0, 1, 2, 3, -1]);
  });

  it("SC2: a longer quote that holds the key's words still fits", () => {
    const long = [req("R1", "must", "tool", "You bring strong Excel and a lot of patience")];
    expect(mapKeyToRead(KEY, long)[0]).toBe(0);
    expect(mapKeyToRead(KEY, long)[1]).toBe(-1);
  });

  it("SC3: the ad score: found, group right, tasks, invented", () => {
    expect(scoreAd(KEY, READ)).toEqual({ adId: "t-1", lang: "en", kind: "junior-product", keyTotal: 5, found: 4, mustNiceFound: 3, groupRight: 2, tasksTotal: 1, tasksFound: 1, aiTotal: 5, invented: 1 });
  });

  it("SC4: the pair score: status and evidence agreement, refused, levels", () => {
    expect(scorePair(PAIR, KEY, READ, RESULTS)).toEqual({
      pairId: "P1", adId: "t-1", cv: "dev", lang: "en", kind: "junior-product",
      compared: 4, statusAgree: 3, evidenceAgree: 4, askedEvidence: 3, refused: 1, validAfter: true,
      keyLevel: "Good", aiLevel: "Not enough to judge", distance: 3, aiJudged: 2,
    });
  });

  it("SC5: the bars, with their numbers", () => {
    const out = bars([scoreAd(KEY, READ)], [scorePair(PAIR, KEY, READ, RESULTS)], [{ tokens: 14_000, seconds: 80 }]);
    const by = Object.fromEntries(out.map((b) => [b.name, b]));
    expect(by["Ad reading: key requirements found"]).toMatchObject({ shown: "80.0% (4 of 5)", met: false });
    expect(by["Ad reading: invented (quote not in the ad)"]).toMatchObject({ shown: "20.0% (1 of 5)", met: false });
    expect(by["Ad reading: must or nice right"]).toMatchObject({ shown: "66.7% (2 of 3)", met: false });
    expect(by["Ad reading: tasks found"]).toMatchObject({ shown: "100.0% (1 of 1)", met: true });
    expect(by["Matching: status agrees with the key"]).toMatchObject({ shown: "75.0% (3 of 4)", met: true }); // 75% exactly meets "at least 75%"
    expect(by["Matching: has evidence or none agrees"]).toMatchObject({ shown: "100.0% (4 of 4)", met: true });
    expect(by["Matching: after the check every met or partly cites a valid line"].met).toBe(true);
    expect(by["Verdict: same level as the key"]).toMatchObject({ shown: "0.0% (0 of 1)", met: false });
    expect(by["Verdict: within one level in every pair"].met).toBe(false);
    expect(by["Verdict: never one with fewer than 3 judged"].met).toBe(true);
    expect(by["Budget: most tokens in a pair"]).toMatchObject({ shown: "14000", met: true });
    expect(by["Budget: most seconds in a pair"]).toMatchObject({ shown: "80", met: true });
  });

  it("SC6: over the budget a bar is not met; with no pairs nothing is met by default", () => {
    const over = bars([], [], [{ tokens: 15_001, seconds: 91 }]);
    expect(over.filter((b) => b.name.startsWith("Budget")).map((b) => b.met)).toEqual([false, false]);
    expect(bars([], [], []).every((b) => b.met === false || b.name === "Verdict: never one with fewer than 3 judged")).toBe(true);
  });

  // ---- CR-45 part 1: the verdict bar must beat the easy answer ----------------------------------------------------------------------------------------

  const lv = (key: PairScore["keyLevel"], ai: PairScore["aiLevel"]): PairScore => ({ pairId: "x", adId: "a", cv: "dev", lang: "en", kind: "junior-product", compared: 1, statusAgree: 1, evidenceAgree: 1, askedEvidence: 0, refused: 0, validAfter: true, keyLevel: key, aiLevel: ai, distance: levelDistance(key, ai), aiJudged: 3 });
  const rep = (n: number, key: PairScore["keyLevel"], ai: PairScore["aiLevel"]) => Array.from({ length: n }, () => lv(key, ai));

  it("SC7: the baseline answers the most common key level: its rate is that level's share of the pairs", () => {
    // 5 Long shot, 2 Stretch, 1 Good of 8: always answering Long shot is right in 5 of 8 = 62.5%
    expect(baseline([...rep(5, "Long shot", "Long shot"), ...rep(2, "Stretch", "Stretch"), ...rep(1, "Good", "Good")])).toEqual({ level: "Long shot", same: 5, of: 8 });
    // a tie takes the lower level of the scale: 1 Stretch and 1 Good: Stretch, 1 of 2
    expect(baseline([lv("Stretch", "Stretch"), lv("Good", "Good")])).toEqual({ level: "Stretch", same: 1, of: 2 });
    expect(baseline([])).toEqual({ level: null, same: 0, of: 0 });
  });

  it("SC8: the bar 'beats the baseline': 7 of 8 right against 5 of 8 is met; a model that only matches an easy answer (9 of 10 against 9 of 10) is not, though it passes 80%", () => {
    const good = [...rep(5, "Long shot", "Long shot"), ...rep(2, "Stretch", "Stretch"), lv("Good", "Stretch")];
    const goodBars = Object.fromEntries(bars([], good, [{ tokens: 1, seconds: 1 }]).map((b) => [b.name, b]));
    expect(goodBars["Verdict: same level as the key"]).toMatchObject({ shown: "87.5% (7 of 8)", met: true });
    expect(goodBars["Verdict: beats always answering the most common key level"]).toMatchObject({ shown: "87.5% against 62.5% (always Long shot)", met: true });
    const easy = [...rep(9, "Long shot", "Long shot"), lv("Stretch", "Long shot")];
    const easyBars = Object.fromEntries(bars([], easy, [{ tokens: 1, seconds: 1 }]).map((b) => [b.name, b]));
    expect(easyBars["Verdict: same level as the key"]).toMatchObject({ shown: "90.0% (9 of 10)", met: true });
    expect(easyBars["Verdict: beats always answering the most common key level"]).toMatchObject({ shown: "90.0% against 90.0% (always Long shot)", met: false });
    expect(bars([], [], []).find((b) => b.name.startsWith("Verdict: beats"))!.met).toBe(false);
  });

  it("SC9: the table of key level against model level: one row per key level, counts by model level", () => {
    const t = levelTable([lv("Long shot", "Long shot"), lv("Long shot", "Stretch"), lv("Good", "Good")]);
    expect(t).toEqual([
      { key: "Long shot", counts: { "Not enough to judge": 0, "Long shot": 1, Stretch: 1, Good: 0, Strong: 0 } },
      { key: "Good", counts: { "Not enough to judge": 0, "Long shot": 0, Stretch: 0, Good: 1, Strong: 0 } },
    ]);
  });
});
