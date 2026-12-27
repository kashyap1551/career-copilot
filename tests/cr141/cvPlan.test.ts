// CR-141, written before lib/v2/plan/cvPlan.ts. "Plan my CV for this ad": no AI. From a finished result and the CV's lines, four lists; everything in them is a line of the CV or a line of the ad.
// THE RULE, by hand:
//   Move up: a line that proves a must-have judged Met and stands in the second half of the CV.
//   Say it clearer: every Partly requirement (must-haves first), with its CV lines.
//   Leave out or shorten: lines no requirement needs: not cited or hinted by any row, no word of any requirement in them, and not the first line, a heading, a line with a year, a contact line, a language or
//   education line, or under four words. At most five, the longest, shown in the CV's order.
//   Don't claim: every Missing requirement (must-haves first).
import { describe, expect, it } from "vitest";
import { cvPlan, planText, type PlanLine } from "@/lib/v2/plan/cvPlan";
import * as W from "@/lib/v2/plan/wording";
import type { LiveRow } from "@/lib/v2/live/pipeline";
import type { Group, ReqType, Status } from "@/lib/v2/verdict";

const CV = [
  "Jane Sample, store assistant, Berlin", // L1 first line
  "Experience", // L2 heading
  "2022-2025 Store assistant, Sample Market GmbH", // L3 a year
  "Served customers at the till and handled cash", // L4
  "Ordered fresh goods every morning for the bakery counter", // L5
  "Trained two new colleagues in the closing routine", // L6
  "Decorated the shop window for every season of the year", // L7
  "Kept the stock list in Excel up to date", // L8
  "Sang in the neighbourhood choir on Monday evenings", // L9
  "Education", // L10 heading
  "Vocational certificate in retail, completed with distinction", // L11 education
  "Skills", // L12 heading
  "Excel and a little SQL from an evening course", // L13
  "Languages: English (native), German (B2)", // L14 language
];
const lines: PlanLine[] = CV.map((text, i) => ({ id: `L${i + 1}`, text }));

const row = (id: string, group: Group, type: ReqType, quote: string, status: Status, cited: number[] = [], extra: Partial<LiveRow> = {}): LiveRow => ({
  id, group, type, quote, summary: quote, status, reason: "", reasonBy: null, rule: null, lines: cited.map((n) => lines[n - 1]), hints: [], ...extra,
});
const rows: LiveRow[] = [
  row("R1", "must", "tool", "Confident with Excel", "met", [8]), // line 8 of 14: second half
  row("R2", "must", "experience", "Serving customers", "met", [4]), // line 4: already high
  row("R3", "nice", "experience", "Ordering goods", "partly", [5]),
  row("R4", "must", "tool", "SQL for reports", "partly", [13]),
  row("R5", "must", "tool", "Experience with SAP", "missing"),
  row("R6", "nice", "language", "Spanish at B1", "missing"),
  row("R7", "nice", "quality", "A friendly manner", "cant_tell", [], { hints: [lines[5]] }),
  row("R8", "must", "logistics", "Remote, from anywhere", "cant_tell", [], { rule: "condition" }),
];

describe("CR-141: the four lists", () => {
  const plan = cvPlan(rows, lines);
  it("CP1: move up: the Met must-have whose proof stands low; not the one that stands high", () => {
    expect(plan.moveUp.map((m) => [m.line.id, m.asks])).toEqual([["L8", ["Confident with Excel"]]]);
  });
  // added after a break check found that no case held these two
  it("CP1b: a nice-to-have is not moved up, and neither is proof that already has one line standing high", () => {
    const more = [row("R1", "nice", "tool", "Confident with Excel", "met", [8]), row("R2", "must", "experience", "Serving customers", "met", [4, 9])];
    expect(cvPlan(more, lines).moveUp).toEqual([]);
  });
  it("CP2: say it clearer: every Partly, must-haves first, with its own CV lines", () => {
    expect(plan.clearer.map((c) => [c.asks, c.lines.map((l) => l.id)])).toEqual([["SQL for reports", ["L13"]], ["Ordering goods", ["L5"]]]);
  });
  it("CP3: leave out or shorten: only the lines nothing needs", () => {
    // L6 is hinted by a quality; L7 and L9 are free; L4, L5, L8, L13 are cited; L1, L2, L3, L10, L11, L12, L14 are never offered
    expect(plan.leaveOut.map((l) => l.id)).toEqual(["L7", "L9"]);
  });
  it("CP4: don't claim: every Missing, must-haves first", () => {
    expect(plan.dontClaim.map((d) => [d.asks, d.type])).toEqual([["Experience with SAP", "tool"], ["Spanish at B1", "language"]]);
  });
  it("CP5: at most five lines, the longest, in the CV's order", () => {
    const many: PlanLine[] = ["Jane Sample", "one two three four a", "one two three four ab", "one two three four abc", "one two three four abcd", "one two three four abcde", "one two three four abcdef", "one two three four abcdefg"].map((text, i) => ({ id: `L${i + 1}`, text }));
    expect(cvPlan([], many).leaveOut.map((l) => l.id)).toEqual(["L4", "L5", "L6", "L7", "L8"]);
  });
  it("CP6: a line with a word of a requirement is kept, also when no row cites it", () => {
    const extra: PlanLine[] = [...lines, { id: "L15", text: "Looked after the SAP scanner at the back door" }];
    expect(cvPlan(rows, extra).leaveOut.map((l) => l.id)).toEqual(["L7", "L9"]);
  });
});

describe("CR-141: nothing is written for the person", () => {
  const plan = cvPlan(rows, lines);
  const cv = new Set(CV);
  const ad = new Set(rows.map((r) => r.quote));
  it("CP7: every line in the plan is a line of the CV, and every ask is a line of the ad", () => {
    const fromCv = [...plan.moveUp.map((m) => m.line), ...plan.clearer.flatMap((c) => c.lines), ...plan.leaveOut];
    for (const l of fromCv) expect(cv.has(l.text), l.text).toBe(true);
    const fromAd = [...plan.moveUp.flatMap((m) => m.asks), ...plan.clearer.map((c) => c.asks), ...plan.dontClaim.map((d) => d.asks)];
    for (const q of fromAd) expect(ad.has(q), q).toBe(true);
  });
  it("CP8: the copied text is only the page's own headings and advice, CV lines and ad lines", () => {
    const fixed = new Set<string>([W.PLAN_TITLE, W.MOVE_TITLE, W.MOVE_NOTE, W.CLEARER_TITLE, W.CLEARER_NOTE, W.LEAVE_TITLE, W.LEAVE_NOTE, W.CLAIM_TITLE, W.CLAIM_NOTE, ...Object.values(W.CLAIM_ADVICE), W.MOVE_NONE, W.CLEARER_NONE, W.LEAVE_NONE, W.CLAIM_NONE]);
    const allowed = (s: string) => fixed.has(s) || cv.has(s) || ad.has(s);
    for (const raw of planText(plan, null).split("\n").filter(Boolean)) {
      const s = raw.replace(/^- /, "").replace(new RegExp(`^(?:${W.PLAN_CV}|${W.PLAN_ASKS}): `), "");
      expect(allowed(s), raw).toBe(true);
    }
  });
  it("CP9: a German CV and ad: the headings, the language and the education lines are never offered", () => {
    const de: PlanLine[] = ["Max Muster, Sachbearbeiter, Köln", "Berufserfahrung", "Rechnungen geprüft und im System gebucht", "Die Weihnachtsfeier für das ganze Büro organisiert", "Ausbildung", "Kaufmann für Büromanagement mit guter Note", "Sprachen", "Deutsch als Muttersprache und Englisch gut"].map((text, i) => ({ id: `L${i + 1}`, text }));
    const german = cvPlan([row("R1", "must", "experience", "Rechnungsprüfung", "partly", [], { lines: [de[2]] })], de);
    expect(german.leaveOut.map((l) => l.id)).toEqual(["L4"]);
  });
});
