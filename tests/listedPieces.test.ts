import { describe, expect, it } from "vitest";
import { profileReport } from "@/app/fitReport";
import { skills } from "@/fixtures/skills";
import { buildCheckInput } from "@/lib/ai/checkInput";
import { toViewAnswers } from "@/lib/cv/checkBridge";
import { buildCheckPlan } from "@/lib/cv/checkPlan";
import { engineView, type KeptEntry, type ViewAnswer } from "@/lib/cv/engineView";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import type { CvSkill } from "@/lib/engine/fromCv";
import type { Job, Requirement } from "@/lib/engine/types";

// EC-11b (owner decision 2026-12-01: "AI decides listed pieces too", D-S1 amendment): in an ad sentence that IS sent to the check (it has at least one piece
// the skill list cannot judge), the check's proven answer also decides every piece the skill list judged "none". A piece the list judged "met" is never lowered.
// A sentence whose pieces are all listed is not sent. What is sent is NOT changed. Invented data, fake answers, no AI; every expectation is worked out by hand.
//
// The CV, as the page numbers it: 1 Jane Sample, 2 Wrote SQL queries for the weekly report, 3 Packed and shipped customer orders in a warehouse, 4 Built Excel
// sheets for the monthly report, 5 Wrote Python scripts for data cleaning. The ad sentences: "Knowledge of SQL and wound care" (an "all" sentence: piece 1 is the
// listed skill sql, piece 2 is the unlisted skill wound care) and "Knowledge of SQL or wound care" (the same as an "or" sentence). Only piece 2 is sent.
const LINES = [
  "Jane Sample",
  "Wrote SQL queries for the weekly report",
  "Packed and shipped customer orders in a warehouse",
  "Built Excel sheets for the monthly report",
  "Wrote Python scripts for data cleaning",
];
const P: CvSkill[] = [
  { name: "SQL", skillId: "sql", listed: true, line: 2, quote: "Wrote SQL queries", label: "named" },
  { name: "Excel", skillId: "excel", listed: true, line: 4, quote: "Built Excel sheets", label: "named" },
  { name: "Python", skillId: "python", listed: true, line: 5, quote: "Wrote Python scripts", label: "named" },
];
const person = (...ids: string[]) => buildProfile(LINES, P, { ...initialConfirm(P), keptIds: ids }, skills);

const req = (quote: string, importance: "must" | "nice", ...skillIds: string[]): Requirement => ({ quote, importance, skillIds });
const job = (requirements: Requirement[]): Job => ({
  id: "invented-ad",
  title: "Warehouse Assistant",
  company: "Brindle Logistics",
  source: null,
  constraints: { languages: [], location: null, remote: null, minYears: null, startDate: null, otherConditions: [] },
  requirements,
});

const ALL = "Knowledge of SQL and wound care";
const OR = "Knowledge of SQL or wound care";
const group = (words: string) => job([req(words, "must", "sql"), req(words, "must", "new:wound-care")]);

const LINE3: KeptEntry = { name: "CV line 3", skillId: "line:3", evidence: { line: 3, text: LINES[2] }, inferred: false };
const LINE4: KeptEntry = { name: "CV line 4", skillId: "line:4", evidence: { line: 4, text: LINES[3] }, inferred: false };
// The answer is for the piece that was SENT: piece 2, the place 1 in the ad's list.
const answer = (verdict: ViewAnswer["verdict"], more = false): ViewAnswer =>
  verdict === "none"
    ? { index: 1, verdict, entry: null, quote: null }
    : { index: 1, verdict, entry: LINE3, quote: "Packed and shipped customer orders", ...(more ? { more: [{ entry: LINE4, quote: "Built Excel sheets" }] } : {}) };

const sentenceOf = (j: Job, who: ReturnType<typeof person>, answers: ViewAnswer[]) => engineView(j, who, { answers, sentences: true }).sentences![0];
const shape = (sv: ReturnType<typeof sentenceOf>) => sv.pieces.map((p) => [p.source, p.verdict, p.evidence?.line ?? null]);

describe("EC-11b the check also decides the pieces the list judged none (LP)", () => {
  it("LP1 (T1): an 'all' sentence, piece 1 listed and judged none, piece 2 met by the check on lines 3 and 4 -> the sentence is met; both pieces say AI with the lines; 1 of 1 must met, Strong", () => {
    const j = group(ALL);
    const who = person(); // sql is not on the profile: the list says none for piece 1
    const sv = sentenceOf(j, who, [answer("met", true)]);
    expect(sv.verdict).toBe("met");
    expect(shape(sv)).toEqual([["AI", "met", 3], ["AI", "met", 3]]);
    expect(sv.pieces.map((p) => p.more?.map((m) => m.entry.evidence.line))).toEqual([[4], [4]]);
    const r = profileReport(j, who, skills, [], { answers: [answer("met", true)] });
    expect(r.counts).toEqual({ mustsMet: 1, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.level).toBe("strong");
    expect(r.aiRows).toHaveLength(1);
    expect(r.aiRows![0].verdict).toBe("met");
    expect(r.aiRows![0].text).toContain('CV line 3: "Packed and shipped customer orders"');
    expect(r.aiRows![0].text).toContain('CV line 4: "Built Excel sheets"');
  });

  it("LP2 (T2): the same sentence with the check's answer partly -> partly, which counts as missing (0 of 1, Good); with none -> none (0 of 1, Good); the pieces say AI", () => {
    const j = group(ALL);
    const who = person();
    const partly = sentenceOf(j, who, [answer("partly")]);
    expect([partly.verdict, ...shape(partly).flat()]).toEqual(["partly", "AI", "partly", 3, "AI", "partly", 3]);
    const none = sentenceOf(j, who, [answer("none")]);
    expect([none.verdict, ...shape(none).flat()]).toEqual(["none", "AI", "none", null, "AI", "none", null]);
    for (const verdict of ["partly", "none"] as const) {
      const r = profileReport(j, who, skills, [], { answers: [answer(verdict)] });
      expect([r.counts.mustsMet, r.counts.mustsTotal, r.level]).toEqual([0, 1, "good"]);
    }
  });

  it("LP3 (T3): an 'all' sentence, piece 1 listed and MET (line 2), piece 2 none by the check -> not met (partly); piece 1 stays met by the list on line 2 (never lowered)", () => {
    const j = group(ALL);
    const who = person("sql");
    const sv = sentenceOf(j, who, [answer("none")]);
    expect(sv.verdict).toBe("partly"); // one piece met, one none
    expect(shape(sv)).toEqual([["list", "met", 2], ["AI", "none", null]]);
    const r = profileReport(j, who, skills, [], { answers: [answer("none")] });
    expect([r.counts.mustsMet, r.counts.mustsTotal, r.level]).toEqual([0, 1, "good"]);
  });

  it("LP4 (T4): an 'or' sentence, piece 1 listed and met, piece 2 none by the check -> met; piece 1 stays met", () => {
    const j = group(OR);
    const who = person("sql");
    const sv = sentenceOf(j, who, [answer("none")]);
    expect(sv.verdict).toBe("met");
    expect(shape(sv)).toEqual([["list", "met", 2], ["AI", "none", null]]);
    const r = profileReport(j, who, skills, [], { answers: [answer("none")] });
    expect([r.counts.mustsMet, r.counts.mustsTotal, r.level]).toEqual([1, 1, "strong"]);
  });

  it("LP5 (T5): an 'or' sentence, piece 1 listed and none, piece 2 met by the check -> met; both pieces say AI on line 3", () => {
    const j = group(OR);
    const who = person();
    const sv = sentenceOf(j, who, [answer("met")]);
    expect(sv.verdict).toBe("met");
    expect(shape(sv)).toEqual([["AI", "met", 3], ["AI", "met", 3]]);
    const r = profileReport(j, who, skills, [], { answers: [answer("met")] });
    expect([r.counts.mustsMet, r.counts.mustsTotal, r.level]).toEqual([1, 1, "strong"]);
  });

  it("LP6 (T6): an 'or' sentence, piece 1 listed and none, piece 2 none by the check -> none; both pieces say AI, none", () => {
    const j = group(OR);
    const who = person();
    const sv = sentenceOf(j, who, [answer("none")]);
    expect(sv.verdict).toBe("none");
    expect(shape(sv)).toEqual([["AI", "none", null], ["AI", "none", null]]);
    const r = profileReport(j, who, skills, [], { answers: [answer("none")] });
    expect([r.counts.mustsMet, r.counts.mustsTotal, r.level]).toEqual([0, 1, "good"]);
  });

  it("LP7 (T7): a sentence whose pieces are ALL listed is not sent, one piece none: nothing to send, partly, the row is missing, no AI row", () => {
    const words = "Knowledge of SQL and Excel";
    const j = job([req(words, "must", "sql"), req(words, "must", "excel")]);
    const who = person("sql");
    expect(buildCheckPlan(j, who, skills, null).requirements).toEqual([]);
    expect(sentenceOf(j, who, []).verdict).toBe("partly"); // sql met, excel none
    const r = profileReport(j, who, skills, []);
    expect([r.counts.mustsMet, r.counts.mustsTotal, r.level]).toEqual([0, 1, "good"]);
    expect(r.rows.map((x) => x.status)).toEqual(["missing"]);
    expect(r.aiRows ?? []).toEqual([]);
  });

  it("LP8 (T8): a single listed requirement outside any sentence, judged none, is not sent and stays missing, as before", () => {
    const j = job([req("You write SQL queries.", "must", "sql")]);
    const who = person();
    expect(buildCheckPlan(j, who, skills, null).requirements).toEqual([]);
    const r = profileReport(j, who, skills, []);
    expect([r.counts.mustsMet, r.counts.mustsTotal]).toEqual([0, 1]);
    expect(r.rows.map((x) => x.status)).toEqual(["missing"]);
  });

  it("LP9 (T9): the check says met but its proof fails (the quote is not on the line): the answer is thrown away, so piece 1 stays none by the list and nothing becomes met", () => {
    const j = group(ALL);
    const who = person();
    const plan = buildCheckPlan(j, who, skills, null);
    const bridged = toViewAnswers({ requirements: plan.requirements, entries: plan.entries }, { answers: [{ requirement: 1, verdict: "met", entry: 3, quote: "Welded a steel rocket", }], thrownAway: 0 });
    if (!bridged.ok) throw new Error("not read");
    expect([bridged.answers.length, bridged.thrownAway]).toEqual([0, 1]);
    const sv = sentenceOf(j, who, bridged.answers);
    expect(sv.verdict).toBe("none");
    expect(shape(sv)).toEqual([["list", "none", null], ["not judged", "notJudged", null]]);
    const r = profileReport(j, who, skills, [], { answers: bridged.answers, thrownAway: bridged.thrownAway });
    expect([r.counts.mustsMet, r.counts.mustsTotal]).toEqual([0, 1]);
  });

  it("LP10 (T10): what is sent for an invented sentence is exactly the same as before: ONE requirement (the sentence's words, once, from its unlisted piece) and the five CV lines; a listed-only sentence is not in it", () => {
    const j = job([req(ALL, "must", "sql"), req(ALL, "must", "new:wound-care"), req("You know Python.", "must", "python")]);
    const plan = buildCheckPlan(j, person(), skills, null);
    expect(plan.requirements).toEqual([{ n: 1, index: 1, quote: ALL, importance: "must" }]);
    expect(buildCheckInput(plan.requirements, plan.entries)).toBe(
      [
        "Requirements:",
        'R1 "Knowledge of SQL and wound care"',
        "CV entries:",
        'E1 | CV line 1 | "Jane Sample"',
        'E2 | CV line 2 | "Wrote SQL queries for the weekly report"',
        'E3 | CV line 3 | "Packed and shipped customer orders in a warehouse"',
        'E4 | CV line 4 | "Built Excel sheets for the monthly report"',
        'E5 | CV line 5 | "Wrote Python scripts for data cleaning"',
      ].join("\n"),
    );
  });

  it("LP11 (T11): the label counts the sentence ONCE: two pieces say AI but '1 must-have judged by AI', and one AI row", () => {
    const j = group(ALL);
    const r = profileReport(j, person(), skills, [], { answers: [answer("met")] });
    expect(r.fitLabel).toBe("Strong (skills only; 1 must-have judged by AI)");
    expect(r.aiRows).toHaveLength(1);
    expect(engineView(j, person(), { answers: [answer("met")], sentences: true }).aiJudged).toHaveLength(1);
  });
});
