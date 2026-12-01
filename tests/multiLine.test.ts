import { describe, expect, it } from "vitest";
import { profileReport } from "@/app/fitReport";
import { skills } from "@/fixtures/skills";
import { toViewAnswers } from "@/lib/cv/checkBridge";
import type { ViewAnswer } from "@/lib/cv/engineView";
import { aiRowText } from "@/lib/engine/evidenceText";
import { checkMarkdown } from "@/lib/engine/evalEveryCvCheckReport";
import { numbersOf, planFor, scorePair, type PairResult } from "@/lib/engine/evalEveryCvCheckScore";
import { checkEveryCvKey } from "@/lib/engine/evalEveryCvKey";
import { CALL, pairInput, prop, req, type Spec } from "./support/checkEvalWorld";
import { job, KEPT_WOUND, LINES, nameOf, person, UNLISTED, WOUND } from "./support/evidenceFixtures";

// EC-10b (the owner's decisions of 2026-11-30): the page, the report and the eval show and score SEVERAL cited lines. The page shows EVERY cited line, in order,
// each as `CV line 8: "quote"`, with no other wording change. A row is FOUND when the final verdict is met and ALL cited lines are among the key's lines; it is a
// wrong-evidence candidate (kind 1b, listed first) when the key says met, the product says met and ANY cited line is not among the key's lines; a single cited
// line behaves exactly as before. Invented data, fake answers, no AI; every expectation is worked out by hand.

describe("EC-10b the bridge and the row text (ML)", () => {
  // The world W of EC-4a in short: 4 CV lines, E1 to E4 are CV line 1 to 4; three requirements were sent (n 1 to 3, places 2, 3, 4 in the ad).
  const sent = {
    requirements: [
      { n: 1, index: 2, quote: "You can care for wounds.", importance: "must" as const },
      { n: 2, index: 3, quote: "You can run patient intake.", importance: "must" as const },
    ],
    entries: [
      { n: 1, name: "CV line 1", skillId: "line:1", line: 1, text: "Alex Example", inferred: false },
      { n: 2, name: "CV line 2", skillId: "line:2", line: 2, text: "Wrote SQL queries for the weekly report", inferred: false },
      { n: 3, name: "CV line 3", skillId: "line:3", line: 3, text: "Welded steel frames in a workshop", inferred: false },
      { n: 4, name: "CV line 4", skillId: "line:4", line: 4, text: "Dressed and monitored wounds on a surgical ward", inferred: false },
    ],
  };

  it("ML1: the route's answer with a proven extra becomes a view answer with `more` (the entry as the page names it, the CV line number from the name, the quote)", () => {
    const body = {
      answers: [{ requirement: 1, verdict: "met", entry: 4, quote: "Dressed and monitored wounds", more: [{ entry: 2, quote: "Wrote SQL queries" }] }, { requirement: 2, verdict: "none", entry: null, quote: null }],
      thrownAway: 0,
    };
    const r = toViewAnswers(sent, body);
    if (!r.ok) throw new Error("not read");
    expect(r.answers[0].verdict).toBe("met");
    expect(r.answers[0].more).toEqual([{ entry: { name: "CV line 2", skillId: "line:2", evidence: { line: 2, text: "Wrote SQL queries for the weekly report" }, inferred: false }, quote: "Wrote SQL queries" }]);
    expect(Object.keys(r.answers[1]).sort()).toEqual(["entry", "index", "quote", "verdict"]); // no `more` unless there is one
    expect("extrasDropped" in r).toBe(false);
  });

  it("ML2: the page proves the extras again: an extra whose quote is not on its line (a damaged reply) is dropped and the met becomes partly; the route's count of dropped extras is kept", () => {
    const body = { answers: [{ requirement: 1, verdict: "met", entry: 4, quote: "Dressed and monitored wounds", more: [{ entry: 2, quote: "Welded steel frames" }] }], thrownAway: 0, extrasDropped: 1 };
    const r = toViewAnswers(sent, body);
    if (!r.ok) throw new Error("not read");
    expect(r.answers[0].verdict).toBe("partly");
    expect(r.answers[0].more).toBeUndefined();
    expect((r as { extrasDropped?: number }).extrasDropped).toBe(2); // 1 told by the route + 1 failed on the page
  });

  it("ML3: aiRowText shows every cited line in order, each as CV line n: \"quote\"; with no extra the text is exactly what it was; none and a single line are unchanged", () => {
    const one = { label: "Wound care", verdict: "met" as const, line: 8, quote: "Changed dressings", entryName: "CV line 8", inferred: false };
    expect(aiRowText(one)).toBe('Wound care: met. CV line 8: "Changed dressings" (CV line 8)');
    expect(aiRowText({ ...one, more: [] })).toBe(aiRowText(one));
    expect(aiRowText({ ...one, more: [{ line: 11, quote: "entered every filing date" }, { line: 20, quote: "wound care" }] })).toBe(
      'Wound care: met. CV line 8: "Changed dressings" (CV line 8); CV line 11: "entered every filing date"; CV line 20: "wound care"',
    );
    expect(aiRowText({ ...one, verdict: "partly", more: [{ line: 11, quote: "x1" }] })).toBe('Wound care: partly. CV line 8: "Changed dressings" (CV line 8); CV line 11: "x1"');
    expect(aiRowText({ ...one, verdict: "none", line: null, quote: null, more: [{ line: 11, quote: "x1" }] })).toBe("Wound care: no evidence found");
  });

  it("ML4: the page's report shows every cited line of an AI row (the CV, as the page numbers it: line 3 wounds, line 4 intake)", () => {
    const more = [{ entry: { name: "CV line 4", skillId: "line:4", evidence: { line: 4, text: LINES[3] }, inferred: false }, quote: "Gave intake interviews" }];
    const answer: ViewAnswer = { index: 2, verdict: "met", entry: KEPT_WOUND, quote: "Dressed and monitored wounds", more };
    const r = profileReport(job(), person(), skills, UNLISTED, { answers: [answer] });
    const row = r.aiRows!.find((x) => x.quote === WOUND.quote)!;
    expect(row.text).toBe(`${nameOf("new:wound-care")}: met. CV line 3: "Dressed and monitored wounds" (Wound care); CV line 4: "Gave intake interviews"`);
    // the same answer with no extra is as before
    const single = profileReport(job(), person(), skills, UNLISTED, { answers: [{ ...answer, more: undefined }] });
    expect(single.aiRows!.find((x) => x.quote === WOUND.quote)!.text).toBe('Wound care: met. CV line 3: "Dressed and monitored wounds" (Wound care)');
  });

  it("ML5: a sentence of two pieces answered once shows every cited line once (one row, the answer shared by both pieces)", () => {
    const words = "Wound care and patient intake";
    const j = job([{ quote: words, importance: "must", skillIds: ["new:wound-care"] }, { quote: words, importance: "must", skillIds: ["new:patient-intake"] }]);
    const more = [{ entry: { name: "CV line 4", skillId: "line:4", evidence: { line: 4, text: LINES[3] }, inferred: false }, quote: "Gave intake interviews" }];
    const r = profileReport(j, person(), skills, UNLISTED, { answers: [{ index: 0, verdict: "met", entry: KEPT_WOUND, quote: "Dressed and monitored wounds", more }] });
    expect(r.aiRows).toHaveLength(1);
    expect(r.aiRows![0].text).toContain('CV line 3: "Dressed and monitored wounds"');
    expect(r.aiRows![0].text).toContain('CV line 4: "Gave intake interviews"');
    expect(r.aiRows![0].text.indexOf("CV line 3")).toBeLessThan(r.aiRows![0].text.indexOf("CV line 4"));
  });
});

// ---- the eval ------------------------------------------------------------------------------------------------------------------------------------
// World M. The CV, as the page numbers it: 1 Alex Example, 2 Opened the workshop each morning, 3 Kept pastry molds in order daily, 4 Swept the floor, 5 Wrote Excel
// sheets for the shop. The person has Excel (line 5, listed). The ad: Q1 must "You keep equipment in order and the floor clean." (not listed), Q2 must "You
// can open a workshop." (not listed). The check sends Q1 as R1 and Q2 as R2; the entries are the 5 CV lines (E1 to E5 are CV line 1 to 5).
const M = (r1Lines: string): { spec: Spec; keyText: string } => {
  const spec: Spec = {
    pair: "pair-m",
    cvLines: ["Alex Example", "Opened the workshop each morning", "Kept pastry molds in order daily", "Swept the floor", "Wrote Excel sheets for the shop"],
    proposals: [prop("Excel", "excel", true, 5, "Excel sheets")],
    reqs: [req("You keep equipment in order and the floor clean.", "must", "new:equipment-order"), req("You can open a workshop.", "must", "new:workshop-opening")],
    key: [{ v: "none" }, { v: "none" }],
    unlisted: [{ id: "new:equipment-order", name: "Equipment order" } as never, { id: "new:workshop-opening", name: "Workshop opening" } as never],
  };
  const keyText = `R1 [must] "You keep equipment in order and the floor clean."\nverdict: met\ncv line(s): ${r1Lines}\nunsure:\nwhy:\n\nR2 [must] "You can open a workshop."\nverdict: met\ncv line(s): 2\nunsure:\nwhy:`;
  return { spec, keyText };
};
const REPLY_TWO = {
  answers: [
    { requirement: 1, verdict: "met", entry: 3, quote: "Kept pastry molds in order", more: [{ entry: 4, quote: "Swept the floor" }] },
    { requirement: 2, verdict: "met", entry: 2, quote: "Opened the workshop" },
  ],
  thrownAway: 0,
};
function scored(r1Lines: string, reply: unknown = REPLY_TWO): PairResult {
  const { spec, keyText } = M(r1Lines);
  const key = checkEveryCvKey(keyText, spec.reqs.map((r) => r.quote).join("\n"), spec.cvLines.length);
  const base = pairInput(spec, { key });
  const { plan } = planFor(base);
  const bridged = toViewAnswers({ requirements: plan.requirements, entries: plan.entries }, reply);
  if (!bridged.ok) throw new Error("the invented reply is not readable");
  return scorePair({ ...base, call: CALL(2000, 1000), answered: { key: plan.key, answers: bridged.answers, thrownAway: 0, sent: plan.requirements.length, ...(bridged as { extrasDropped?: number }).extrasDropped ? { extrasDropped: (bridged as { extrasDropped?: number }).extrasDropped } : {} } });
}
const info = { runId: "r", counted: false, dry: false, fingerprint: "f".repeat(64), requestHash: "h", instructionsLength: 3636, model: "m", readingVersion: "3", vocabulary: "v".repeat(64), baselineRun: "b", keyCommit: "k", head: "h", confirm: "named" } as never;

describe("EC-10b the eval scores several cited lines (MS)", () => {
  it("MS1: found when the verdict is met and ALL cited lines are among the key's lines: R1 cites lines 3 and 4, the key lists 3 and 4: found, no wrong-evidence candidate; its AI detail holds both lines", () => {
    const r = scored("3, 4");
    const r1 = r.rows[0];
    expect([r1.final, r1.found, r1.wrongEvidence, r1.class]).toEqual(["met", true, false, "agree"]);
    expect(r1.ai).toMatchObject({ verdict: "met", line: 3, quote: "Kept pastry molds in order", lines: [{ line: 3, quote: "Kept pastry molds in order" }, { line: 4, quote: "Swept the floor" }] });
    expect(r.rows[1].ai!.lines).toBeUndefined(); // a single line: as before, no list
    expect(numbersOf([r])).toMatchObject({ falseMet: 0, keyMet: 2, found: 2 });
  });

  it("MS2: NOT found, and a wrong-evidence candidate, when one cited line is outside the key's lines: the key lists only line 3, the AI also cites line 4", () => {
    const r = scored("3");
    const r1 = r.rows[0];
    expect([r1.final, r1.found, r1.wrongEvidence]).toEqual(["met", false, true]);
    expect(numbersOf([r])).toMatchObject({ falseMet: 1, wrongEvidence: 1, keyMet: 2, found: 1 });
    expect(checkMarkdown({ info, results: [r], stopped: null, failed: [] })).toContain("wrong-evidence candidate");
  });

  it("MS3: a single cited line behaves exactly as before: R2 cites line 2 and the key lists 2: found; if the key listed 3 instead, it would be a candidate", () => {
    const r = scored("3, 4");
    expect([r.rows[1].found, r.rows[1].wrongEvidence]).toEqual([true, false]);
    const wrong = scored("3, 4", { ...REPLY_TWO, answers: [REPLY_TWO.answers[0], { requirement: 2, verdict: "met", entry: 5, quote: "Wrote Excel sheets" }] });
    expect([wrong.rows[1].found, wrong.rows[1].wrongEvidence]).toEqual([false, true]);
  });

  it("MS4: the report has the table 'Multi-line answers (read each one)' with exactly the answers that cite more than one line, and the info line under the bar", () => {
    const md = checkMarkdown({ info, results: [scored("3, 4")], stopped: null, failed: [] });
    expect(md).toContain("## Multi-line answers (read each one)");
    const table = md.slice(md.indexOf("## Multi-line answers (read each one)"));
    expect(table).toMatch(/\| pair-m \| R1 \| met \| 3, 4 \| CV line 3: "Kept pastry molds in order" ; CV line 4: "Swept the floor" \| met \(line 3\) \|/);
    expect(table).not.toMatch(/\| pair-m \| R2 \|/); // R2 cites one line
    expect(md).toContain("Answers resting on more than one line: 1 (of which met: 1).");
    // the per-requirement table shows every cited line: AI line "3, 4" and the quotes joined with " ; " (EC-10c: " | " is the cell separator; the old text had one cell too many)
    expect(md).toMatch(/\| pair-m \| R1 \| must \| met \| 3, 4 \| AI \| met \(line 3\) \| met \| CV line 3 \| 3, 4 \| "Kept pastry molds in order" ; "Swept the floor" \| Agree \|/);
  });

  it("MS5: with no multi-line answer the table says none and the info line says 0", () => {
    const single = { answers: [{ requirement: 1, verdict: "met", entry: 3, quote: "Kept pastry molds in order" }, REPLY_TWO.answers[1]], thrownAway: 0 };
    const md = checkMarkdown({ info, results: [scored("3", single)], stopped: null, failed: [] });
    expect(md).toContain("No answer rests on more than one line.");
    expect(md).toContain("Answers resting on more than one line: 0 (of which met: 0).");
  });

  it("MS6: extras per pair: 1 proven, and the dropped ones the route counted (a note under the per-pair table, only when an extra was proposed)", () => {
    const r = scored("3, 4");
    expect([r.extrasProven, r.extrasDropped]).toEqual([1, 0]);
    expect(checkMarkdown({ info, results: [r], stopped: null, failed: [] })).toContain("pair-m: extras proven 1, dropped 0.");
    const dropped = scored("3, 4", { ...REPLY_TWO, extrasDropped: 2 });
    expect([dropped.extrasProven, dropped.extrasDropped]).toEqual([1, 2]);
    const none = scored("3", { answers: [REPLY_TWO.answers[1], { ...REPLY_TWO.answers[1], requirement: 1, entry: 3, quote: "Kept pastry molds in order" }], thrownAway: 0 });
    expect(checkMarkdown({ info, results: [none], stopped: null, failed: [] })).not.toContain("extras proven");
  });
});
