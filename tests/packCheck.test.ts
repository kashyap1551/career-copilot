import { describe, expect, it } from "vitest";
import { skills } from "@/fixtures/skills";
import { checkPack, packIsEmpty, type PackReason } from "@/lib/engine/packCheck";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";
import { answer, GERMAN, L3, L4, point, question, REQUEST } from "./support/packWorld";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md section 5): the checks P1 to P8. Every verdict worked out by hand from the plan's table and the invented
// material of tests/support/packWorld.ts, before lib/engine/packCheck.ts existed. A failing item is dropped, never repaired.

const run = (a: Partial<PackAnswer>, request: PackRequest = REQUEST) => checkPack(answer(a), request, skills);
const reasons = (a: Partial<PackAnswer>, request: PackRequest = REQUEST): PackReason[] => run(a, request).dropped.map((d) => d.reason);
// One point alone, inside a good question.
const pointVerdict = (p: ReturnType<typeof point>, request: PackRequest = REQUEST) => {
  const out = run({ questions: [question("How do you write SQL queries?", [p])] }, request);
  return out.pack.questions.length === 1 ? "ok" : out.dropped[0].reason;
};
const askVerdict = (text: string, request: PackRequest = REQUEST) => {
  const out = run({ ask: [text] }, request);
  return out.pack.ask.length === 1 ? "ok" : out.dropped[0].reason;
};

describe("P1: the cited line is one that was sent, and the quote stands in it", () => {
  const p = (line: number, quote: string) => pointVerdict(point("Speak about the weekly report.", line, quote));
  it("PC1: the quote on its line passes, case and spacing aside", () => {
    expect(p(3, "Wrote SQL queries")).toBe("ok");
    expect(p(3, "wrote   sql QUERIES")).toBe("ok");
    expect(p(4, L4)).toBe("ok");
  });
  it("PC2: a line that was not sent, a quote from the other line, words that are nowhere, a quote with no real word, an empty quote", () => {
    expect(p(9, "Wrote SQL queries")).toBe("bad-citation");
    expect(p(3, "monthly charts")).toBe("bad-citation");
    expect(p(3, "Wrote many SQL queries")).toBe("bad-citation");
    expect(p(3, "the")).toBe("bad-citation");
    expect(p(3, "")).toBe("bad-citation");
  });
});

describe("P2: every number or date stands in a sent CV line or in the ad's words", () => {
  it("PC3: a new number or year drops; 12 stands on line 4 and passes, also written as a word", () => {
    expect(pointVerdict(point("Say that you wrote 40 queries."))).toBe("new-number");
    expect(pointVerdict(point("Say what you did in 2024."))).toBe("new-number");
    expect(pointVerdict(point("Speak about the 12 charts.", 4, "12 monthly charts"))).toBe("ok");
    expect(pointVerdict(point("Speak about the twelve charts.", 4, "12 monthly charts"))).toBe("ok");
    expect(askVerdict("What happens in the first 90 days?")).toBe("new-number");
  });
});

describe("P3: a tool or skill from our list is named only if the CV lines or the ad's words name it", () => {
  it("PC4: Python is in neither; Tableau is in the ad's words", () => {
    expect(askVerdict("Does the team work with Python?")).toBe("new-skill");
    expect(askVerdict("Does the team work with Tableau?")).toBe("ok");
    expect(askVerdict("Does the team work with SQL?")).toBe("ok");
  });
});

describe("P4: no new employer or other name", () => {
  it("PC5: English: a capitalised word inside a sentence that is nowhere in the material drops; sentence starts, 'I' and the company's name pass", () => {
    expect(askVerdict("How does the team compare with Brightwater?")).toBe("new-name");
    expect(askVerdict("Which ETL steps does the team run?")).toBe("new-name");
    expect(askVerdict("What would I do for Imaginary Harbour? Which reports come first?")).toBe("ok");
    expect(askVerdict("Brightwater is your rival, is it?")).toBe("ok"); // the first word of a sentence: the stated limit
  });
  it("PC6: a company form with a new name drops in English; the company's own passes", () => {
    expect(askVerdict("Is it like working at Nordwind GmbH?")).toBe("new-name");
    expect(askVerdict("Nordwind Ltd is near, is that right?")).toBe("new-name");
    expect(askVerdict("What is new at Imaginary Harbour Ltd?")).toBe("ok");
  });
  it("PC7: German ad: German nouns pass; a name with a company form that is nowhere drops", () => {
    expect(askVerdict("Welche Aufgaben hat das Team in der ersten Woche?", GERMAN)).toBe("ok");
    expect(askVerdict("Ist es wie bei der Nordwind GmbH?", GERMAN)).toBe("new-name");
    expect(askVerdict("Was ist neu bei der Erfundene Hafen GmbH?", GERMAN)).toBe("ok");
  });
});

describe("P5: in points and 'why me', a role or result word must stand in the cited line", () => {
  it("PC8: 'led' and 'expert' are not on line 3", () => {
    expect(pointVerdict(point("Say that you led the review."))).toBe("new-claim"); // "review", not "reporting" (which P3 dropped first until CR-34 made it a general word)
    expect(reasons({ whyMe: [point("You are an expert in SQL queries.")] })).toEqual(["new-claim"]);
  });
  it("PC9: a claim word that the cited line has passes", () => {
    const request: PackRequest = { ...REQUEST, lines: [{ n: 3, text: "Led the weekly SQL review" }] };
    expect(pointVerdict(point("Say how you led the review.", 3, "Led the weekly SQL review"), request)).toBe("ok");
  });
});

describe("P6: a gap names a missing must-have that was sent, once", () => {
  const gap = (requirement: number, line: number | null = null, quote: string | null = null, advice = "Say plainly that your CV does not show it yet.") => ({ requirement, advice, line, quote });
  it("PC10: requirement 2 (missing) and 3 (partly met, so not met) pass; a met one, a nice-to-have and an unknown number are not gaps", () => {
    expect(run({ gaps: [gap(2), gap(3, 4, "monthly charts")] }).pack.gaps.map((g) => g.requirement)).toEqual([2, 3]);
    expect(reasons({ gaps: [gap(1), gap(4), gap(9)] })).toEqual(["not-a-gap", "not-a-gap", "not-a-gap"]);
  });
  it("PC11: a second advice for the same must-have drops; a cited line must pass P1, and line and quote go together", () => {
    expect(reasons({ gaps: [gap(2), gap(2)] })).toEqual(["repeated-gap"]);
    expect(reasons({ gaps: [gap(2, 4, "SQL queries")] })).toEqual(["bad-citation"]);
    expect(reasons({ gaps: [gap(2, 4, null)] })).toEqual(["bad-citation"]);
    expect(reasons({ gaps: [gap(2, null, "monthly charts")] })).toEqual(["bad-citation"]);
  });
  it("PC12: the advice is checked like other text, but may say 'lead' (it is no claim about a line)", () => {
    expect(reasons({ gaps: [gap(2, null, null, "Take the 6 week course.")] })).toEqual(["new-number"]);
    expect(reasons({ gaps: [gap(2, null, null, "Say that Python is close to it.")] })).toEqual(["new-skill"]);
    expect(run({ gaps: [gap(2, null, null, "Say which lead you would follow to learn Power BI.")] }).pack.gaps).toHaveLength(1);
  });
});

describe("P7: a question needs a point that passed", () => {
  it("PC13: every point bad: each point drops, then the question", () => {
    const out = run({ questions: [question("How do you write SQL queries?", [point("x y", 9, "Wrote SQL queries"), point("x y", 3, "monthly charts")])] });
    expect(out.pack.questions).toEqual([]);
    expect(out.dropped.map((d) => [d.part, d.reason])).toEqual([["point", "bad-citation"], ["point", "bad-citation"], ["question", "no-point"]]);
  });
  it("PC14: a bad question text drops the question as one item, its points uncounted; one good point keeps a question", () => {
    expect(run({ questions: [question("How would you use Python?")] }).dropped).toEqual([{ part: "question", reason: "new-skill" }]);
    const out = run({ questions: [question("How do you write SQL queries?", [point("Speak about the weekly report."), point("Say you wrote 40 queries.")])] });
    expect(out.pack.questions[0].points).toEqual([point("Speak about the weekly report.")]);
    expect(out.dropped).toEqual([{ part: "point", reason: "new-number" }]);
  });
  it("PC15: an empty text drops", () => {
    expect(reasons({ questions: [question("   ")], ask: [""], whyMe: [point("")] })).toEqual(["empty", "empty", "empty"]);
  });
});

describe("P8: counts: the extra items are dropped", () => {
  const many = (n: number) => Array.from({ length: n }, () => question("How do you write SQL queries?"));
  it("PC16: 12 good questions keep the first 10; 4 points keep 3", () => {
    const out = run({ questions: many(12) });
    expect([out.pack.questions.length, out.dropped.map((d) => d.reason)]).toEqual([10, ["over-count", "over-count"]]);
    const p = Array.from({ length: 4 }, () => point("Speak about the weekly report."));
    const four = run({ questions: [question("How do you write SQL queries?", p)] });
    expect([four.pack.questions[0].points.length, four.dropped]).toEqual([3, [{ part: "point", reason: "over-count" }]]);
  });
  it("PC17: 3 questions for the employer, 5 'why me' points, 8 gaps", () => {
    const out = run({ ask: Array.from({ length: 4 }, () => "What does a week look like?"), whyMe: Array.from({ length: 6 }, () => point("You wrote SQL queries.")) });
    expect([out.pack.ask.length, out.pack.whyMe.length, out.dropped.length]).toEqual([3, 5, 2]);
    const request: PackRequest = { ...REQUEST, requirements: Array.from({ length: 9 }, (_, i) => ({ id: i + 1, text: "You know Power BI.", importance: "must" as const, result: "missing" as const, lines: [] })) };
    const gaps = run({ gaps: Array.from({ length: 9 }, (_, i) => ({ requirement: i + 1, advice: "Say that your CV does not show it.", line: null, quote: null })) }, request);
    expect([gaps.pack.gaps.length, gaps.dropped]).toEqual([8, [{ part: "gap", reason: "over-count" }]]);
  });
  it("PC18: only what passed counts: a dropped question does not use up a place", () => {
    const out = run({ questions: [question("How would you use Python?"), ...many(10)] });
    expect(out.pack.questions).toHaveLength(10);
    expect(out.dropped.map((d) => d.reason)).toEqual(["new-skill"]);
  });
});

describe("the checks as a whole", () => {
  it("PC19: nothing passed is told apart from a pack with something in it; the input is not changed", () => {
    expect(packIsEmpty(run({}).pack)).toBe(true);
    expect(packIsEmpty(run({ ask: ["What does a week look like?"] }).pack)).toBe(false);
    const a = answer({ questions: [question("How would you use Python?")], ask: [""] });
    const copy = structuredClone([a, REQUEST]);
    checkPack(a, REQUEST, skills);
    expect([a, REQUEST]).toEqual(copy);
  });
  it("PC20: checking what passed once more changes nothing", () => {
    const first = run({ questions: [question("How do you write SQL queries?")], ask: ["What does a week look like?"], whyMe: [point("You wrote SQL queries.", 3, L3)], gaps: [{ requirement: 2, advice: "Say that your CV does not show Power BI yet.", line: null, quote: null }] });
    expect(first.dropped).toEqual([]);
    expect(checkPack(first.pack, REQUEST, skills)).toEqual({ pack: first.pack, dropped: [] });
  });
});
