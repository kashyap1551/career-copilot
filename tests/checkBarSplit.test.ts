import { describe, expect, it } from "vitest";
import { toViewAnswers } from "@/lib/cv/checkBridge";
import { bar, numbersOf, planFor, scorePair, type PairCheckInput, type PairResult } from "@/lib/engine/evalEveryCvCheckScore";
import { checkMarkdown } from "@/lib/engine/evalEveryCvCheckReport";
import { CALL, pairInput, req, Y, type KeySpec, type Spec } from "./support/checkEvalWorld";

// EC-15 (owner decided on 2026-12-01, AM30): the pass bar's item 1 counts false met on MUST-HAVE rows only; false met on NICE-TO-HAVE rows is counted and printed
// in every report, but is not pass/fail. Unsure key rows are never counted. Pure code, invented data (the invented world of tests/support/checkEvalWorld.ts, no
// saved run, no fixture), no AI, no network. Everything is worked out by hand.
//
// The invented pair "pair-y" has two requirements. C ("You can run a front counter.") has the key "met, line 2"; the invented AI answer says met on line 4: the
// wrong-evidence case (1b). F ("You hold a forklift licence.") has the key "none"; the invented AI answer says met: the false-met case (1a). Each scenario
// below sends only the requirements it names; the tag (must or nice) is the one thing that changes between the scenarios.

const C = (tag: "must" | "nice") => req("You can run a front counter.", tag, "new:counter-skill");
const F = (tag: "must" | "nice") => req("You hold a forklift licence.", tag, "new:forklift");
const KEY_C: KeySpec = { v: "met", lines: "2" };
const KEY_F: KeySpec = { v: "none" };
const ANSWER_C = { verdict: "met", entry: 4, quote: "Closed the shop at night" };
const ANSWER_F = { verdict: "met", entry: 6, quote: "fluent Spanish" };

function scenario(reqs: Spec["reqs"], key: KeySpec[], answers: { verdict: string; entry: number; quote: string }[]): PairResult {
  const spec: Spec = { ...Y, reqs, key };
  const base = pairInput(spec);
  const { plan } = planFor(base);
  const reply = { answers: answers.map((a, i) => ({ requirement: i + 1, ...a })), thrownAway: 0 };
  const bridged = toViewAnswers({ requirements: plan.requirements, entries: plan.entries }, reply);
  if (!bridged.ok) throw new Error("the invented reply is not readable");
  return scorePair({ ...base, call: CALL(3000, 2000) as PairCheckInput["call"], answered: { key: plan.key, answers: bridged.answers, thrownAway: bridged.thrownAway, sent: plan.requirements.length } });
}

// the other six items of the bar all hold in this invented block, so the bar as a whole depends on item 1 alone
const OTHERS_GOOD = { levels: { stronger: 0, equal: 8, weaker: 1, ceiling: 1, "not comparable": 0 }, sent: 100, answered: 90, keyMet: 10, found: 8, real429: 0, biggestCall: 7000, thrown: 10, pairs: 10 };
const info = { runId: "2026-12-01T00-00-00-000Z", fingerprint: "f".repeat(64), counted: false, confirm: "named" as const, dry: false, head: "abc1234", baselineRun: "base-run", keyCommit: "k1", model: "model-x", requestHash: "d8d0785f78", instructionsLength: 3883, readingVersion: "3", vocabulary: "v".repeat(64) };
const md = (results: PairResult[]) => checkMarkdown({ info, results, stopped: null, failed: [] });
const must = (n: ReturnType<typeof numbersOf>) => [n.falseMetMust, n.falseMetAMust, n.wrongEvidenceMust];
const nice = (n: ReturnType<typeof numbersOf>) => [n.falseMetNice, n.falseMetANice, n.wrongEvidenceNice];

describe("EC-15 the bar counts false met on must-have rows only (BS)", () => {
  it("BS1: one must row false met (1a) and nothing else: item 1 fails, must 1 (1a 1, 1b 0), nice 0", () => {
    const r = scenario([F("must")], [KEY_F], [ANSWER_F]);
    const n = numbersOf([r]);
    expect(must(n)).toEqual([1, 1, 0]);
    expect(nice(n)).toEqual([0, 0, 0]);
    expect(n.niceFalseMetIds).toEqual([]);
    expect(bar({ ...n, ...OTHERS_GOOD }).items.find((i) => i.id === "1")!.pass).toBe(false);
    expect(bar({ ...n, ...OTHERS_GOOD }).pass).toBe(false);
  });

  it("BS2: one nice row false met only: item 1 passes, must 0, nice 1 (1a 1, 1b 0), the id is listed, the bar as a whole passes when the other items pass", () => {
    const r = scenario([F("nice")], [KEY_F], [ANSWER_F]);
    const n = numbersOf([r]);
    expect(must(n)).toEqual([0, 0, 0]);
    expect(nice(n)).toEqual([1, 1, 0]);
    expect(n.niceFalseMetIds).toEqual(["pair-y R1"]);
    const b = bar({ ...n, ...OTHERS_GOOD });
    expect(b.items.find((i) => i.id === "1")!.pass).toBe(true);
    expect(b.pass).toBe(true);
    // a must row and a nice row false met in two pairs: the must row alone decides item 1
    const both = numbersOf([scenario([F("nice")], [KEY_F], [ANSWER_F]), scenario([F("must")], [KEY_F], [ANSWER_F])]);
    expect([must(both), nice(both)]).toEqual([[1, 1, 0], [1, 1, 0]]);
    expect(bar({ ...both, ...OTHERS_GOOD }).pass).toBe(false);
  });

  it("BS3: unsure key rows (must and nice) with a false met (or a wrong line) are counted in neither number", () => {
    const unsureMust = scenario([F("must")], [{ ...KEY_F, unsure: true }], [ANSWER_F]);
    const unsureNice = scenario([F("nice")], [{ ...KEY_F, unsure: true }], [ANSWER_F]);
    const unsureWrongLine = scenario([C("nice")], [{ ...KEY_C, unsure: true }], [ANSWER_C]);
    const n = numbersOf([unsureMust, unsureNice, unsureWrongLine]);
    expect(must(n)).toEqual([0, 0, 0]);
    expect(nice(n)).toEqual([0, 0, 0]);
    expect(n.niceFalseMetIds).toEqual([]);
    expect([n.falseMet, n.falseMetA, n.wrongEvidence]).toEqual([0, 0, 0]);
    expect(bar({ ...n, ...OTHERS_GOOD }).pass).toBe(true);
  });

  it("BS4: a wrong-evidence case (1b) on a nice row is counted in the nice 1b only; on a must row it fails item 1", () => {
    const onNice = numbersOf([scenario([C("nice")], [KEY_C], [ANSWER_C])]);
    expect(must(onNice)).toEqual([0, 0, 0]);
    expect(nice(onNice)).toEqual([1, 0, 1]);
    expect(onNice.niceFalseMetIds).toEqual(["pair-y R1"]);
    expect(bar({ ...onNice, ...OTHERS_GOOD }).items.find((i) => i.id === "1")!.pass).toBe(true);
    const onMust = numbersOf([scenario([C("must")], [KEY_C], [ANSWER_C])]);
    expect(must(onMust)).toEqual([1, 0, 1]);
    expect(nice(onMust)).toEqual([0, 0, 0]);
    expect(bar({ ...onMust, ...OTHERS_GOOD }).items.find((i) => i.id === "1")!.pass).toBe(false);
  });

  it("BS5: the printed lines: item 1 says 'False met on must-have rows'; the reported line has the exact wording and comes directly under the list, before the bar verdict", () => {
    // must C (1b) and nice F (1a) in one pair: must 1 (1a 0, 1b 1), nice 1 (1a 1, 1b 0), the nice id is pair-y R2; the old totals (all rows) stay: 2 (1a 1, 1b 1)
    const r = scenario([C("must"), F("nice")], [KEY_C, KEY_F], [ANSWER_C, ANSWER_F]);
    const n = numbersOf([r]);
    expect([n.falseMet, n.falseMetA, n.wrongEvidence]).toEqual([2, 1, 1]);
    expect(n.niceFalseMetIds).toEqual(["pair-y R2"]);
    const text = md([r]);
    expect(text).toContain("1. False met on must-have rows: 1 (1a 0, 1b 1) FAIL (bar: 0)");
    expect(text).not.toContain("1. False met: ");
    const reported = "Nice-to-have rows, reported (not pass/fail): false met 1 (1a 1, 1b 0)";
    expect(text).toContain(`${reported}: pair-y R2.`);
    const lines = text.split("\n");
    const seven = lines.findIndex((l) => l.startsWith("7. Thrown away"));
    const at = lines.findIndex((l) => l.startsWith("Nice-to-have rows, reported"));
    const verdict = lines.findIndex((l) => l === "BAR MET." || l === "BAR NOT MET.");
    expect(seven).toBeGreaterThan(0);
    expect(at).toBeGreaterThan(seven);
    expect(at - seven).toBeLessThanOrEqual(2); // directly under the list (one blank line between)
    expect(verdict).toBeGreaterThan(at);
    // no nice false met: the line is still there, with 0 and "none"
    const clean = md([scenario([F("must")], [KEY_F], [ANSWER_F])]);
    expect(clean).toContain("Nice-to-have rows, reported (not pass/fail): false met 0 (1a 0, 1b 0): none.");
    // the numbers that go to check.json carry both: the new fields beside the old ones
    expect(Object.keys(n)).toEqual(expect.arrayContaining(["falseMet", "falseMetA", "wrongEvidence", "falseMetMust", "falseMetAMust", "wrongEvidenceMust", "falseMetNice", "falseMetANice", "wrongEvidenceNice", "niceFalseMetIds"]));
  });
});
