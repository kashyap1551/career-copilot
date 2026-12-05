import { describe, expect, it } from "vitest";
import { profileReport } from "@/app/fitReport";
import { readSkillList, skillsOnlyReport } from "@/app/skillsOnly";
import { topPicks, type SummaryPick } from "@/app/summary";
import { skills } from "@/fixtures/skills";
import { citeText, mustsMetLine } from "@/lib/shell/launchWording";
import { A_INTAKE_NONE, A_INTAKE_PARTLY, A_WOUND_MET, EXCEL, INTAKE, job, KEPT_WOUND, KOMBUCHA, person, req, SQL, UNLISTED, WOUND } from "./support/evidenceFixtures";

// CR-31 A (the short report): what the summary card picks. Every expectation is worked out by hand from the ward-assistant invention of
// tests/support/evidenceFixtures.ts: the person has SQL on CV line 2 and nothing else; the ad asks for SQL, Excel, wound care and patient intake
// (musts) and kombucha brewing (nice); the last three are not in our skill list.

const pick = (r: { quote: string; importance: "must" | "nice" }, state: SummaryPick["state"], lines: number[] = []): SummaryPick => ({ quote: r.quote, importance: r.importance, state, lines });
const picksOf = (extras?: Parameters<typeof profileReport>[4], j = job()) => profileReport(j, person(), skills, UNLISTED, extras).picks;

describe("CR-31 the picks of the fit report, in the ad's order", () => {
  it("SU1: no check: SQL met on line 2, Excel missing, the three others could not be judged", () => {
    expect(picksOf()).toEqual([pick(SQL, "met", [2]), pick(EXCEL, "missing"), pick(WOUND, "unjudged"), pick(INTAKE, "unjudged"), pick(KOMBUCHA, "unjudged")]);
  });

  it("SU2: after a check: wound care met on line 3, patient intake partly on line 4", () => {
    expect(picksOf({ answers: [A_WOUND_MET, A_INTAKE_PARTLY] })).toEqual([pick(SQL, "met", [2]), pick(EXCEL, "missing"), pick(WOUND, "met", [3]), pick(INTAKE, "partly", [4]), pick(KOMBUCHA, "unjudged")]);
  });

  it("SU3: the check found nothing for patient intake: missing, with no line", () => {
    expect(picksOf({ answers: [A_INTAKE_NONE] })![3]).toEqual(pick(INTAKE, "missing"));
  });

  it("SU4: the same-name match cites the kept skill's line", () => {
    expect(picksOf({ unlistedKept: [KEPT_WOUND] })![2]).toEqual(pick(WOUND, "met", [3]));
  });

  it("SU5: a sentence of two pieces is one pick: 'or' is met by the SQL line, 'and' is missing and cites nothing", () => {
    const either = [req("You write SQL or Excel.", "must", "sql"), req("You write SQL or Excel.", "must", "excel")];
    expect(picksOf(undefined, job(either))).toEqual([pick(either[0], "met", [2])]);
    const both = [req("You write SQL and Excel.", "must", "sql"), req("You write SQL and Excel.", "must", "excel")];
    expect(picksOf(undefined, job(both))).toEqual([pick(both[0], "missing")]);
  });

  it("SU6: a typed list cites the list's own line numbers (empty lines take none)", () => {
    const list = readSkillList("SQL\n\nPython", skills);
    expect(skillsOnlyReport(job([SQL, EXCEL]), list.cvLines, list.lines, skills, []).picks).toEqual([pick(SQL, "met", [1]), pick(EXCEL, "missing")]);
  });
});

describe("CR-31 top three: must-haves first, then the ad's order", () => {
  const p = (quote: string, state: SummaryPick["state"]): SummaryPick => ({ quote, importance: quote.startsWith("m") ? "must" : "nice", state, lines: [] });
  const all = [p("n1", "met"), p("m1", "met"), p("m2", "missing"), p("n2", "missing"), p("m3", "met"), p("m4", "partly"), p("m5", "met"), p("m6", "unjudged"), p("m7", "missing"), p("n3", "met")];

  it("SU7: three met and three not met; partly counts as not met; could not judge is in neither", () => {
    const top = topPicks(all);
    expect(top.met.map((x) => x.quote)).toEqual(["m1", "m3", "m5"]);
    expect(top.missing.map((x) => x.quote)).toEqual(["m2", "m4", "m7"]);
  });

  it("SU8: with fewer must-haves the nice-to-haves fill the places, in the ad's order", () => {
    const top = topPicks([p("n1", "met"), p("n2", "missing"), p("m1", "missing"), p("n3", "met")]);
    expect(top.met.map((x) => x.quote)).toEqual(["n1", "n3"]);
    expect(top.missing.map((x) => x.quote)).toEqual(["m1", "n2"]);
  });

  it("SU9: the given list is not reordered", () => {
    const copy = [...all];
    topPicks(all);
    expect(all).toEqual(copy);
  });
});

describe("CR-31 the words beside a pick", () => {
  it("SU10: line numbers", () => {
    expect(citeText([4], "cv")).toBe("CV line 4");
    expect(citeText([2, 4], "cv")).toBe("CV lines 2 and 4");
    expect(citeText([2, 3, 4], "cv")).toBe("CV lines 2, 3 and 4");
    expect(citeText([1], "list")).toBe("your list, line 1");
    expect(citeText([1, 3], "list")).toBe("your list, lines 1 and 3");
    expect(citeText([], "cv")).toBeNull();
  });

  it("SU11: the must-have count", () => {
    expect(mustsMetLine(1, 2)).toBe("1 of 2 must-haves met");
    expect(mustsMetLine(1, 1)).toBe("1 of 1 must-have met");
    expect(mustsMetLine(0, 0)).toBe("0 of 0 must-haves met");
  });
});
