import { describe, expect, it } from "vitest";
import { z } from "zod";
import { proveAnswers, type AiAnswer, type SentEntry, type SentRequirement } from "@/lib/engine/evidenceProof";
import { checkAnswerSchema } from "@/lib/schemas/check";

// EC-10a (the owner's decision of 2026-11-30): the AI may cite up to 3 CV lines for one requirement (the new field "more", up to 2 extra proofs). The proof
// rules, written before the code: (a) the main answer is judged as today and, if it fails, the whole answer is thrown away; (b) none: "more" is ignored; (c) for
// met and partly each extra must name an entry we sent and its quote must be on THAT entry's line; (d) an extra that repeats the main entry or an earlier
// extra is dropped silently; (e) an extra that fails is dropped and a "met" becomes "partly"; (f) only the first 2 extras count, a third makes a "met" partly;
// (g) with "more" empty or absent everything is exactly as before; (h) an answer with extras keeps entry and quote as the main line and gains `lines`
// (main first, then the proven extras) and the counts `extrasProven` and `extrasDropped` (and `extraReasons`). Invented data; hand-worked.
//
// The CV entries (n, then the CV line, which is the entry's own line number):
//   E1 line 2 "Dressed and monitored wounds on a surgical ward"     E2 line 3 "Gave intake interviews to new patients"
//   E3 line 4 "Welded steel frames in a workshop"                   E4 line 5 "Logged every shift in the paper ledger"
const R: SentRequirement[] = [{ n: 1, index: 0, quote: "Wound care and patient intake", importance: "must" }];
const T = ["Dressed and monitored wounds on a surgical ward", "Gave intake interviews to new patients", "Welded steel frames in a workshop", "Logged every shift in the paper ledger"];
const E: SentEntry[] = T.map((text, i) => ({ n: i + 1, name: `CV line ${i + 2}`, skillId: `line:${i + 2}`, line: i + 2, text, inferred: false }));
const MAIN = { requirement: 1, entry: 1, quote: "Dressed and monitored wounds" };
const ans = (verdict: AiAnswer["verdict"], more?: AiAnswer["more"], main: Partial<AiAnswer> = {}): AiAnswer => ({ ...MAIN, verdict, ...(more === undefined ? {} : { more }), ...main });
const prove = (a: AiAnswer) => proveAnswers(R, E, [a]);
const L = (n: number, quote: string) => ({ entry: E[n - 1], line: E[n - 1].line, quote });

describe("EC-10a the proof of up to 3 cited lines (EM)", () => {
  it("EM1: met + one proven extra -> met, 2 lines (main first), 1 proven, 0 dropped", () => {
    const r = prove(ans("met", [{ entry: 2, quote: "Gave intake interviews" }]));
    expect(r.accepted).toEqual([
      { requirement: 1, verdict: "met", entry: E[0], quote: "Dressed and monitored wounds", lines: [L(1, "Dressed and monitored wounds"), L(2, "Gave intake interviews")], extrasProven: 1, extrasDropped: 0 },
    ]);
    expect(r.thrownAway).toEqual([]);
  });

  it("EM2: met + an extra whose quote is not on its own line (it is on another entry's line) -> partly, the main line kept, 0 proven, 1 dropped, the reason recorded", () => {
    const r = prove(ans("met", [{ entry: 2, quote: "Welded steel frames" }]));
    expect(r.accepted).toEqual([
      { requirement: 1, verdict: "partly", entry: E[0], quote: "Dressed and monitored wounds", lines: [L(1, "Dressed and monitored wounds")], extrasProven: 0, extrasDropped: 1, extraReasons: ["quote-not-on-line"] },
    ]);
  });

  it("EM3: met + an extra with an entry we never sent -> partly, reason entry-not-sent", () => {
    const r = prove(ans("met", [{ entry: 9, quote: "Gave intake interviews" }]));
    expect([r.accepted[0].verdict, r.accepted[0].extrasProven, r.accepted[0].extrasDropped, r.accepted[0].extraReasons]).toEqual(["partly", 0, 1, ["entry-not-sent"]]);
  });

  it("EM3b: an extra whose quote has no real word is dropped like a failed one (met -> partly, reason no-real-word)", () => {
    const r = prove(ans("met", [{ entry: 2, quote: "a of" }]));
    expect([r.accepted[0].verdict, r.accepted[0].extraReasons]).toEqual(["partly", ["no-real-word"]]);
  });

  it("EM4: met + 3 extras: only the first two count; both proven are kept (3 lines) and the third makes the met a partly (reason too-many-extras), 2 proven, 1 dropped", () => {
    const r = prove(ans("met", [{ entry: 2, quote: "Gave intake interviews" }, { entry: 3, quote: "Welded steel frames" }, { entry: 4, quote: "Logged every shift" }]));
    expect(r.accepted).toEqual([
      {
        requirement: 1, verdict: "partly", entry: E[0], quote: "Dressed and monitored wounds",
        lines: [L(1, "Dressed and monitored wounds"), L(2, "Gave intake interviews"), L(3, "Welded steel frames")],
        extrasProven: 2, extrasDropped: 1, extraReasons: ["too-many-extras"],
      },
    ]);
  });

  it("EM4b: with 3 extras and the first of the two unproven: the first is dropped (reason quote-not-on-line), the second kept, and a partly stays partly", () => {
    const r = prove(ans("partly", [{ entry: 2, quote: "Welded steel frames" }, { entry: 3, quote: "Welded steel frames" }, { entry: 4, quote: "Logged every shift" }]));
    expect(r.accepted[0].verdict).toBe("partly");
    expect(r.accepted[0].lines).toEqual([L(1, "Dressed and monitored wounds"), L(3, "Welded steel frames")]);
    expect([r.accepted[0].extrasProven, r.accepted[0].extrasDropped]).toEqual([1, 2]);
    expect(r.accepted[0].extraReasons).toEqual(["quote-not-on-line", "too-many-extras"]);
  });

  it("EM5: partly + a proven extra -> partly, 2 lines, 1 proven", () => {
    const r = prove(ans("partly", [{ entry: 2, quote: "Gave intake interviews" }]));
    expect([r.accepted[0].verdict, r.accepted[0].lines, r.accepted[0].extrasProven, r.accepted[0].extrasDropped]).toEqual(["partly", [L(1, "Dressed and monitored wounds"), L(2, "Gave intake interviews")], 1, 0]);
    expect(r.accepted[0].extraReasons).toBeUndefined();
  });

  it("EM5b: partly + a failed extra stays partly and records the reason", () => {
    const r = prove(ans("partly", [{ entry: 9, quote: "Gave intake interviews" }]));
    expect([r.accepted[0].verdict, r.accepted[0].extrasDropped, r.accepted[0].extraReasons]).toEqual(["partly", 1, ["entry-not-sent"]]);
  });

  it("EM6: an extra that repeats the main entry is dropped silently: met stays met, 1 line, 0 proven, 1 dropped, no reason; the same for a repeat of an earlier extra", () => {
    const a = prove(ans("met", [{ entry: 1, quote: "monitored wounds" }]));
    expect([a.accepted[0].verdict, a.accepted[0].lines, a.accepted[0].extrasProven, a.accepted[0].extrasDropped, a.accepted[0].extraReasons]).toEqual(["met", [L(1, "Dressed and monitored wounds")], 0, 1, undefined]);
    const b = prove(ans("met", [{ entry: 2, quote: "Gave intake interviews" }, { entry: 2, quote: "intake interviews" }]));
    expect([b.accepted[0].verdict, b.accepted[0].lines!.length, b.accepted[0].extrasProven, b.accepted[0].extrasDropped, b.accepted[0].extraReasons]).toEqual(["met", 2, 1, 1, undefined]);
  });

  it("EM6b: a repeat does not hide a failed extra: [repeat of the main, bad quote] -> partly with the reason of the bad one", () => {
    const r = prove(ans("met", [{ entry: 1, quote: "monitored wounds" }, { entry: 2, quote: "Welded steel frames" }]));
    expect([r.accepted[0].verdict, r.accepted[0].extrasProven, r.accepted[0].extrasDropped, r.accepted[0].extraReasons]).toEqual(["partly", 0, 2, ["quote-not-on-line"]]);
  });

  it("EM7: none + extras -> none, the extras are ignored, nothing else is added to the answer", () => {
    const r = prove({ requirement: 1, verdict: "none", entry: null, quote: null, more: [{ entry: 2, quote: "Gave intake interviews" }] });
    expect(r.accepted).toEqual([{ requirement: 1, verdict: "none", entry: null, quote: null }]);
  });

  it("EM8: the main answer fails (its quote is not on its line): the whole answer is thrown away as today, whatever the extras", () => {
    const r = prove(ans("met", [{ entry: 2, quote: "Gave intake interviews" }], { quote: "Welded steel frames" }));
    expect(r.accepted).toEqual([]);
    expect(r.thrownAway).toEqual([{ requirement: 1, reason: "quote-not-on-line" }]);
    expect(r.decided.map((d) => [d.verdict, d.thrown])).toEqual([["none", "quote-not-on-line"]]);
  });

  it("EM9: 'more' empty or absent: the accepted answer is exactly today's four fields (no lines, no counts)", () => {
    const today = [{ requirement: 1, verdict: "met", entry: E[0], quote: "Dressed and monitored wounds" }];
    expect(prove(ans("met", [])).accepted).toEqual(today);
    expect(prove(ans("met")).accepted).toEqual(today);
  });

  it("EM10: the decided list carries the same verdict, lines and counts as the accepted one", () => {
    const r = prove(ans("met", [{ entry: 2, quote: "Welded steel frames" }]));
    expect(r.decided[0]).toMatchObject({ requirement: 1, verdict: "partly", thrown: null, extrasProven: 0, extrasDropped: 1 });
  });

  it("EM11: the inputs are not changed (frozen answer and entries)", () => {
    const a = Object.freeze({ ...ans("met", Object.freeze([Object.freeze({ entry: 2, quote: "Gave intake interviews" })]) as never) });
    expect(() => proveAnswers(R, Object.freeze(E.map((e) => Object.freeze(e))) as never, [a])).not.toThrow();
  });
});

describe("EC-10a the schema of the answer (EM-S)", () => {
  const base = { requirement: 1, verdict: "met", entry: 1, quote: "q" };
  it("EMS1: every answer must have 'more' (strict mode: every field required, empty when unused)", () => {
    expect(checkAnswerSchema.safeParse({ answers: [{ ...base, more: [] }] }).success).toBe(true);
    expect(checkAnswerSchema.safeParse({ answers: [base] }).success).toBe(false);
  });
  it("EMS2: an extra needs both fields (entry a number, quote a text), nothing nullable", () => {
    expect(checkAnswerSchema.safeParse({ answers: [{ ...base, more: [{ entry: 2, quote: "x" }] }] }).success).toBe(true);
    expect(checkAnswerSchema.safeParse({ answers: [{ ...base, more: [{ entry: 2 }] }] }).success).toBe(false);
    expect(checkAnswerSchema.safeParse({ answers: [{ ...base, more: [{ entry: null, quote: "x" }] }] }).success).toBe(false);
  });
  it("EMS3: no length limit, no .int(), no description in the schema (Groq strict mode): the JSON schema has none of those keywords", () => {
    const json = JSON.stringify(z.toJSONSchema(checkAnswerSchema));
    expect(json).toContain("verdict"); // the schema was really turned into JSON
    for (const bad of ["maxItems", "minItems", "maxLength", "minLength", "description", "multipleOf"]) expect(json).not.toContain(bad);
  });
});
