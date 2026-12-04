import { describe, expect, it } from "vitest";
import { profileReport } from "@/app/fitReport";
import { skills } from "@/fixtures/skills";
import { jobs } from "@/fixtures/jobs";
import { buildCheckPlan } from "@/lib/cv/checkPlan";
import { engineView, type KeptEntry, type ViewAnswer } from "@/lib/cv/engineView";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import type { CvSkill } from "@/lib/engine/fromCv";
import { match } from "@/lib/engine/match";
import type { Job, Requirement } from "@/lib/engine/types";

// EC-9a (D-S1 option A): one ad sentence, one answer. The ad reader sometimes makes several requirements out of one sentence; code joins the pieces
// that carry the same words, counts the sentence once in the level, judges an "or" sentence by any piece and any other sentence by all pieces, sends
// it to the check once, and shows it as one row. Invented data; every expectation is worked out by hand.
//
// The CV, as the page numbers it (all invented):
//   1 Jane Sample
//   2 Wrote SQL queries for the weekly report
//   3 Packed and shipped customer orders in a warehouse
//   4 Built Excel sheets for the monthly report
//   5 Wrote Python scripts for data cleaning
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

// What the check's proof hands the view: the CV line 3 as the entry, a quote that is on that line.
const LINE3: KeptEntry = { name: "CV line 3", skillId: "line:3", evidence: { line: 3, text: LINES[2] }, inferred: false };
const answer = (index: number, verdict: ViewAnswer["verdict"]): ViewAnswer =>
  verdict === "none" ? { index, verdict, entry: null, quote: null } : { index, verdict, entry: LINE3, quote: "Packed and shipped customer orders" };

const report = (j: Job, who: ReturnType<typeof person>, answers: ViewAnswer[] = []) => profileReport(j, who, skills, [], { answers });

const CS_OR_ORDER = "Two or more years in customer service or order handling";
const SQL_EXCEL_PYTHON = "Experience with SQL, Excel and Python";

describe("EC-9a one sentence counts once (SR)", () => {
  it("SR1 (owner's test 1): 'customer service or order handling' read as 2 pieces: customer service missing by the list, order handling met by the AI -> the sentence is met, 1 must met (not 1 met and 1 missing)", () => {
    // musts: the sentence (pieces at index 0 and 1) and SQL (index 2). The person has SQL. By hand: sentence met (any piece), SQL met -> 2 of 2, no gap -> Strong.
    const j = job([req(CS_OR_ORDER, "must", "customer-service"), req(CS_OR_ORDER, "must", "new:order-handling"), req("You write SQL queries.", "must", "sql")]);
    const r = report(j, person("sql"), [answer(1, "met")]);
    expect(r.counts).toEqual({ mustsMet: 2, mustsTotal: 2, nicesMet: 0, nicesTotal: 0 });
    expect(r.level).toBe("strong");
    expect(r.fitLabel).toBe("Strong (skills only; 1 must-have judged by AI)");
    expect(r.couldNotJudge).toEqual({ musts: 0, nices: 0 });
    // one row for the sentence, in the AI block, with the CV line of the met piece; one row for SQL in the list block
    expect(r.aiRows).toHaveLength(1);
    expect(r.aiRows![0].quote).toBe(CS_OR_ORDER);
    expect(r.aiRows![0].verdict).toBe("met");
    expect(r.aiRows![0].text).toContain('CV line 3: "Packed and shipped customer orders"');
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].quote).toBe("You write SQL queries.");
    // the same ad counted by pieces (the engine view without the sentence rule) is one step weaker: 3 musts, 2 met -> 1 gap -> Good
    const old = engineView(j, person("sql"), { answers: [answer(1, "met")] });
    const oldResult = match(old.engineProfile, old.engineJob);
    expect([oldResult.counts.mustsMet, oldResult.counts.mustsTotal, oldResult.level]).toEqual([2, 3, "good"]);
  });

  it("SR2 (owner's test 2): one 'and' sentence in 3 pieces, 1 met and 2 none -> the sentence is partly -> ONE missing must (not 2 or 3); the level is Good", () => {
    const j = job([req(SQL_EXCEL_PYTHON, "must", "sql"), req(SQL_EXCEL_PYTHON, "must", "excel"), req(SQL_EXCEL_PYTHON, "must", "python")]);
    const r = report(j, person("sql"));
    expect(r.counts).toEqual({ mustsMet: 0, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.level).toBe("good"); // 1 missing must = 1 gap
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].status).toBe("missing");
    expect(r.rows[0].quote).toBe(SQL_EXCEL_PYTHON);
    // the sentence names the pieces that are missing
    expect(r.explanation.startsWith("One must-have is missing: Excel and Python")).toBe(true);
  });

  it("SR3 (owner's test 3): the same sentence with all 3 pieces met -> met; 1 must met; Strong; the row cites the three CV lines", () => {
    const j = job([req(SQL_EXCEL_PYTHON, "must", "sql"), req(SQL_EXCEL_PYTHON, "must", "excel"), req(SQL_EXCEL_PYTHON, "must", "python")]);
    const r = report(j, person("sql", "excel", "python"));
    expect(r.counts).toEqual({ mustsMet: 1, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.level).toBe("strong");
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].status).toBe("met");
    for (const line of ["CV line 2", "CV line 4", "CV line 5"]) expect(r.rows[0].detail).toContain(line);
  });

  it("SR4 (owner's test 4): 'Excel or SQL and Python' is an 'all' sentence: with only Excel met it is NOT met (an 'or' would be met)", () => {
    const words = "Excel or SQL and Python";
    const j = job([req(words, "must", "excel"), req(words, "must", "sql"), req(words, "must", "python")]);
    const r = report(j, person("excel"));
    expect(r.counts).toEqual({ mustsMet: 0, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.level).toBe("good");
  });

  it("SR5 (owner's test 5): 'and/or' is an 'or' sentence (one piece is enough); German 'oder' is 'or'; German 'und' is 'all'", () => {
    const sentence = (words: string, ...ids: string[]) => job(ids.map((id) => req(words, "must", id)));
    const andOr = report(sentence("Knowledge of SQL and/or Python", "sql", "python"), person("python"));
    expect([andOr.counts.mustsMet, andOr.counts.mustsTotal, andOr.level]).toEqual([1, 1, "strong"]);
    const oder = report(sentence("Kenntnisse in SQL oder Python", "sql", "python"), person("python"));
    expect([oder.counts.mustsMet, oder.counts.mustsTotal, oder.level]).toEqual([1, 1, "strong"]);
    const und = report(sentence("Kenntnisse in SQL und Python", "sql", "python"), person("python"));
    expect([und.counts.mustsMet, und.counts.mustsTotal, und.level]).toEqual([0, 1, "good"]);
  });

  it("SR5b (EC-9d): German 'und/oder' is an 'or' sentence like 'and/or': one piece met is enough, Strong, and nothing is missing", () => {
    const j = job([req("Kenntnisse in SQL und/oder Python", "must", "sql"), req("Kenntnisse in SQL und/oder Python", "must", "python")]);
    const r = report(j, person("python"));
    expect([r.counts.mustsMet, r.counts.mustsTotal, r.level]).toEqual([1, 1, "strong"]);
    expect(r.rows[0]).toMatchObject({ status: "met", detail: 'Python: CV line 5: "Wrote Python scripts for data cleaning"' });
  });

  it("SR6 (owner's test 6): an 'all' sentence with 2 met and 1 not judged is NOT JUDGED: out of the counts, 'At best' in the label", () => {
    // musts: the sentence (SQL met, Excel met, 'wound care' not in our list and no answer) and Python (met). By hand: the sentence is not judged;
    // Python is the only judged must: 1 of 1; 1 must-have not judged -> "At best Strong (skills only; 1 must-have not judged)". By pieces it would read 3 of 3.
    const words = "Knowledge of SQL, Excel and wound care";
    const j = job([req(words, "must", "sql"), req(words, "must", "excel"), req(words, "must", "new:wound-care"), req("You know Python.", "must", "python")]);
    const r = report(j, person("sql", "excel", "python"));
    expect(r.counts).toEqual({ mustsMet: 1, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.couldNotJudge).toEqual({ musts: 1, nices: 0 });
    expect(r.unlistedRequirements).toBe(1);
    expect(r.fitLabel).toBe("At best Strong (skills only; 1 must-have not judged)");
    expect(r.rows.map((x) => [x.quote, x.status])).toEqual([
      [words, "unlisted"],
      ["You know Python.", "met"],
    ]);
  });

  it("SR7 (owner's test 7): an 'or' sentence with 1 met and 1 not judged is MET: counted once, no 'At best'", () => {
    const words = "SQL or wound care";
    const j = job([req(words, "must", "sql"), req(words, "must", "new:wound-care"), req("You know Python.", "must", "python")]);
    const r = report(j, person("sql", "python"));
    expect(r.counts).toEqual({ mustsMet: 2, mustsTotal: 2, nicesMet: 0, nicesTotal: 0 });
    expect(r.couldNotJudge).toEqual({ musts: 0, nices: 0 });
    expect(r.unlistedRequirements).toBe(0);
    expect(r.fitLabel).toBe("Strong (skills only)");
    // only the met piece's evidence is shown
    expect(r.rows[0]).toMatchObject({ quote: words, status: "met", detail: 'SQL: CV line 2: "Wrote SQL queries for the weekly report"' });
  });

  it("SR8 (owner's test 9): a sentence with one must piece and one nice piece counts as a MUST (and once): an 'or' met through the nice piece's skill is one met must, no nice", () => {
    const words = "Strong in SQL or Excel";
    const j = job([req(words, "nice", "sql"), req(words, "must", "excel")]);
    const r = report(j, person("sql"));
    expect(r.counts).toEqual({ mustsMet: 1, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.level).toBe("strong");
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].importance).toBe("must");
  });

  it("SR9 (owner's test 10): different words are never grouped even when the skill is the same: two sentences, two musts, both missing -> Stretch", () => {
    const j = job([req("You write SQL queries.", "must", "sql"), req("SQL is required.", "must", "sql")]);
    const r = report(j, person("excel"));
    expect(r.counts).toEqual({ mustsMet: 0, mustsTotal: 2, nicesMet: 0, nicesTotal: 0 });
    expect(r.level).toBe("stretch");
    expect(r.rows).toHaveLength(2);
  });

  it("SR10 (owner's test 11, a pair-06 style ad): the sentence read as two pieces no longer pulls the level down: Strong, not Good", () => {
    // musts: R1 'customer service or order handling' (2 pieces: customer service is listed and the person lacks it; order handling is not listed, the AI finds
    // CV line 3), R2 SQL (met), R3 Excel (met); nice: Python (met). By hand, by sentences: 3 musts, 3 met, no gap -> Strong. By pieces: 4 musts, 3 met -> Good.
    const j = job([
      req(CS_OR_ORDER, "must", "customer-service"),
      req(CS_OR_ORDER, "must", "new:order-handling"),
      req("You write SQL queries.", "must", "sql"),
      req("You know Excel.", "must", "excel"),
      req("Python is a plus.", "nice", "python"),
    ]);
    const r = report(j, person("sql", "excel", "python"), [answer(1, "met")]);
    expect(r.counts).toEqual({ mustsMet: 3, mustsTotal: 3, nicesMet: 1, nicesTotal: 1 });
    expect(r.level).toBe("strong");
    const old = engineView(j, person("sql", "excel", "python"), { answers: [answer(1, "met")] });
    expect(match(old.engineProfile, old.engineJob).level).toBe("good");
  });

  it("SR11: an 'or' sentence where no piece is met and one is partly is partly (a missing must, 'partly' stays missing); the row says partly", () => {
    const j = job([req(CS_OR_ORDER, "must", "customer-service"), req(CS_OR_ORDER, "must", "new:order-handling")]);
    const r = report(j, person("sql"), [answer(1, "partly")]);
    // customer service: none (list). order handling: partly. 'or': no piece met, none not judged -> partly. A partly counts as missing (R2).
    expect(r.counts).toEqual({ mustsMet: 0, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.level).toBe("good");
    expect(r.aiRows).toHaveLength(1);
    expect(r.aiRows![0].verdict).toBe("partly");
  });

  it("SR12: a sentence with no multi-piece group changes nothing: the report is the same with or without the sentence rule (every fixture ad)", () => {
    const who = person("sql", "excel");
    for (const j of jobs) {
      const view = engineView(j, who, { sentences: true });
      const plain = engineView(j, who);
      const dup = new Set<string>();
      let repeated = false;
      for (const r of j.requirements) {
        const w = r.quote.trim().replace(/\s+/g, " ");
        if (dup.has(w)) repeated = true;
        dup.add(w);
      }
      if (!repeated) expect(view).toEqual(plain);
    }
  });
});

describe("EC-9a the sentence is sent to the check once (SP)", () => {
  const WOUND3 = "Experience in wound care, patient intake and kombucha brewing";
  const three = () => job([req(WOUND3, "must", "new:wound-care"), req(WOUND3, "must", "new:patient-intake"), req(WOUND3, "must", "new:kombucha-brewing")]);

  it("SP1 (owner's test 8): a sentence of 3 pieces that all need the AI is ONE requirement in the request, with the sentence words, at the place of its first piece", () => {
    const plan = buildCheckPlan(three(), person("sql"), skills, null);
    expect(plan.requirements).toEqual([{ n: 1, index: 0, quote: WOUND3, importance: "must" }]);
    expect(plan.notChecked).toBe(0);
  });

  it("SP2: its answer fills all 3 pieces: met -> 1 of 1 met, judged by AI, Strong; the view lists 3 pieces answered by the AI", () => {
    const j = three();
    const r = report(j, person("sql"), [answer(0, "met")]);
    expect(r.counts).toEqual({ mustsMet: 1, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.fitLabel).toBe("Strong (skills only; 1 must-have judged by AI)");
    expect(r.aiJudged).toEqual({ musts: 1, nices: 0 });
    expect(r.aiRows).toHaveLength(1);
    const view = engineView(j, person("sql"), { answers: [answer(0, "met")], sentences: true });
    expect(view.sentences).toHaveLength(1);
    expect(view.sentences![0].kind).toBe("all");
    expect(view.sentences![0].verdict).toBe("met");
    expect(view.sentences![0].pieces.map((p) => [p.index, p.verdict, p.source])).toEqual([
      [0, "met", "AI"],
      [1, "met", "AI"],
      [2, "met", "AI"],
    ]);
  });

  it("SP3: a partly answer fills all 3: the sentence is partly -> 1 missing must -> Good; no answer at all: the sentence is not judged (1 must-have not judged)", () => {
    const j = three();
    const partly = report(j, person("sql"), [answer(0, "partly")]);
    expect(partly.counts.mustsTotal).toBe(1);
    expect(partly.counts.mustsMet).toBe(0);
    expect(partly.aiRows![0].verdict).toBe("partly");
    const none = report(j, person("sql"));
    expect(none.couldNotJudge).toEqual({ musts: 1, nices: 0 });
    expect(none.counts.mustsTotal).toBe(0);
  });

  it("SP4: a sentence is sent once even when only some of its pieces need the AI; EC-11b (owner decision 2026-12-01): the check's answer also decides the listed piece the list judged none (SQL is listed and missing, the 'wound care' piece is sent)", () => {
    const words = "SQL and wound care";
    const j = job([req(words, "must", "sql"), req(words, "must", "new:wound-care")]);
    const plan = buildCheckPlan(j, person("excel"), skills, null);
    expect(plan.requirements).toEqual([{ n: 1, index: 1, quote: words, importance: "must" }]);
    // the answer is for the piece that was sent (index 1); EC-11b: it also decides the SQL piece (the list said none, the person has no SQL): 'all' [met, met] -> met
    // (before EC-11b the SQL piece kept its own result: 'all' [none, met] -> partly, 0 of 1)
    const r = report(j, person("excel"), [answer(1, "met")]);
    expect(r.counts).toEqual({ mustsMet: 1, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.aiRows![0].verdict).toBe("met");
  });

  it("SP5: a sentence with a must piece and a nice piece is sent as a must, and counts in the musts first", () => {
    const words = "Wound care and patient intake";
    const j = job([req("Kombucha is a plus.", "nice", "new:kombucha-brewing"), req(words, "nice", "new:wound-care"), req(words, "must", "new:patient-intake")]);
    const plan = buildCheckPlan(j, person("sql"), skills, null);
    expect(plan.requirements).toEqual([
      { n: 1, index: 1, quote: words, importance: "must" },
      { n: 2, index: 0, quote: "Kombucha is a plus.", importance: "nice" },
    ]);
  });

  it("SP6: the cap of 30 counts sentences, not pieces: 31 sentences of 2 pieces each (62 requirements) send 30 and leave 1", () => {
    const reqs: Requirement[] = [];
    for (let i = 0; i < 31; i++) {
      reqs.push(req(`Open sentence ${i} one and two.`, "must", `new:a-${i}`), req(`Open sentence ${i} one and two.`, "must", `new:b-${i}`));
    }
    const plan = buildCheckPlan(job(reqs), person("sql"), skills, null);
    expect(plan.requirements).toHaveLength(30);
    expect(plan.requirements.map((x) => x.index)).toEqual(Array.from({ length: 30 }, (_, i) => i * 2));
    expect(plan.notChecked).toBe(1);
  });

  it("SP7: only the ad's own words are sent: every sent quote is the words of a requirement of the ad (no new kind of data)", () => {
    const j = three();
    const plan = buildCheckPlan(j, person("sql"), skills, null);
    for (const q of plan.requirements) expect(j.requirements.some((r) => r.quote === q.quote)).toBe(true);
  });
});
