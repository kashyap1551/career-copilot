import { describe, expect, it } from "vitest";
import type { HardPair } from "@/fixtures/hard-cases/pairs";
import { fitTotals, fitVerdict, plain, prepScored, scorePair } from "@/scripts/hard/hardScore";

// CR-105: the scoring, worked BY HAND on an invented key (not on the eight pairs). Nothing here is read from the code's output.
const T: HardPair = {
  id: "T1",
  hard: "test",
  cvLines: [],
  adText: "",
  key: [
    { id: "K1", anchor: "Alpha tool", expect: "met" },
    { id: "K2", anchor: "Beta years of work", expect: "missing", accept: ["partly"] },
    { id: "K3", anchor: "Gamma quality", expect: "cant_tell" },
    { id: "K4", anchor: "Delta degree", expect: "met" },
  ],
};

describe("CR-105: scoring the fit check against the key", () => {
  // by hand: K1 row quote holds the anchor and says met = right. K2 says partly, which K2 accepts = right. K3 has no row = wrong (not returned). K4 says missing, expected met = wrong.
  const rows = [
    { quote: "Alpha tool, used daily", status: "met" },
    { quote: "Beta years of work", status: "partly" },
    { quote: "Delta degree", status: "missing" },
    { quote: "Something the key has no row for", status: "met" },
  ];

  it("S1: 2 right of 4; the missing row and the other status are wrong", () => {
    const s = scorePair(T, rows);
    expect(s.keyed).toBe(4);
    expect(s.right).toBe(2);
    expect(s.rows.map((r) => [r.key, r.got, r.right])).toEqual([
      ["K1", "met", true],
      ["K2", "partly", true],
      ["K3", null, false],
      ["K4", "missing", false],
    ]);
  });

  it("S2: a status the key does not name or accept is wrong, even if close (partly for a met)", () => {
    expect(scorePair(T, [{ quote: "Alpha tool", status: "partly" }]).rows[0].right).toBe(false);
    expect(scorePair(T, [{ quote: "Beta years of work", status: "met" }]).rows[1].right).toBe(false);
  });

  it("S3: the quote is matched in plain lowercase words: capitals, punctuation and spaces do not matter; a shortened quote still finds its key", () => {
    expect(plain("  Alpha-Tool,  USED daily! ")).toBe("alpha tool used daily");
    expect(scorePair(T, [{ quote: "ALPHA  tool", status: "met" }]).rows[0].right).toBe(true);
    expect(scorePair(T, [{ quote: "alpha", status: "met" }]).rows[0].got).toBeNull(); // a piece of the anchor, but under 3 words: not matched
    expect(scorePair(T, [{ quote: "Beta years of", status: "partly" }]).rows[1].got).toBe("partly"); // a piece of 3 words: matched
  });

  it("S4: one returned row answers one key row only", () => {
    const twin: HardPair = { ...T, key: [{ id: "K1", anchor: "Alpha tool", expect: "met" }, { id: "K2", anchor: "Alpha tool", expect: "met" }] };
    const s = scorePair(twin, [{ quote: "Alpha tool", status: "met" }]);
    expect([s.rows[0].right, s.rows[1].right]).toEqual([true, false]);
  });

  it("S5: totals count pairs, rows and percent; the wrong rows are listed by id", () => {
    const a = scorePair(T, rows); // 2 of 4
    const b = scorePair({ ...T, id: "T2" }, [{ quote: "Alpha tool", status: "met" }, { quote: "Beta years of work", status: "missing" }, { quote: "Gamma quality", status: "cant_tell" }, { quote: "Delta degree", status: "met" }]); // 4 of 4
    const t = fitTotals([a, b]);
    expect([t.pairs, t.right, t.keyed, t.percent]).toEqual([2, 6, 8, 75]);
    expect(t.wrong).toEqual([
      { pair: "T1", key: "K3", expect: "cant_tell", got: "not returned" },
      { pair: "T1", key: "K4", expect: "met", got: "missing" },
    ]);
  });

  it("S6: the verdict: under 6 pairs is not scored; 6 pairs at 90% passes; just under fails", () => {
    const t = (pairs: number, right: number, keyed: number) => ({ pairs, right, keyed, percent: null, wrong: [] });
    expect(fitVerdict(t(5, 40, 40))).toBe("not scored");
    expect(fitVerdict(t(6, 45, 50))).toBe("passed"); // exactly 90%
    expect(fitVerdict(t(6, 44, 49))).toBe("failed"); // 89.8%
    expect(fitVerdict(t(8, 0, 0))).toBe("not scored");
  });

  it("S7: advice and interview prep are scored only for 4 pairs or more", () => {
    expect([prepScored(3), prepScored(4)]).toEqual([false, true]);
  });
});
