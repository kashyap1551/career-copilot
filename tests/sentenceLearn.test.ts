import { describe, expect, it } from "vitest";
import { roadmapInputs } from "@/app/roadmap";
import { screenOutcomes } from "@/app/screenOutcomes";
import { profileReport } from "@/app/fitReport";
import { readSkillList, skillsOnlyReport } from "@/app/skillsOnly";
import { buildProfile, type BuiltProfile } from "@/lib/cv/profile";
import type { Job, Requirement } from "@/lib/engine/types";
import { ad, LINES, person, PROPOSALS, skills, UNLISTED } from "./support/roadmapFixtures";
import { adsViaPage, viaPage } from "./support/viaPage";

// CR-21, EC-11c (docs/PLAN-EC-11c.md section 2, cases C1 to C12 and T1 to T4): the "What to learn" box, the roadmap report, the analytics and the
// typed-skills-list report count an ad sentence once, as the fit report does. Invented person and ads; every expected line was worked out by hand
// before the code was written. The ads reach the box the way the page sends them (tests/support/viaPage.ts).

const req = (quote: string, importance: "must" | "nice", ...skillIds: string[]): Requirement => ({ quote, importance, skillIds });
const northlake = (...requirements: Requirement[]): Job => ad("a1", "Reporting Analyst", "Northlake Foods Ltd", requirements);
const JOB = "Reporting Analyst, Northlake Foods Ltd";
const JOB_CAVEAT = `${JOB} (1 must-have not judged)`;

const has = (...keptIds: string[]) => person({ keptIds, inProgress: [] });

const OR = "You use SQL or Excel.";
const sqlOrExcel = () => northlake(req(OR, "must", "sql"), req(OR, "must", "excel"));
const AND = "You know SQL and Excel.";
const sqlAndExcel = () => northlake(req(AND, "must", "sql"), req(AND, "must", "excel"));
const MIXED = "SQL and Excel are needed.";
const mixed = () => northlake(req(MIXED, "must", "sql"), req(MIXED, "nice", "excel"));
const NONE_MET = "You know Excel and Python.";
const excelAndPython = () => northlake(req(NONE_MET, "must", "excel"), req(NONE_MET, "must", "python"));
const twoSentences = () => northlake(req("You use SQL.", "must", "sql"), req("You use Excel.", "must", "excel"));
const OR_UNLISTED = "You use Excel or Kombucha brewing.";
const excelOrKombucha = () => northlake(req(OR_UNLISTED, "must", "excel"), req(OR_UNLISTED, "must", UNLISTED));
const SO_FAR = "You know SQL and Kombucha brewing.";
const soFar = () => northlake(req(SO_FAR, "must", "sql"), req(SO_FAR, "must", UNLISTED), req("You write Python scripts.", "must", "python"));
const AND_UNLISTED = "You know Excel and Kombucha brewing.";
const excelAndKombucha = () => northlake(req(AND_UNLISTED, "must", "excel"), req(AND_UNLISTED, "must", UNLISTED));

const GAP_TITLE = "Skills you are missing across your 1 saved ad";
const GAP_SUBTITLE = "(Counted against the profile in use. Must-haves and nice-to-haves are counted apart.)";
const SEVERAL = "A requirement that accepts several skills is counted once for each of them.";
const MEET_ALL = "You meet every requirement we could judge in your 1 saved ad.";
const NOT_JUDGED_1 = "1 requirement in your saved ads is not in our skill list yet, so we could not judge it. It is not counted.";
const STRONG_1 = `Already Strong: 1 job (${JOB})`;
const STRONG_NONE = "Already Strong: none";
const HEADER = "Skills to build, in order:";
const NO_RANKING_OTHER = "Skills to build, in order: none. No other saved job can become a Strong match by skills alone.";
const BLOCKED = "Blocked jobs: none";
const NO_TIMELINE = ["Timeline from skills in progress: none."];

const box = (built: BuiltProfile, job: Job) => viaPage(built, [job], undefined, undefined, 1);
const outcomes = (built: BuiltProfile, job: Job) => screenOutcomes(built, adsViaPage([job]), skills, 1);
const skillLines = (built: BuiltProfile, job: Job) => {
  const a = outcomes(built, job).analytics;
  if (a.kind !== "ready") throw new Error(`analytics ${a.kind}`);
  return a.analytics.lines.filter((l) => l.kind === "skill").map((l) => l.text);
};
const levelLines = (built: BuiltProfile, job: Job) => {
  const a = outcomes(built, job).analytics;
  if (a.kind !== "ready") throw new Error(`analytics ${a.kind}`);
  return a.analytics.lines.filter((l) => l.kind === "level").map((l) => l.text);
};
const reportLines = (built: BuiltProfile, job: Job) => {
  const r = outcomes(built, job).report;
  if (r.kind !== "ready") throw new Error(`report ${r.kind}`);
  return r.report.lines.map((l) => l.text);
};

describe("EC-11c: the box, the roadmap report and the analytics count a sentence once (SL)", () => {
  it("C1 'or', partly met: nothing is missing, the job is Already Strong, nothing is ranked", () => {
    expect(profileReport(sqlOrExcel(), has("sql"), skills, []).level).toBe("strong");
    const b = box(has("sql"), sqlOrExcel());
    expect(b.partA).toEqual([MEET_ALL]);
    expect(b.partB).toEqual([STRONG_1, NO_RANKING_OTHER, BLOCKED]);
    expect(b.timeline).toEqual(NO_TIMELINE);
    expect(b.alreadyStrongIds).toEqual(["saved-1"]);
    const lines = reportLines(has("sql"), sqlOrExcel());
    expect(lines).toContain(STRONG_1);
    expect(lines.filter((l) => l.includes("Excel"))).toEqual([]);
    // the ad still asks for both skills of the sentence; only the standing differs
    expect(skillLines(has("sql"), sqlOrExcel())).toEqual([
      "Excel (not on your profile): must-have in 1 ad",
      "SQL (on your profile): must-have in 1 ad",
      "SQL (on your profile): must-have in 1 ad", // the second list: the person's own skills
    ]);
    expect(levelLines(has("sql"), sqlOrExcel())[0]).toBe("Strong: 1 of your 1 saved ad");
  });

  it("C2 'or', no piece met: one requirement, either skill unlocks it (the first by the alphabet is ranked, nothing after it)", () => {
    expect(profileReport(sqlOrExcel(), has("python"), skills, []).explanation).toContain("One must-have is missing: SQL or Excel.");
    const b = box(has("python"), sqlOrExcel());
    expect(b.partA).toEqual([GAP_TITLE, GAP_SUBTITLE, "Excel: must-have in 1 ad", "SQL: must-have in 1 ad", SEVERAL]);
    expect(b.partB).toEqual([STRONG_NONE, HEADER, `1. Excel: unlocks 1 job (${JOB}). Total so far: 1 job.`, BLOCKED]);
    expect(reportLines(has("python"), sqlOrExcel())).toContain(`1. Excel: unlocks 1 job (${JOB}). Total so far: 1 job.`);
  });

  it("C3 'and', one piece met: one requirement missing, the other skill is the one to learn", () => {
    const b = box(has("sql"), sqlAndExcel());
    expect(b.partA).toEqual([GAP_TITLE, GAP_SUBTITLE, "Excel: must-have in 1 ad"]);
    expect(b.partB).toEqual([STRONG_NONE, HEADER, `1. Excel: unlocks 1 job (${JOB}). Total so far: 1 job.`, BLOCKED]);
  });

  it("C4 'and' with one piece read as a nice-to-have: the sentence is a must, so Excel is a missing must-have and the job is not Already Strong", () => {
    expect(profileReport(mixed(), has("sql"), skills, []).level).toBe("good");
    const b = box(has("sql"), mixed());
    expect(b.partA).toEqual([GAP_TITLE, GAP_SUBTITLE, "Excel: must-have in 1 ad"]);
    expect(b.partB).toEqual([STRONG_NONE, HEADER, `1. Excel: unlocks 1 job (${JOB}). Total so far: 1 job.`, BLOCKED]);
    expect(b.alreadyStrongIds).toEqual([]);
    expect(skillLines(has("sql"), mixed())).toEqual([
      "Excel (not on your profile): must-have in 1 ad",
      "SQL (on your profile): must-have in 1 ad",
      "SQL (on your profile): must-have in 1 ad",
    ]);
  });

  it("C5 'and', no piece met: both pieces are listed and both are needed", () => {
    expect(profileReport(excelAndPython(), has("sql"), skills, []).counts).toMatchObject({ mustsMet: 0, mustsTotal: 1 });
    const b = box(has("sql"), excelAndPython());
    expect(b.partA).toEqual([GAP_TITLE, GAP_SUBTITLE, "Excel: must-have in 1 ad", "Python: must-have in 1 ad"]);
    expect(b.partB).toEqual([
      STRONG_NONE,
      HEADER,
      `1. Excel: together with Python, unlocks ${JOB}.`,
      `2. Python: unlocks 1 job (${JOB}). Total so far: 1 job.`,
      BLOCKED,
    ]);
  });

  it("C6 two separate sentences stay two requirements", () => {
    const b = box(has("python"), twoSentences());
    expect(b.partA).toEqual([GAP_TITLE, GAP_SUBTITLE, "Excel: must-have in 1 ad", "SQL: must-have in 1 ad"]);
    expect(b.partB).toEqual([
      STRONG_NONE,
      HEADER,
      `1. Excel: together with SQL, unlocks ${JOB}.`,
      `2. SQL: unlocks 1 job (${JOB}). Total so far: 1 job.`,
      BLOCKED,
    ]);
  });

  it("C7 'or' with a piece not on our list, the listed piece not met: the sentence is not judged, so the ad is not counted (as its fit label says)", () => {
    expect(profileReport(excelOrKombucha(), has("python"), skills, []).fitLabel).toBe("No level (no must-have we could judge)");
    const b = box(has("python"), excelOrKombucha());
    expect(b.counted).toBe(0);
    expect(b.partA).toEqual(["1 saved ad is not counted: the AI found no must-have we could judge in it."]);
    expect(roadmapInputs(has("python"), adsViaPage([excelOrKombucha()]), skills).kind).toBe("none-counted");
  });

  it("C8 'and' met so far with a piece not on our list: the whole sentence is not judged, so nothing of it is listed or counted", () => {
    expect(profileReport(soFar(), has("sql"), skills, []).fitLabel).toBe("At best Good (judged: skills, location; 1 must-have not judged)");
    const b = box(has("sql"), soFar());
    expect(b.partA).toEqual([GAP_TITLE, GAP_SUBTITLE, "Python: must-have in 1 ad", NOT_JUDGED_1]);
    expect(b.partB).toEqual([STRONG_NONE, HEADER, `1. Python: unlocks 1 job (${JOB_CAVEAT}). Total so far: 1 job.`, BLOCKED]);
    expect(skillLines(has("sql"), soFar())).toEqual(["Python (not on your profile): must-have in 1 ad"]);
    expect(levelLines(has("sql"), soFar())[1]).toBe("Good: 1 of your 1 saved ad (1 of them “At best”)");
  });

  it("C9 'and' missing with a piece not on our list: the listed skill is named, and the unnamed piece stays 'not judged' on the job", () => {
    const b = box(has("sql"), excelAndKombucha());
    expect(b.partA).toEqual([GAP_TITLE, GAP_SUBTITLE, "Excel: must-have in 1 ad", NOT_JUDGED_1]);
    expect(b.partB).toEqual([STRONG_NONE, HEADER, `1. Excel: unlocks 1 job (${JOB_CAVEAT}). Total so far: 1 job.`, BLOCKED]);
  });

  it("C10 the ten ads of docs/MANUAL-CHECK-TEN-ADS.md: one 'SQL is required.' sentence each, joined per ad only: ten jobs Already Strong, each once", () => {
    const titles = ["Report Clerk", "Data Assistant", "Sales Analyst", "Finance Clerk", "Stock Analyst", "Billing Clerk", "Order Analyst", "Ledger Clerk", "Survey Assistant", "Tally Clerk"];
    const ten = titles.map((t, i) => ad(`t${i}`, t, `Invented ${i + 1} Ltd`, [req("SQL is required.", "must", "sql")]));
    const b = viaPage(has("sql"), ten);
    expect(b.counted).toBe(10);
    expect(b.partA).toEqual(["You meet every requirement we could judge in your 10 saved ads."]);
    expect(b.partB[0]).toBe(`Already Strong: 10 jobs (${titles.map((t, i) => `${t}, Invented ${i + 1} Ltd`).join("; ")})`);
  });

  it("C11 the timeline: an 'or' sentence with nothing met is unlocked by the date of the one skill in progress", () => {
    const quote = "You use Tableau or Python.";
    const job = northlake(req(quote, "must", "tableau"), req(quote, "must", "python"));
    const learning = person({ keptIds: ["sql"] }); // Tableau in progress, expected 2027-03-01
    expect(box(learning, job).timeline).toEqual([
      "Timeline from skills in progress:",
      "These counts assume you learn each skill by its expected date.",
      `By 2027-03-01 (Tableau): 1 more Strong match (${JOB}).`,
    ]);
  });

  it("C12 an 'or' sentence met by the same name: nothing is missing and no internal id shows", () => {
    const proposals = [...PROPOSALS, { name: "Wound care", skillId: "new:wound-care", listed: false, line: 1, quote: "Reporting Analyst", label: "named" as const }];
    const built = buildProfile(
      LINES,
      proposals,
      { keptIds: ["new:wound-care"], added: [], inProgress: [], languages: [], cities: "Berlin", workModes: [], years: "", availableFrom: "" },
      skills,
    );
    const quote = "You do Excel or wound care.";
    const job = northlake(req(quote, "must", "excel"), req(quote, "must", "new:wound-care"));
    const b = box(built, job);
    expect(b.partA).toEqual([MEET_ALL]);
    expect(b.partB).toEqual([STRONG_1, NO_RANKING_OTHER, BLOCKED]);
    expect(skillLines(built, job)).toEqual([
      "Excel (not on your profile): must-have in 1 ad",
      "Wound care (on your profile): must-have in 1 ad",
      "Wound care (on your profile): must-have in 1 ad",
    ]);
  });
});

describe("EC-11c: the typed-skills-list report counts a sentence once (TL)", () => {
  const NOT_JUDGED = " Location, language, work mode, years and start date are not judged here.";
  const typed = (list: string, job: Job) => {
    const { cvLines, lines } = readSkillList(list, skills);
    return skillsOnlyReport(job, cvLines, lines, skills, [{ id: UNLISTED, name: "Kombucha brewing" }]);
  };

  it("T1 'or', partly met: one met row, the line of the met piece only", () => {
    const r = typed("SQL", sqlOrExcel());
    expect(r.rows).toEqual([{ quote: OR, importance: "must", label: "SQL or Excel", status: "met", detail: 'SQL: from your list, line 1: "SQL"' }]);
    expect(r.counts).toEqual({ mustsMet: 1, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.fitLabel).toBe("Strong (skills only)");
    expect(r.explanation).toBe("You meet the only must-have on your list." + NOT_JUDGED);
  });

  it("T2 'or', none met: one missing row naming both", () => {
    const r = typed("Python", sqlOrExcel());
    expect(r.rows).toEqual([{ quote: OR, importance: "must", label: "SQL or Excel", status: "missing", detail: "SQL: not on your list | Excel: not on your list" }]);
    expect(r.counts).toEqual({ mustsMet: 0, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.fitLabel).toBe("Good (skills only)");
    expect(r.explanation).toBe("One must-have is missing: SQL or Excel." + NOT_JUDGED);
  });

  it("T3 'and', one piece met: one missing row; only the unmet piece is named as missing", () => {
    const r = typed("SQL", mixed());
    expect(r.rows).toEqual([
      { quote: MIXED, importance: "must", label: "SQL and Excel", status: "missing", detail: 'SQL: from your list, line 1: "SQL" | Excel: not on your list' },
    ]);
    expect(r.counts).toEqual({ mustsMet: 0, mustsTotal: 1, nicesMet: 0, nicesTotal: 0 });
    expect(r.explanation).toBe("One must-have is missing: Excel." + NOT_JUDGED);
  });

  it("T4 'or' with a piece not on our list: one 'could not judge' row and no level", () => {
    const r = typed("Python", excelOrKombucha());
    expect(r.rows).toEqual([
      {
        quote: OR_UNLISTED,
        importance: "must",
        label: "Excel or Kombucha brewing",
        status: "unlisted",
        detail: "Excel: not on your list | Kombucha brewing: not in our skill list yet, so we could not judge it.",
      },
    ]);
    expect(r.couldNotJudge).toEqual({ musts: 1, nices: 0 });
    expect(r.unlistedRequirements).toBe(1);
    expect(r.fitLabel).toBe("No level (no must-have we could judge)");
  });
});
