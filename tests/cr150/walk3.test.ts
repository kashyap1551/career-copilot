// CR-150, the third and fourth looks: their problems, repaired inside the earlier decisions. CR-137: the status and the count stay, the status says the level is not stated. CR-81: a line may stand
// beside a trait only where plain code can check the link: here the trait's own words name a piece of work, and the line names it. Right answers by hand, written before the code. All text invented.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LiveRowView from "@/app/v2/LiveRowView";
import ResultView from "@/app/v2/ResultView";
import type { LiveReport, LiveRow } from "@/lib/v2/live/pipeline";
import { EDUCATION_DONE, LEVEL_NOT_STATED, LEVEL_READ, SETTLE_YOURSELF, TRAIT_WORK } from "@/lib/v2/plan/closeWording";
import CvPlanView from "@/app/v2/CvPlanView";
import { cvPlan, planText } from "@/lib/v2/plan/cvPlan";
import * as P from "@/lib/v2/plan/wording";
import { workLines } from "@/lib/v2/live/traitWork";
import { verdict, type ReqType, type Status } from "@/lib/v2/verdict";

let n = 0;
const row = (status: Status, type: ReqType, quote: string, lines: { id: string; text: string }[] = []): LiveRow => {
  n += 1;
  return { id: `R${n}`, group: "must", type, quote, summary: quote, status, reason: "", reasonBy: null, rule: null as unknown as LiveRow["rule"], lines, hints: [] };
};
const cv = (lines: string[]) => lines.map((text, i) => ({ id: `L${i + 1}`, text }));
const words = (html: string) => html.replaceAll("&#x27;", "'").replaceAll("&quot;", '"').replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("third look: a Met with no level says so where the status stands", () => {
  const pill = (r: LiveRow) => /<span class="pill"[^>]*>(.*?)<\/span>/.exec(renderToStaticMarkup(createElement(LiveRowView, { row: r })))![1].replace(/<[^>]+>/g, "");
  const list = { id: "L4", text: "Excel, PowerPoint, Canva" };
  it("the ad asks how well, the line does not say", () => {
    expect(pill(row("met", "tool", "Sehr gute Excel-Kenntnisse", [list]))).toBe("Met · level not stated");
    expect(LEVEL_NOT_STATED).toBe("level not stated");
  });
  it("a line that says the level, a plain ask, or another status: the status alone", () => {
    expect(pill(row("met", "tool", "Strong Python", [{ id: "L2", text: "Advanced Python" }]))).toBe("Met");
    expect(pill(row("met", "tool", "Excel", [list]))).toBe("Met");
    expect(pill(row("partly", "tool", "Sehr gute Excel-Kenntnisse", [list]))).toBe("Partly");
  });
});

describe("third look: the CV lines that name the work a trait asks for", () => {
  const lines = cv([
    "Sam Muster, Hamburg",
    "Work experience",
    "Booked incoming and outgoing goods in the stock system",
    "Kept the weekly stock count in an Excel sheet",
    "Phoned carriers about late deliveries",
    "Showed two new colleagues how the booking works",
    "Served customers and counted the till",
    "Reporting analyst, Data team",
  ]);
  const ids = (quote: string) => workLines(quote, lines).map((l) => l.id);
  it.each([
    ["Careful and accurate data entry", ["L3"]], // "booked" goods; "booking works" and "Data team" are not the work
    ["A calm manner on the phone", ["L5"]],
    ["A friendly manner with customers", ["L7"]],
    ["A team player", []],
    ["A curious mind", []],
  ])("%s", (quote, expected) => {
    expect(ids(quote)).toEqual(expected);
  });
  it("two lines at the most", () => {
    expect(workLines("accurate data entry", cv(["Entered orders", "Keyed invoices", "Typed letters"])).map((l) => l.id)).toEqual(["L1", "L2"]);
  });
  const page = (quote: string) => words(renderToStaticMarkup(createElement(ResultView, { report: { title: null, company: null, verdict: verdict([]), rows: [row("cant_tell", "quality", quote)], dropped: 0 } as LiveReport, onAgain: () => {}, cvLines: lines })));
  it("on the result: under the trait, said to show the work and not how well", () => {
    expect(page("Careful and accurate data entry")).toContain(`${TRAIT_WORK} L3 : Booked incoming and outgoing goods in the stock system`);
    expect(page("A team player")).not.toContain(TRAIT_WORK);
  });
  it("the words, and they are on the list to approve", () => {
    expect(TRAIT_WORK).toBe("These lines show the work it names, not how well you did it:");
    const list = readFileSync("docs/WORDS-TO-APPROVE-1229.md", "utf8");
    expect(list).toContain(`| ${LEVEL_NOT_STATED} |`);
    expect(list).toContain(`| ${TRAIT_WORK} |`);
  });
});

// the fourth look: what can be repaired in words alone, with no status and no count moved
describe("fourth look: the training advice has the finished case too", () => {
  const rows = [row("missing", "education", "A completed commercial apprenticeship")];
  const report = { title: null, company: null, verdict: verdict([]), rows, dropped: 0 } as LiveReport;
  const lines = cv(["Sam Muster, Hamburg"]);
  it("finished but not listed is said first, then the old advice", () => {
    const copied = planText(cvPlan(rows, lines), null);
    expect(copied).toContain(`${EDUCATION_DONE}\n${P.CLAIM_ADVICE.education}`);
    const page = words(renderToStaticMarkup(createElement(CvPlanView, { report, lines, onBack: () => {} })));
    expect(page).toContain(EDUCATION_DONE);
    expect(EDUCATION_DONE).toBe("If you have finished it and your CV does not list it, add it with the year.");
  });
});

describe("fourth look: a level the ad does not give is said under the headline", () => {
  const page = (rows: LiveRow[], lines: string[]) => words(renderToStaticMarkup(createElement(ResultView, { report: { title: null, company: null, verdict: verdict([]), rows, dropped: 0 } as LiveReport, onAgain: () => {}, cvLines: cv(lines) })));
  const said = "“Good English” names no level from A1 to C2, so this check read it as B2. Ask the employer whether yours is enough.";
  it("a must, missing, the CV names the language", () => {
    expect(page([row("missing", "language", "Good English")], ["Languages: German (native), English (B1)"])).toContain(said);
    expect(LEVEL_READ("Good English", "B2")).toBe(said);
  });
  it.each([
    ["the ad writes the level", row("missing", "language", "German at C1"), "Languages: German (A2)"],
    ["the CV does not name the language", row("missing", "language", "Good English"), "Languages: German (native)"],
    ["met", row("met", "language", "Good English"), "Languages: English (C1)"],
  ])("not said: %s", (_, r, line) => {
    expect(page([r], [line])).not.toContain("names no level from A1 to C2");
  });
});

describe("fourth look: hours or a permit no CV line settles", () => {
  const note = (r: LiveRow) => words(renderToStaticMarkup(createElement(LiveRowView, { row: r })));
  it("can't tell: check it yourself", () => {
    expect(note(row("cant_tell", "logistics", "20 Stunden pro Woche"))).toContain(SETTLE_YOURSELF);
    expect(SETTLE_YOURSELF).toBe("Your CV cannot settle this. Check it yourself against the ad.");
  });
  it("settled, or another kind of row: not said", () => {
    expect(note(row("met", "logistics", "20 Stunden pro Woche"))).not.toContain(SETTLE_YOURSELF);
    expect(note(row("cant_tell", "quality", "A curious mind"))).not.toContain(SETTLE_YOURSELF);
  });
  it("the new words are on the list to approve", () => {
    const list = readFileSync("docs/WORDS-TO-APPROVE-1229.md", "utf8");
    for (const s of [EDUCATION_DONE, SETTLE_YOURSELF, LEVEL_READ("<the ad's words>", "<level>")]) expect(list).toContain(`| ${s} |`);
  });
});
