import { describe, expect, it } from "vitest";
import { levelDistance, verdict, type Judged, type Status } from "@/lib/v2/verdict";

// CR-44 part E (docs/V2-PRD.md section 4.4): the verdict is decided by code from the statuses. Every number below is worked out by hand.
//
// RULES: judged = met, partly or missing ("can't tell" and "couldn't confirm" are left out). Score = (met + half of partly) over the judged MUST-haves.
//  Not enough to judge: fewer than 3 judged in total (any group), or no must-have judged. (Decision of this code, flagged to the reviewer: an ad with no
//  must-have at all has no basis for a level, so it also gives "Not enough".)
//  Long shot: a blocker (a must of type language or logistics that is missing), or a score below 40%.
//  Stretch from 40%. Good from 65%. Strong from 85%. Nice-to-haves and tasks never change the level.

const must = (status: Status, type: Judged["type"] = "tool"): Judged => ({ group: "must", type, status });
const nice = (status: Status): Judged => ({ group: "nice", type: "tool", status });
const task = (status: Status): Judged => ({ group: "task", type: "experience", status });
const many = (n: number, status: Status) => Array.from({ length: n }, () => must(status));

describe("CR-44 verdict", () => {
  it("V1: nothing judged is 'Not enough to judge'", () => {
    expect(verdict([]).level).toBe("Not enough to judge");
  });

  it("V2: fewer than 3 judged in total is 'Not enough to judge', even when everything is met", () => {
    expect(verdict([must("met"), must("met")]).level).toBe("Not enough to judge");
    expect(verdict([must("met"), must("met"), must("cant_tell")]).level).toBe("Not enough to judge");
  });

  it("V3: the Quantum Systems case of v1 (no must-have judged, one nice-to-have met) can never give Strong", () => {
    const v = verdict([must("cant_tell"), must("cant_tell"), nice("met"), task("cant_tell")]);
    expect(v.level).toBe("Not enough to judge");
    expect(v.level).not.toBe("Strong");
    expect(verdict([nice("met"), nice("met"), task("met"), must("cant_tell")]).level).toBe("Not enough to judge"); // three judged, but no must-have
  });

  it("V4: an ad with no must-have at all has no basis for a level", () => {
    expect(verdict([nice("met"), nice("met"), task("met"), task("met")]).level).toBe("Not enough to judge");
  });

  it("V5: the thresholds: below 40% Long shot, 40% Stretch, 65% Good, 85% Strong", () => {
    // 5 musts: 1 met = 20%; 2 met = 40%
    expect(verdict([...many(1, "met"), ...many(4, "missing")]).level).toBe("Long shot");
    expect(verdict([...many(2, "met"), ...many(3, "missing")]).level).toBe("Stretch");
    // 20 musts: 7 met = 35%; 8 met = 40%
    expect(verdict([...many(7, "met"), ...many(13, "missing")]).level).toBe("Long shot");
    expect(verdict([...many(8, "met"), ...many(12, "missing")]).level).toBe("Stretch");
    // 12 met and 1 partly = 12.5 of 20 = 62.5%; 13 met = 65%
    expect(verdict([...many(12, "met"), must("partly"), ...many(7, "missing")]).level).toBe("Stretch");
    expect(verdict([...many(13, "met"), ...many(7, "missing")]).level).toBe("Good");
    // 16 met and 1 partly = 16.5 of 20 = 82.5%; 17 met = 85%
    expect(verdict([...many(16, "met"), must("partly"), ...many(3, "missing")]).level).toBe("Good");
    expect(verdict([...many(17, "met"), ...many(3, "missing")]).level).toBe("Strong");
  });

  it("V6: partly counts half: 2 met and 2 partly of 4 = 75% is Good; 4 partly of 4 = 50% is Stretch", () => {
    expect(verdict([must("met"), must("met"), must("partly"), must("partly")]).level).toBe("Good");
    expect(verdict([must("partly"), must("partly"), must("partly"), must("partly")]).level).toBe("Stretch");
  });

  it("V7: the blocker: a must language or logistics requirement that is missing gives Long shot, however high the score", () => {
    const high = [...many(4, "met")];
    expect(verdict([...high, must("missing", "language")]).level).toBe("Long shot"); // 80% would be Good
    expect(verdict([...high, must("missing", "logistics")]).level).toBe("Long shot");
    expect(verdict([...high, must("missing", "language")]).blocker).toBe(true);
    expect(verdict([...high, must("partly", "language")]).level).toBe("Strong"); // partly is no blocker: 4.5 of 5 = 90% is Strong (the first draft of this line said Good; the hand count in its own comment was right)
  });

  it("V8: nice-to-haves and tasks never change the level", () => {
    const base = [...many(2, "met"), ...many(3, "missing")];
    const plain = verdict(base).level;
    expect(plain).toBe("Stretch");
    expect(verdict([...base, nice("missing"), nice("missing"), task("missing"), task("missing")]).level).toBe(plain);
    expect(verdict([...base, nice("met"), nice("met"), task("met"), task("met")]).level).toBe(plain);
  });

  it("V9: 'couldn't confirm' and \"can't tell\" are left out of the score", () => {
    // 3 judged musts (met, met, missing) = 66.7% Good; the two left out do not pull it down
    expect(verdict([must("met"), must("met"), must("missing"), must("cant_tell"), must("unconfirmed")]).level).toBe("Good");
  });

  it("V10: the counts are returned: judged, musts judged, musts met, score in half points", () => {
    const v = verdict([must("met"), must("partly"), must("missing"), must("cant_tell"), nice("met"), task("missing")]);
    expect(v).toMatchObject({ judged: 5, mustJudged: 3, mustTotal: 4, mustMet: 1, mustPartly: 1, points: 3, level: "Stretch" }); // 1.5 of 3 = 50%
  });

  it("V11: the distance between levels: the scale runs Not enough, Long shot, Stretch, Good, Strong", () => {
    expect(levelDistance("Good", "Good")).toBe(0);
    expect(levelDistance("Good", "Stretch")).toBe(1);
    expect(levelDistance("Strong", "Long shot")).toBe(3);
    expect(levelDistance("Not enough to judge", "Long shot")).toBe(1);
  });

  // ---- CR-45 part 1: the amendment (docs/v2/DAY0-PLAN.md, docs/V2-PRD.md 4.4) -------------------------------------------------------------------------
  // A requirement of type "quality" (any group) is never counted: not judged, not in the score, not in the coverage. Coverage rule: if fewer than half of the
  // must-haves that are not qualities are judged (met, partly or missing), the level is "Not enough to judge". The earlier tests above are unchanged.

  const quality = (status: Status, group: Judged["group"] = "must"): Judged => ({ group, type: "quality", status });

  it("V12: qualities are never counted: 3 met tool musts and 5 missing quality musts is Strong (it was 3 of 8 = 37.5%, a Long shot, without the rule)", () => {
    const items = [...many(3, "met"), ...Array.from({ length: 5 }, () => quality("missing"))];
    const v = verdict(items);
    expect(v).toMatchObject({ level: "Strong", judged: 3, mustTotal: 3, mustJudged: 3, mustMet: 3, points: 6, qualities: 5 });
  });

  it("V13: qualities in the nice and task groups are not judged either: 2 met musts, a met quality nice and a met quality task are 2 judged: Not enough", () => {
    const v = verdict([must("met"), must("met"), quality("met", "nice"), quality("met", "task")]);
    expect(v).toMatchObject({ level: "Not enough to judge", judged: 2, qualities: 2 });
  });

  it("V14: the coverage rule: fewer than half of the non-quality musts judged is Not enough; exactly half is enough", () => {
    // 6 musts, 2 judged: 2 x 2 = 4 < 6
    expect(verdict([must("met"), must("met"), ...many(4, "cant_tell"), nice("met")]).level).toBe("Not enough to judge");
    // 6 musts, 3 judged: 3 x 2 = 6, not fewer than half: 3 met of 3 = Strong
    expect(verdict([...many(3, "met"), ...many(3, "cant_tell")]).level).toBe("Strong");
    // 5 musts, 2 judged: 4 < 5, plus a judged nice makes 3 judged in all, so only the coverage rule stops it
    expect(verdict([must("met"), must("met"), ...many(3, "cant_tell"), nice("met")]).level).toBe("Not enough to judge");
    // 5 musts, 3 judged: 6 >= 5
    expect(verdict([...many(3, "met"), ...many(2, "cant_tell")]).level).toBe("Strong");
  });

  it("V15: qualities are not in the coverage count: 4 tool musts (2 met, 2 can't tell), 6 quality musts can't tell, 1 nice met: 2 of 4 is half, so it is judged: Strong", () => {
    const items = [must("met"), must("met"), must("cant_tell"), must("cant_tell"), ...Array.from({ length: 6 }, () => quality("cant_tell")), nice("met")];
    expect(verdict(items)).toMatchObject({ level: "Strong", judged: 3, mustTotal: 4, mustJudged: 2, qualities: 6 });
  });

  it("V16: a missing quality can never make a blocker or a Long shot", () => {
    expect(verdict([...many(3, "met"), quality("missing")]).level).toBe("Strong");
  });
});
