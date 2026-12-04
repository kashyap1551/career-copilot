import { describe, expect, it } from "vitest";
import { skills } from "@/fixtures/skills";
import { compareBaseline, compareLevels } from "@/lib/engine/evalEveryCvCompare";
import { checkEveryCvKey, everyCvKeyLevel } from "@/lib/engine/evalEveryCvKey";
import type { CvSkill } from "@/lib/engine/fromCv";
import type { Requirement } from "@/lib/engine/types";
import { prop, req } from "./support/checkEvalWorld";

// EC-9e (D-U1, decided by the owner on 2026-11-30): the RANGE RULE for unsure must rows in the level comparison. The key level as written (worst case: an unsure
// must counts as the verdict the owner wrote, partly counts as missing) stays; the BEST case reads every unsure must as met. The product is "stronger" only
// when it is stronger than the best case, "weaker" only when it is weaker than the worst case, otherwise "equal" (inside the key's own doubt). The strict
// comparison (today's way) is kept beside it. Invented data; every level is worked out by hand from the fit rules (0 missing musts Strong, 1 Good, 2 Stretch,
// 3 or more Long shot; nice-to-haves never count).
//
// World: a CV of five lines, each one a listed skill (line 2 SQL, 3 Excel, 4 Python, 5 MySQL, 6 PostgreSQL). The ad has five listed musts in that order (R1 to
// R5). The product has the first k of the five skills ticked, so it misses 5 - k musts: k=5 Strong, 4 Good, 3 Stretch, 2 Long shot.
const LINES = ["Jane Sample", "Wrote SQL queries weekly", "Built Excel sheets monthly", "Wrote Python scripts daily", "Tuned MySQL databases", "Ran PostgreSQL backups"];
const ALL: CvSkill[] = [
  prop("SQL", "sql", true, 2, "Wrote SQL queries"),
  prop("Excel", "excel", true, 3, "Built Excel sheets"),
  prop("Python", "python", true, 4, "Wrote Python scripts"),
  prop("MySQL", "mysql", true, 5, "Tuned MySQL"),
  prop("PostgreSQL", "postgresql", true, 6, "Ran PostgreSQL"),
];
const MUSTS: Requirement[] = [
  req("You write SQL queries.", "must", "sql"),
  req("You know Excel.", "must", "excel"),
  req("You write Python.", "must", "python"),
  req("You run MySQL.", "must", "mysql"),
  req("You run PostgreSQL.", "must", "postgresql"),
];
type Row = { tag: "must" | "nice"; quote: string; v: "met" | "partly" | "none"; lines?: string; unsure?: boolean };
const keyRows = (verdicts: { v: Row["v"]; unsure?: boolean }[]): Row[] =>
  verdicts.map((x, i) => ({ tag: "must", quote: MUSTS[i].quote, v: x.v, lines: x.v === "none" ? "" : String(i + 2), unsure: x.unsure }));

function run(k: number, rows: Row[], opts: { extraReqs?: Requirement[]; conditionQuote?: string } = {}) {
  const reqs = [...MUSTS, ...(opts.extraReqs ?? [])];
  const adText = [...reqs.map((r) => r.quote), ...(opts.conditionQuote ? [opts.conditionQuote] : [])].join("\n");
  const keyText = rows.map((r, i) => `R${i + 1} [${r.tag}] "${r.quote}"\nverdict: ${r.v}\ncv line(s): ${r.lines ?? ""}\nunsure:${r.unsure ? " yes" : ""}\nwhy:`).join("\n\n");
  const key = checkEveryCvKey(keyText, adText, LINES.length);
  if (key.state !== "complete" || key.problems.length > 0) throw new Error(`invented key not complete: ${JSON.stringify(key.problems)}`);
  const conditions = opts.conditionQuote ? [{ quote: opts.conditionQuote }] : [];
  return compareBaseline({
    pair: "pair-r",
    crossLanguage: false,
    key,
    cvLines: LINES,
    cv: { skills: ALL.slice(0, k), removed: [], duplicates: 0, unlisted: [] },
    ad: {
      job: { id: "r", title: "Invented", company: null, source: null, constraints: { languages: [], location: null, remote: null, minYears: null, startDate: null, otherConditions: conditions }, requirements: reqs },
      removed: [], moved: [], unlisted: [], notCounted: [],
    },
    skills,
    withKept: true,
  });
}
// the pair-09 shape: R1 to R3 met, R4 partly (unsure), R5 partly. Worst case: 2 missing = Stretch. Best case (R4 read as met): 1 missing = Good.
const PAIR09 = keyRows([{ v: "met" }, { v: "met" }, { v: "met" }, { v: "partly", unsure: true }, { v: "partly" }]);

describe("EC-9e the range rule for unsure must rows (LR)", () => {
  it("LR0: compareLevels, by hand: today Good, key worst Stretch, key best Good -> range equal, strict stronger; the other ranks follow the same two walls", () => {
    expect(compareLevels("good", "stretch", "good")).toEqual({ range: "equal", strict: "stronger" });
    expect(compareLevels("strong", "stretch", "good")).toEqual({ range: "stronger", strict: "stronger" });
    expect(compareLevels("stretch", "stretch", "good")).toEqual({ range: "equal", strict: "equal" });
    expect(compareLevels("longShot", "stretch", "good")).toEqual({ range: "weaker", strict: "weaker" });
    expect(compareLevels("good", "good", "good")).toEqual({ range: "equal", strict: "equal" });
    expect(compareLevels(null, "good", "good")).toEqual({ range: "not comparable", strict: "not comparable" });
    expect(compareLevels("good", "no-level", "no-level")).toEqual({ range: "not comparable", strict: "not comparable" });
    expect(compareLevels("good", null, null)).toEqual({ range: "not comparable", strict: "not comparable" });
  });

  it("LR1 (a): the pair-09 key (R4 partly unsure): worst case Stretch, best case Good; the product at Good is EQUAL by the range rule and STRONGER by the strict one", () => {
    const p = run(4, PAIR09);
    expect([p.keyLevel, p.keyLevelBest, p.today.level]).toEqual(["stretch", "good", "good"]);
    expect([p.levelVsKey, p.levelVsKeyStrict]).toEqual(["equal", "stronger"]);
  });

  it("LR2 (b): the same key, the product at Strong: stronger by both", () => {
    const p = run(5, PAIR09);
    expect([p.today.level, p.levelVsKey, p.levelVsKeyStrict]).toEqual(["strong", "stronger", "stronger"]);
  });

  it("LR3 (c): the same key, the product at Stretch: equal by both", () => {
    const p = run(3, PAIR09);
    expect([p.today.level, p.levelVsKey, p.levelVsKeyStrict]).toEqual(["stretch", "equal", "equal"]);
  });

  it("LR4 (d): the same key, the product at Long shot: weaker by both", () => {
    const p = run(2, PAIR09);
    expect([p.today.level, p.levelVsKey, p.levelVsKeyStrict]).toEqual(["longShot", "weaker", "weaker"]);
  });

  it("LR5 (e): a key with no unsure row: the best case is the worst case, the range answer is the strict answer (Good against Stretch: stronger; Stretch against Stretch: equal)", () => {
    const key = keyRows([{ v: "met" }, { v: "met" }, { v: "met" }, { v: "partly" }, { v: "partly" }]);
    const a = run(4, key);
    expect([a.keyLevel, a.keyLevelBest, a.levelVsKey, a.levelVsKeyStrict]).toEqual(["stretch", "stretch", "stronger", "stronger"]);
    const b = run(3, key);
    expect([b.levelVsKey, b.levelVsKeyStrict]).toEqual(["equal", "equal"]);
  });

  it("LR6 (f): an unsure NICE row changes nothing (nice-to-haves never count): the best case and both answers are what LR1 gave", () => {
    const nice = req("You know NoSQL.", "nice", "nosql");
    const rows: Row[] = [...PAIR09, { tag: "nice", quote: nice.quote, v: "partly", lines: "2", unsure: true }];
    const p = run(4, rows, { extraReqs: [nice] });
    expect([p.keyLevel, p.keyLevelBest, p.levelVsKey, p.levelVsKeyStrict]).toEqual(["stretch", "good", "equal", "stronger"]);
    expect(p.today.level).toBe("good");
  });

  it("LR7 (g): two unsure musts (a pair-04 shape): R2 partly and R3 none, both unsure; worst case 2 missing = Stretch, best case 0 = Strong. The product at Stretch is equal by both; at Strong it is EQUAL by the range rule and stronger by the strict one", () => {
    const key = keyRows([{ v: "met" }, { v: "partly", unsure: true }, { v: "none", unsure: true }, { v: "met" }, { v: "met" }]);
    const at3 = run(3, key);
    expect([at3.keyLevel, at3.keyLevelBest, at3.levelVsKey, at3.levelVsKeyStrict]).toEqual(["stretch", "strong", "equal", "equal"]);
    const at5 = run(5, key);
    expect([at5.levelVsKey, at5.levelVsKeyStrict]).toEqual(["equal", "stronger"]);
  });

  it("LR8 (h): an unsure must plus a condition row: the condition row is left out of BOTH key levels (as today), so the levels are those of LR1", () => {
    const cond = "Two years of experience are required.";
    const rows: Row[] = [...PAIR09, { tag: "must", quote: cond, v: "none", lines: "" }];
    const p = run(4, rows, { conditionQuote: cond });
    expect(p.conditionRows.map((r) => r.id)).toEqual(["R6"]);
    expect([p.keyLevel, p.keyLevelBest, p.levelVsKey, p.levelVsKeyStrict]).toEqual(["stretch", "good", "equal", "stronger"]);
    expect(p.keyLevelWithConditions).toBe("longShot"); // with the condition row counted it would be 3 missing
  });

  it("LR9: everyCvKeyLevel with the unsure musts read as met, on its own: Good for the pair-09 key, and the default call is unchanged (Stretch)", () => {
    const keyText = PAIR09.map((r, i) => `R${i + 1} [must] "${r.quote}"\nverdict: ${r.v}\ncv line(s): ${r.lines}\nunsure:${r.unsure ? " yes" : ""}\nwhy:`).join("\n\n");
    const key = checkEveryCvKey(keyText, MUSTS.map((m) => m.quote).join("\n"), LINES.length);
    expect(everyCvKeyLevel(key)).toBe("stretch");
    expect(everyCvKeyLevel(key, undefined, { unsureAsMet: true })).toBe("good");
  });
});
