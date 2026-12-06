import { describe, expect, it } from "vitest";
import { explain as explainItems, flipEffects, flipAll, type WhyRow } from "@/lib/v2/verdictWhy";

const explain = (rows: WhyRow[]) => explainItems(rows.map((r) => ({ group: r.group, type: r.type, status: r.ai })));

// CR-49 part B: why a verdict came out as it did. Pure code over statuses; no AI, no words from an ad or a CV.
//
// HAND-WORKED (verdict.ts: judged = met, partly, missing, qualities left out; points = 2 per met must, 1 per partly must; level from points x 100 against percent x (2 x judged musts):
// Strong at 85, Good at 65, Stretch at 40; a missing language or logistics must is a blocker, Long shot; fewer than 3 judged, or no must judged, or fewer than half the musts judged: Not enough).
//
//  Case 1, the AI's side: must tool met (r1), must tool partly (r2), must tool missing (r3), must experience can't tell (r4), nice tool missing (r5).
//   judged 4 (r1, r2, r3, r5); musts 4; musts judged 3 (2 x 3 = 6 >= 4: coverage fine); points 2 + 1 = 3; full = 6; 3 / 6 = 50.0% -> at least 40 and under 65: Stretch.
//   The rule that decided: "Stretch: 50.0% of the judged must-haves is at least 40 and under 65". Next level up (Good, 65) is 0.9 half-points away? 65% of 6 = 3.9 -> needs 4 points: 1 more.
//  The key's statuses for the same rows: r1 met, r2 partly, r3 met, r4 missing, r5 missing.
//   Flip r3 alone (missing -> met): points 2 + 1 + 2 = 5 of 6 = 83.3% -> Good. It moves Stretch -> Good.
//   Flip r4 alone (can't tell -> missing): musts judged 4, points 3 of 8 = 37.5% -> Long shot. It moves Stretch -> Long shot.
//   Flip r5 alone: it already agrees (missing = missing): not a flip. Rows that agree are not listed.
//   Flip all differing rows (r3 -> met, r4 -> missing): musts judged 4, points 2 + 1 + 2 = 5 of 8 = 62.5% -> Stretch (needs 65).
//  Case 2, a blocker: a must of type language, missing, with two must tools met and a nice met: judged 4, mustJudged 3, points 4 of 6 = 66.7% -> Good by points, but the blocker makes it Long shot.
//  Case 3, too few judged: two judged only -> Not enough to judge, rule says "fewer than 3 judged".
//  Case 4, coverage: 4 musts of which 1 judged (1 judged must + 2 nice judged = 3 judged): 2 x 1 = 2 < 4 -> Not enough, "fewer than half of the must-haves judged".

const row = (id: string, group: WhyRow["group"], type: WhyRow["type"], ai: WhyRow["ai"], key: WhyRow["key"]): WhyRow => ({ id, group, type, ai, key });
const CASE1 = [row("r1", "must", "tool", "met", "met"), row("r2", "must", "tool", "partly", "partly"), row("r3", "must", "tool", "missing", "met"), row("r4", "must", "experience", "cant_tell", "missing"), row("r5", "nice", "tool", "missing", "missing")];

describe("CR-49 B: explain", () => {
  it("W1: the counts the rule used, the percent, the level and the rule that decided", () => {
    const e = explain(CASE1);
    expect(e.level).toBe("Stretch");
    expect(e).toMatchObject({ judged: 4, mustTotal: 4, mustJudged: 3, mustMet: 1, mustPartly: 1, mustMissing: 1, mustCantTell: 1, niceMet: 0, niceJudged: 1, points: 3, full: 6, blocker: false });
    expect(e.percent).toBeCloseTo(50, 5);
    expect(e.rule).toBe("Stretch: 50.0% of the judged must-haves is at least 40 and under 65");
    expect(e.toNext).toBe("Good needs 65: 4 of 6 half-points, 1 more");
  });

  it("W2: a blocker makes it Long shot whatever the points say", () => {
    const e = explain([row("r1", "must", "tool", "met", "met"), row("r2", "must", "tool", "met", "met"), row("r3", "must", "language", "missing", "missing"), row("r4", "nice", "tool", "met", "met")]);
    expect(e.level).toBe("Long shot");
    expect(e.blocker).toBe(true);
    expect(e.percent).toBeCloseTo(66.67, 1);
    expect(e.rule).toBe("Long shot: a must-have of type language or logistics is missing (66.7% of the judged must-haves would be Good)");
  });

  it("W3: fewer than 3 judged, and the coverage rule", () => {
    const few = explain([row("r1", "must", "tool", "met", "met"), row("r2", "must", "tool", "met", "met"), row("r3", "must", "tool", "cant_tell", "met")]);
    expect(few.level).toBe("Not enough to judge");
    expect(few.rule).toBe("Not enough to judge: fewer than 3 judged (2)");
    const cover = explain([row("r1", "must", "tool", "met", "met"), row("r2", "must", "tool", "cant_tell", "met"), row("r3", "must", "tool", "cant_tell", "met"), row("r4", "must", "tool", "cant_tell", "met"), row("r5", "nice", "tool", "met", "met"), row("r6", "nice", "tool", "met", "met")]);
    expect(cover.level).toBe("Not enough to judge");
    expect(cover.rule).toBe("Not enough to judge: fewer than half of the must-haves judged (1 of 4)");
  });

  it("W4: a quality is never counted, and the count says so", () => {
    const e = explain([row("r1", "must", "tool", "met", "met"), row("r2", "must", "tool", "met", "met"), row("r3", "must", "tool", "met", "met"), row("r4", "must", "quality", "missing", "missing")]);
    expect(e).toMatchObject({ mustTotal: 3, mustJudged: 3, points: 6, qualities: 1, level: "Strong" });
  });
});

describe("CR-49 B: which rows moved it", () => {
  it("W5: each differing row, flipped alone to the key's status, with the level it would give", () => {
    expect(flipEffects(CASE1)).toEqual([
      { id: "r3", group: "must", type: "tool", from: "missing", to: "met", before: "Stretch", after: "Good", moves: true },
      { id: "r4", group: "must", type: "experience", from: "cant_tell", to: "missing", before: "Stretch", after: "Long shot", moves: true },
    ]);
  });

  it("W6: all differing rows set to the key's status together", () => {
    expect(flipAll(CASE1)).toEqual({ level: "Stretch", changed: 2 });
  });

  it("W7: a row with no key status (the AI's own extra requirement) is left alone, and a row that agrees is not listed", () => {
    const rows = [row("R9", "must", "tool", "met", null), row("r1", "must", "tool", "met", "met")];
    expect(flipEffects(rows)).toEqual([]);
    expect(flipAll(rows)).toEqual({ level: explain(rows).level, changed: 0 });
  });

  it("W8: a flip that changes nothing is listed with moves false", () => {
    const rows = [row("r1", "must", "tool", "met", "met"), row("r2", "must", "tool", "met", "met"), row("r3", "must", "tool", "met", "met"), row("r4", "nice", "tool", "missing", "met")];
    expect(flipEffects(rows)).toEqual([{ id: "r4", group: "nice", type: "tool", from: "missing", to: "met", before: "Strong", after: "Strong", moves: false }]);
  });
});
