// CR-150, the second walk (after finding 4 of the first was repaired): a fresh helper (an AI) rated four problems 3. The repairs, written down with their right answers before the code. All text is invented.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DecidesView from "@/app/v2/DecidesView";
import ResultView from "@/app/v2/ResultView";
import type { LiveReport, LiveRow } from "@/lib/v2/live/pipeline";
import { NOTE_READ_AS } from "@/lib/v2/live/rowNoteWording";
import { CLOSE_NOTE, LEVEL_COUNTED, QUALITIES_UNCOUNTED } from "@/lib/v2/plan/closeWording";
import { cvPlan, planText } from "@/lib/v2/plan/cvPlan";
import * as P from "@/lib/v2/plan/wording";
import { verdict, type ReqType, type Status } from "@/lib/v2/verdict";

let n = 0;
const row = (status: Status, type: ReqType, quote: string, lines: { id: string; text: string }[] = []): LiveRow => {
  n += 1;
  return { id: `R${n}`, group: "must", type, quote, summary: quote, status, reason: "", reasonBy: null, rule: null as unknown as LiveRow["rule"], lines, hints: [] };
};
const cv = (lines: string[]) => lines.map((text, i) => ({ id: `L${i + 1}`, text }));
const reportOf = (rows: LiveRow[]): LiveReport => ({ title: null, company: null, verdict: verdict(rows.map((r) => ({ group: r.group, type: r.type, status: r.status }))), rows, dropped: 0 });
const words = (html: string) => html.replaceAll("&#x27;", "'").replaceAll("&quot;", '"');

describe("second walk (1): a skills line with no level is not both proof to move and a line that falls short", () => {
  const lines = cv(["Alex Sample", "Education", "Skills", "Excel, PowerPoint, Canva"]);
  const excel = row("met", "tool", "Sehr gute Excel-Kenntnisse", [lines[3]]);
  const plan = cvPlan([excel], lines);
  it("it is not listed under Move up as proof of a must-have", () => {
    expect(plan.moveUp).toEqual([]);
    expect(plan.level.map((l) => l.id)).toEqual([excel.id]);
  });
  it("and it is not told to change a level it does not have", () => {
    expect(planText(plan, null)).not.toContain(P.CLAIM_ADVICE.language);
    expect(planText(plan, null)).toContain(`${P.PLAN_ASKS}: ${excel.quote}\n${P.PLAN_CV}: ${lines[3].text}`);
  });
});

describe("second walk (2): the top box says which level “good” was read as", () => {
  const block = (quote: string, status: Status) => words(renderToStaticMarkup(createElement(DecidesView, { report: reportOf([row(status, "language", quote)]), ad: `${quote}.`, cv: [] })));
  it("Missing, and the level is a word: named", () => {
    expect(block("Good English", "missing")).toContain(NOTE_READ_AS("B2"));
  });
  it("a code says its own level, and a met one needs no word about it", () => {
    expect(block("English (B2)", "missing")).not.toContain("This check reads");
    expect(block("Good English", "met")).not.toContain("This check reads");
  });
});

describe("second walk (3): what a CV can't show is said to be left out of the numbers", () => {
  it("beside the list", () => {
    const rows = [row("met", "tool", "Excel"), row("cant_tell", "quality", "Careful and accurate data entry")];
    expect(words(renderToStaticMarkup(createElement(ResultView, { report: reportOf(rows), onAgain: () => {} })))).toContain(QUALITIES_UNCOUNTED);
    expect(QUALITIES_UNCOUNTED).toBe("They are not counted in the numbers above.");
  });
});

describe("second walk (4): the plan points at the work that is close, and does not offer to cut training others", () => {
  const lines = cv([
    "Sam Muster, Hamburg",
    "Work experience",
    "Mar 2019 - today Warehouse operative, Sample Logistics GmbH",
    "Booked incoming and outgoing goods in the stock system",
    "Kept the weekly stock count in an Excel sheet",
    "Phoned carriers about late deliveries",
    "Showed two new colleagues how the booking works",
    "Drove the forklift on the early shift",
  ]);
  const ad = "Office Assistant\nYour tasks\nEnter claims into our system, answer the phone and keep the files in order.\nWhat we ask\nAt least 2 years of office experience.";
  const rows = [row("missing", "experience", "At least 2 years of office experience")];
  const now = new Date("2026-12-28T10:00:00Z");

  // by hand: "system" is in L4 and "phone" in "Phoned" (L6); no other line of the job has a word of the tasks
  it("the lines that share a word with what the job does", () => {
    const plan = cvPlan(rows, lines, ad, now);
    expect(plan.close.map((l) => l.id)).toEqual(["L4", "L6"]);
    expect(planText(plan, null)).toContain(CLOSE_NOTE);
  });
  // by hand: no word of this ad is in L5 (Excel is not asked here) or in L8; L7 is training others and stays
  it("training others is not offered to leave out; the other lines no word of the ad is in still are", () => {
    expect(cvPlan(rows, lines, ad, now).leaveOut.map((l) => l.id)).toEqual(["L5", "L8"]);
  });
  it("where a proof is there to move up, only that is said", () => {
    const proof = row("met", "tool", "a forklift licence", [lines[7]]);
    const plan = cvPlan([...rows, proof], lines, ad, now);
    expect(plan.moveUp.map((m) => m.line.id)).toEqual(["L8"]);
    expect(plan.close).toEqual([]);
  });
  it("an ad with no part about tasks: nothing", () => {
    expect(cvPlan(rows, lines, "At least 2 years of office experience.", now).close).toEqual([]);
  });
  it("the list of words to approve holds both new sentences", () => {
    const listed = readFileSync("docs/WORDS-TO-APPROVE-1229.md", "utf8")
      .split("\n")
      .filter((l) => /^\| W\d+ \|/.test(l))
      .map((l) => l.slice(1, -1).split("|")[1].trim());
    expect(listed).toEqual(expect.arrayContaining([CLOSE_NOTE, QUALITIES_UNCOUNTED]));
  });
});

// The third look: two problems rated 3.
describe("third look (1): the note on close lines claims no more than the code knows", () => {
  it("it says what this check counts, not what the lines show", () => {
    expect(CLOSE_NOTE).toBe("These lines use words the ad uses to describe the work. This check does not count them as proof of anything. If the work is similar, keep them near the top of their job.");
  });
});

describe("third look (2): a Met that rests on a line with no level is said beside the count, not only on its card", () => {
  const page = (rows: LiveRow[]) => words(renderToStaticMarkup(createElement(ResultView, { report: reportOf(rows), onAgain: () => {} })));
  const line = { id: "L4", text: "Excel, PowerPoint, Canva" };
  const excel = row("met", "tool", "Sehr gute Excel-Kenntnisse", [line]);
  it("a must-have counted as met, the level asked and not said: named under the headline, and the count stays", () => {
    const html = page([excel, row("met", "tool", "SQL", [{ id: "L5", text: "Wrote SQL queries" }])]);
    expect(html).toContain(LEVEL_COUNTED("“Sehr gute Excel-Kenntnisse”"));
    expect(html).toContain("You meet 2 of 2");
  });
  it("two of them: both named", () => {
    const python = row("met", "tool", "Strong Python", [{ id: "L6", text: "Python" }]);
    expect(page([excel, python])).toContain(LEVEL_COUNTED("“Sehr gute Excel-Kenntnisse”, “Strong Python”"));
  });
  it("nothing to say for a level the line says, a nice-to-have, or a Missing", () => {
    const said = row("met", "tool", "Strong Python", [{ id: "L6", text: "Advanced Python" }]);
    const nice = { ...excel, group: "nice" as const };
    expect(page([said, nice, row("missing", "tool", "Confident SAP")])).not.toContain("does not say how well:");
  });
  it("the words, and they are on the list to approve", () => {
    expect(LEVEL_COUNTED("“A”")).toBe("Counted as met, although the CV line does not say how well: “A”.");
    expect(readFileSync("docs/WORDS-TO-APPROVE-1229.md", "utf8")).toContain(`| ${LEVEL_COUNTED("“…”")} |`);
  });
});
