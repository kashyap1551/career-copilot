import { describe, expect, it } from "vitest";
import { groupVerdict, sentenceGroups, sentenceKind, squeezeWords, type PieceVerdict } from "@/lib/engine/sentences";
import type { Requirement } from "@/lib/engine/types";

// EC-9a (D-S1 option A, docs/DECISIONS.md 2026-11-30): the ad reader sometimes makes several requirements out of one ad sentence (the same words each
// time). Plain code joins them again. This file tests the pure rules: which requirements form one sentence, whether the sentence is an "or" or an
// "all" sentence, and what a sentence is when its pieces have been judged. Invented data; every expectation is worked out by hand from the rule.

const r = (quote: string, importance: "must" | "nice" = "must", ...skillIds: string[]): Requirement => ({ quote, importance, skillIds: skillIds.length ? skillIds : ["sql"] });

describe("EC-9a sentences: the words (SN)", () => {
  it("SN1: the words are the quote trimmed and with every run of spaces made one space; nothing else changes (case and punctuation stay)", () => {
    expect(squeezeWords("  Two   or more\t years \n in sales  ")).toBe("Two or more years in sales");
    expect(squeezeWords("Strong SQL.")).toBe("Strong SQL.");
    expect(squeezeWords("")).toBe("");
  });
});

describe("EC-9a sentences: 'or' or 'all' (SK)", () => {
  const cases: [string, "or" | "all", string][] = [
    ["Two or more years in customer service or order handling", "or", "a stand-alone 'or', no 'and'"],
    ["Excel or SQL and Python", "all", "an 'or' AND a stand-alone 'and': the safe side"],
    ["Knowledge of SQL and/or Python", "or", "'and/or' alone counts as 'or'"],
    ["Kenntnisse in SQL oder Python", "or", "German 'oder'"],
    ["Kenntnisse in SQL und Python", "all", "German 'und'"],
    ["Experience with SQL", "all", "no 'or' at all"],
    ["Bachelor OR Master", "or", "any letter case"],
    ["Cats AND dogs or birds", "all", "any letter case for 'and' too"],
    ["Experience for operators with colour sense", "all", "'or' inside other words ('for', 'operators', 'colour') is not stand-alone"],
    ["Orange or Apple", "or", "'Orange' is not stand-alone, the second word is"],
    ["SQL and Python and/or R", "all", "a stand-alone 'and' outside 'and/or' makes it 'all'"],
    ["SQL and/or Python or R", "or", "'and/or' and 'or', no other 'and'"],
    ["SQL, or Python", "or", "a comma is a boundary"],
    ["SQL/Python", "all", "a slash alone is neither"],
    ["Aufgaben oder Pflichten, Verantwortung und Einsatz", "all", "German 'oder' with German 'und'"],
    ["Sandwich or Bandwidth", "or", "'and' inside 'Sandwich' and 'Bandwidth' is not stand-alone"],
  ];
  for (const [words, kind, why] of cases) {
    it(`SK: "${words}" is ${kind} (${why})`, () => {
      expect(sentenceKind(words)).toBe(kind);
    });
  }
});

// EC-9d: "und/oder" counts like "and/or" (the owner's decision of 2026-11-30). Every "and/or" case above has its German twin here with the same answer.
describe("EC-9d sentences: 'und/oder' is 'and/or' (SU)", () => {
  const cases: [string, "or" | "all", string][] = [
    ["Kenntnisse in SQL und/oder Python", "or", "twin of 'Knowledge of SQL and/or Python'"],
    ["SQL und Python und/oder R", "all", "twin of 'SQL and Python and/or R': a stand-alone 'und' outside 'und/oder' makes it 'all'"],
    ["SQL und/oder Python oder R", "or", "twin of 'SQL and/or Python or R'"],
    ["KENNTNISSE IN SQL UND/ODER PYTHON", "or", "upper case"],
    ["Kenntnisse in SQL Und/Oder Python", "or", "mixed case"],
    ["Kenntnisse in SQL und/oder Python und Excel", "all", "'und/oder' together with a stand-alone 'und' elsewhere"],
    ["Kenntnisse in SQL und Python", "all", "plain 'und' is still 'all'"],
    ["SQL and/or Python und/oder R", "or", "the English and the German form together are still 'or'"],
    ["SQL and Python und/oder R", "all", "a stand-alone English 'and' next to 'und/oder' makes it 'all'"],
    ["Bund und/oder Sund", "or", "'und' inside 'Bund' and 'Sund' is not stand-alone; 'und/oder' is"],
    ["Bundesland oder Sundgau", "or", "'und' inside other words does not count; the 'oder' does"],
    ["Rund um SQL", "all", "'und' inside 'Rund' is not a word of its own, and there is no 'or'"],
    ["SQL, und/oder Python", "or", "a comma is a boundary"],
  ];
  for (const [words, kind, why] of cases) {
    it(`SU: "${words}" is ${kind} (${why})`, () => {
      expect(sentenceKind(words)).toBe(kind);
    });
  }

  it("SU-v: the answer of a sentence follows the kind: with 'und/oder' one met piece is enough, with a plain 'und' all pieces are needed", () => {
    expect(groupVerdict(sentenceKind("Kenntnisse in SQL und/oder Python"), ["met", "none"])).toBe("met");
    expect(groupVerdict(sentenceKind("Kenntnisse in SQL und Python"), ["met", "none"])).toBe("partly");
  });
});

describe("EC-9a sentences: which requirements form one sentence (SG)", () => {
  it("SG1: requirements with the same words (after trimming and squeezing) form one group; the others stay alone; groups in the order of their first piece", () => {
    const reqs = [
      r("Know Excel.", "must", "excel"), // 0
      r("Two or more years in customer service or order handling", "must", "customer-service"), // 1
      r("Know Python.", "must", "python"), // 2
      r("Two or more years in  customer service or order handling ", "must", "new:order-handling"), // 3: same words, other spaces
    ];
    const g = sentenceGroups(reqs);
    expect(g.map((x) => x.indexes)).toEqual([[0], [1, 3], [2]]);
    expect(g[1].words).toBe("Two or more years in customer service or order handling");
    expect(g[1].kind).toBe("or");
    expect(g[0].kind).toBe("all");
  });

  it("SG2: every requirement is in exactly one group, in the order of the ad (3 requirements -> 3 groups of one, nothing is lost)", () => {
    const reqs = [r("A."), r("B."), r("C.")];
    const g = sentenceGroups(reqs);
    expect(g.map((x) => x.indexes)).toEqual([[0], [1], [2]]);
    expect(sentenceGroups([])).toEqual([]);
  });

  it("SG3: different words are NEVER grouped, even when the skills are the same (the same skill 'sql' three times, three different sentences)", () => {
    const g = sentenceGroups([r("You write SQL queries.", "must", "sql"), r("SQL is required.", "must", "sql"), r("You write SQL queries", "must", "sql")]);
    expect(g.map((x) => x.indexes)).toEqual([[0], [1], [2]]); // the full stop makes the third different from the first
  });

  it("SG4: a different letter case is a different sentence (only trimming and squeezing are applied)", () => {
    expect(sentenceGroups([r("Strong SQL"), r("strong sql")]).map((x) => x.indexes)).toEqual([[0], [1]]);
  });

  it("SG5: a group is a must if ANY piece is a must (a must piece and a nice piece: must); all nice stays nice", () => {
    expect(sentenceGroups([r("SQL or Excel", "nice"), r("SQL or Excel", "must")])[0].importance).toBe("must");
    expect(sentenceGroups([r("SQL or Excel", "nice"), r("SQL or Excel", "nice")])[0].importance).toBe("nice");
  });

  it("SG6: the inputs are not changed", () => {
    const reqs = Object.freeze([Object.freeze(r("A or B")), Object.freeze(r("A or B"))]) as unknown as Requirement[];
    expect(() => sentenceGroups(reqs)).not.toThrow();
  });
});

describe("EC-9a sentences: what a sentence is (SV)", () => {
  // [kind, pieces, expected]. m = met, p = partly, n = none, j = not judged. Worked out by hand from the rule in the prompt of EC-9a:
  //  all: met when every piece is met; if no piece is failing (partly or none) but one is not judged: not judged; else none when no piece is met or partly; else partly.
  //  or:  met when any piece is met; else not judged if any is not judged; else partly if any is partly; else none.
  const m: PieceVerdict = "met";
  const p: PieceVerdict = "partly";
  const n: PieceVerdict = "none";
  const j: PieceVerdict = "notJudged";
  const table: ["all" | "or", PieceVerdict[], PieceVerdict][] = [
    ["all", [m], m],
    ["all", [m, m, m], m],
    ["all", [m, n, n], p], // 1 met, 2 none: partly (test 2 of the owner's list)
    ["all", [n, n], n],
    ["all", [m, p], p],
    ["all", [p, p], p], // a piece that is partly is not "none": the sentence is partly
    ["all", [n, p], p],
    ["all", [m, m, j], j], // 2 met, 1 not judged: not judged (test 6)
    ["all", [m, j], j],
    ["all", [j, j], j],
    ["all", [n, j], n], // a failing piece decides: it cannot be met, and nothing is met or partly
    ["all", [p, j], p],
    ["all", [m, n, j], p],
    ["or", [n, m], m],
    ["or", [m, j], m], // 1 met, 1 not judged: met (test 7)
    ["or", [n, j], j],
    ["or", [p, j], j],
    ["or", [p, n], p],
    ["or", [n, n], n],
    ["or", [p, p], p],
    ["or", [j], j],
    ["or", [m, m], m],
  ];
  for (const [kind, pieces, want] of table) {
    it(`SV: ${kind} [${pieces.join(", ")}] -> ${want}`, () => {
      expect(groupVerdict(kind, pieces)).toBe(want);
    });
  }
});
