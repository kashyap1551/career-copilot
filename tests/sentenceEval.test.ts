import { describe, expect, it } from "vitest";
import { toViewAnswers } from "@/lib/cv/checkBridge";
import { checkEveryCvKey } from "@/lib/engine/evalEveryCvKey";
import { checkMarkdown } from "@/lib/engine/evalEveryCvCheckReport";
import { planFor, scorePair, type PairResult } from "@/lib/engine/evalEveryCvCheckScore";
import { compareBaseline } from "@/lib/engine/evalEveryCvCompare";
import { baselineMarkdown, SENTENCES_HEADING } from "@/lib/engine/evalEveryCvReport";
import { joinedSentences } from "@/lib/engine/sentences";
import { skills } from "@/fixtures/skills";
import { CALL, pairInput, prop, req, type Spec } from "./support/checkEvalWorld";

// EC-9b (D-S1 option A): the eval scores one row per AD SENTENCE. The baseline eval and the check eval pair the key's sentences with the read requirements,
// the read requirements that carry the same words are one sentence with one answer, and the level comes from the page's own report, which counts the sentence
// once. Each report also says which requirements were joined. Invented data; every expectation is worked out by hand. No AI, no network.
//
// World S (the shape of a pair-06 ad: an "or" sentence read as two requirements). The CV, as the page numbers it:
//   1 Jane Sample
//   2 Wrote SQL queries for the till reports
//   3 Packed and shipped customer orders daily
//   4 Built Excel sheets for the shop
// The person has SQL (line 2) and Excel (line 4), both listed. The ad, in its own order (the number is the ad's place, from 1):
//   Q1 must  Two or more years in customer service or order handling   customer service (listed; the person lacks it)
//   Q2 must  Two or more years in customer service or order handling   order handling (not listed)
//   Q3 must  You write SQL queries.                                    SQL (listed, met on line 2)
//   Q4 nice  Excel is a plus.                                          Excel (listed, met on line 4)
// The key has 3 rows: R1 the sentence (met, line 3), R2 SQL (met, line 2), R3 Excel (met, line 4): Strong.
const WORDS = "Two or more years in customer service or order handling";
const S: Spec = {
  pair: "pair-s",
  cvLines: ["Jane Sample", "Wrote SQL queries for the till reports", "Packed and shipped customer orders daily", "Built Excel sheets for the shop"],
  proposals: [prop("SQL", "sql", true, 2, "Wrote SQL queries"), prop("Excel", "excel", true, 4, "Excel sheets")],
  reqs: [
    req(WORDS, "must", "customer-service"),
    req(WORDS, "must", "new:order-handling"),
    req("You write SQL queries.", "must", "sql"),
    req("Excel is a plus.", "nice", "excel"),
  ],
  key: [],
  unlisted: [{ id: "new:order-handling", name: "Order handling" } as never],
};
const KEY_TEXT = `R1 [must] "${WORDS}"\nverdict: met\ncv line(s): 3\nunsure:\nwhy:\n\nR2 [must] "You write SQL queries."\nverdict: met\ncv line(s): 2\nunsure:\nwhy:\n\nR3 [nice] "Excel is a plus."\nverdict: met\ncv line(s): 4\nunsure:\nwhy:`;
const AD_TEXT = `${WORDS}\nYou write SQL queries.\nExcel is a plus.`;
// The check sends ONE requirement for the sentence (R1, at the place of its first open piece, Q2) and answers it met on line 3.
const REPLY_S = { answers: [{ requirement: 1, verdict: "met", entry: 3, quote: "Packed and shipped customer orders" }], thrownAway: 0 };

function input() {
  const key = checkEveryCvKey(KEY_TEXT, AD_TEXT, S.cvLines.length);
  return pairInput({ ...S, key: [{ v: "none" }, { v: "none" }, { v: "none" }, { v: "none" }] }, { key });
}
function scoredS(): PairResult {
  const base = input();
  const { plan } = planFor(base);
  const bridged = toViewAnswers({ requirements: plan.requirements, entries: plan.entries }, REPLY_S);
  if (!bridged.ok) throw new Error("the invented reply is not readable");
  return scorePair({ ...base, call: CALL(2000, 1000), answered: { key: plan.key, answers: bridged.answers, thrownAway: 0, sent: plan.requirements.length } });
}
const info = { runId: "r", counted: false, dry: false, fingerprint: "f".repeat(64), requestHash: "h", instructionsLength: 2665, model: "m", readingVersion: "3", vocabulary: "v".repeat(64), baselineRun: "b", keyCommit: "k", head: "h", confirm: "named" } as never;

describe("EC-9b the eval scores one row per sentence (SE)", () => {
  it("SE1: the check sends ONE requirement for the sentence (at Q2, the first open piece) and its met answer makes R1 met on line 3, agree, 0 missing parts; the level is Strong, equal to the key's", () => {
    const base = input();
    expect(planFor(base).plan.requirements).toEqual([{ n: 1, index: 1, quote: WORDS, importance: "must" }]);
    const r = scoredS();
    expect(r.sent).toBe(1);
    expect(r.rows.map((x) => [x.id, x.final, x.finalLine, x.class, x.missingParts])).toEqual([
      ["R1", "met", 3, "agree", 0],
      ["R2", "met", 2, "agree", 0],
      ["R3", "met", 4, "agree", 0],
    ]);
    expect([r.keyLevel, r.checkLevel, r.levelVsKey]).toEqual(["strong", "strong", "equal"]);
    // R1's source is the AI (one of its pieces was answered by the check); the key line 3 is the line the AI cited: found, no wrong evidence
    expect(r.rows[0]).toMatchObject({ source: "AI", found: true, wrongEvidence: false, falseMetA: false });
    expect(r.rows[0].ai).toMatchObject({ verdict: "met", line: 3 });
  });

  it("SE2: the pair says which requirements were joined: Q1 and Q2, an 'or' sentence, a must, and what it came out as (met)", () => {
    expect(scoredS().sentences).toEqual([{ ids: ["Q1", "Q2"], words: WORDS, kind: "or", importance: "must", verdict: "met" }]);
  });

  it("SE3: before the check the sentence is not judged (customer service: none by the list, order handling: not judged -> an 'or' sentence is not judged): could not judge, 'At best' in the label", () => {
    const r = scoredS();
    expect(r.labelBefore).toBe("At best Strong (skills only; 1 must-have not judged)");
    const before = compareBaseline({ pair: "pair-s", crossLanguage: false, key: input().key, cvLines: S.cvLines, cv: input().cv, ad: input().ad, skills, withKept: true });
    expect(before.rows[0].today).toEqual({ kind: "unjudged" });
    expect(before.rows[0].class).toBe("could-not-judge");
    expect(before.sentences).toEqual([{ ids: ["Q1", "Q2"], words: WORDS, kind: "or", importance: "must", verdict: "notJudged" }]);
  });

  it("SE4: the check report has a table of the sentences joined, by requirement ids ('Q1 + Q2'), with kind, weight and result; the words are not printed", () => {
    const md = checkMarkdown({ info, results: [scoredS()], stopped: null, failed: [] });
    expect(md).toContain(SENTENCES_HEADING);
    expect(md).toMatch(/\| pair-s \| Q1 \+ Q2 \| or \| must \| met \|/);
    expect(md.slice(md.indexOf(SENTENCES_HEADING))).not.toContain("customer service");
  });

  it("SE8: the AI finds nothing for the sentence (none): the 'or' sentence is none, so R1 is ONE missing part (not two, one for each read requirement), a false missing against the key, and the level is Good, one step under the key's", () => {
    const base = input();
    const { plan } = planFor(base);
    const bridged = toViewAnswers({ requirements: plan.requirements, entries: plan.entries }, { answers: [{ requirement: 1, verdict: "none", entry: null, quote: null }], thrownAway: 0 });
    if (!bridged.ok) throw new Error("the invented reply is not readable");
    const r = scorePair({ ...base, call: CALL(2000, 1000), answered: { key: plan.key, answers: bridged.answers, thrownAway: 0, sent: plan.requirements.length } });
    expect([r.rows[0].final, r.rows[0].class, r.rows[0].missingParts]).toEqual(["missing", "false-missing", 1]);
    expect([r.keyLevel, r.checkLevel, r.levelVsKey]).toEqual(["strong", "good", "weaker"]);
    expect(r.sentences[0].verdict).toBe("none");
  });

  it("SE5: with no sentence joined the report says so (the table is never silently left out)", () => {
    const base = pairInput({ ...S, reqs: [S.reqs[2], S.reqs[3]], key: [{ v: "met", lines: "2" }, { v: "met", lines: "4" }] });
    const r = scorePair({ ...base, call: null, answered: null, failure: null });
    expect(r.sentences).toEqual([]);
    expect(checkMarkdown({ info, results: [r], stopped: null, failed: [] })).toContain("No ad sentence was read as several requirements.");
  });

  it("SE6: the baseline report has the same table", () => {
    const b = input();
    const pair = compareBaseline({ pair: "pair-s", crossLanguage: false, key: b.key, cvLines: S.cvLines, cv: b.cv, ad: b.ad, skills, withKept: true });
    const md = baselineMarkdown({ info: { runId: "r", fingerprint: "f".repeat(64), keyCommit: "k", vocabulary: "v".repeat(64), dry: false }, pairs: [pair], calls: [], stopped: null, failed: [] });
    expect(md).toContain(SENTENCES_HEADING);
    expect(md).toMatch(/\| pair-s \| Q1 \+ Q2 \| or \| must \| not judged \|/);
  });

  it("SE7: joinedSentences lists only the sentences of two or more requirements, by place from 1, with the kind and weight (what --fingerprint prints, no answers needed)", () => {
    const out = joinedSentences([req("A or B", "must", "sql"), req("Alone.", "must", "sql"), req("A or B", "nice", "excel"), req("C and D", "nice", "sql"), req("C and D", "nice", "excel"), req("C and D", "nice", "python")]);
    expect(out).toEqual([
      { ids: ["Q1", "Q3"], words: "A or B", kind: "or", importance: "must" },
      { ids: ["Q4", "Q5", "Q6"], words: "C and D", kind: "all", importance: "nice" },
    ]);
  });
});
