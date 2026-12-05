import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { skills } from "@/fixtures/skills";
import BulletsView, { CheckAnswers } from "@/app/BulletsView";
import { bulletCandidates, bulletCandidatesSafe, pairsKey, requestBodyFor, shownPhase, type BulletsPhase } from "@/app/bullets";
import { toViewAnswers } from "@/lib/cv/checkBridge";
import { buildCheckPlan, extrasFor, type Checked } from "@/lib/cv/checkPlan";
import type { ViewAnswer } from "@/lib/cv/engineView";
import { buildProfile, type BuiltProfile, type ConfirmState } from "@/lib/cv/profile";
import type { CvSkill } from "@/lib/engine/fromCv";
import type { Job, Requirement } from "@/lib/engine/types";
import { BULLETS_BUTTON_OPEN, BULLETS_NOTHING_TO_WRITE } from "@/lib/saved/messages";
import { writeBulletsRequestSchema } from "@/lib/schemas/bullets";
import { ad } from "./support/roadmapFixtures";

// CR-17, tests first (CR-12 open product point 2; owner's decision of 2026-12-05): a requirement the AI check judged MET, with a CV line the code has
// verified, is a bullet candidate too. The engine's pairs come first (musts, then nice-to-haves), then the check's met rows (musts, then nice-to-haves, in
// the ad's order); one pair for each CV line; at most 5; ids 1..n. Never a row judged not met, partly met or not answered, never an unverified line, never a
// line with a learning marker. Every expected pair below was worked out by hand before the code. Invented text only.

const CV = [
  "Alex Example", // 1
  "Wrote SQL queries for the weekly report", // 2
  "Dressed and monitored wounds on a surgical ward", // 3
  "Booked new patients in at the front desk", // 4
  "Currently learning to brew kombucha at home", // 5
  "Answered visitors at the reception counter", // 6
  "Counted the linen stock every Friday", // 7
  "Washed and sorted the ward trolleys", // 8
  "Filed discharge letters in date order", // 9
  "Made up beds for the night shift", // 10
  "Kept the books in Excel", // 11
];

const prop = (name: string, skillId: string, line: number, quote: string): CvSkill => ({ name, skillId, listed: true, line, quote, label: "named" });
const SQL = prop("SQL", "sql", 2, "SQL");
const EXCEL = prop("Excel", "excel", 11, "Excel");
const confirm = (keptIds: string[]): ConfirmState => ({ keptIds, added: [], inProgress: [], languages: [], cities: "Berlin", workModes: [], years: "", availableFrom: "" });
const person = (lines: string[] = CV, proposals: CvSkill[] = [SQL]): BuiltProfile => buildProfile(lines, proposals, confirm(proposals.map((p) => p.skillId)), skills);

const req = (importance: "must" | "nice", id: string, quote: string): Requirement => ({ skillIds: [id], importance, quote });
const jobOf = (reqs: Requirement[]): Job => ad("pasted-ad", "Invented Ad", "Invented Co", reqs);

const R_SQL = req("must", "sql", "You write SQL queries.");
const R_WOUND = req("must", "new:wound-care", "You can care for wounds.");
const R_INTAKE = req("must", "new:patient-intake", "You can run patient intake.");
const R_KOMBUCHA = req("nice", "new:kombucha", "Kombucha is a plus.");
const R_DESK = req("nice", "new:reception", "Reception work is a plus.");

// A verified met answer, as the page holds it after toViewAnswers: the requirement's place in the ad, and the CV line the check cited.
const met = (index: number, line: number, lines: string[] = CV): ViewAnswer => ({
  index,
  verdict: "met",
  entry: { name: `CV line ${line}`, skillId: `line:${line}`, evidence: { line, text: lines[line - 1] }, inferred: false },
  quote: lines[line - 1],
});
const brief = (pairs: { id: number; requirement: string; line: number; text: string }[]) => pairs.map((p) => [p.id, p.requirement, p.line, p.text]);

// The click's own way: the plan of the check, the route's reply, the page's proof (toViewAnswers), and the answers the page may use (extrasFor).
type Reply = { requirement: number; verdict: "met" | "partly" | "none"; entry: number | null; quote: string | null };
function checkedVia(job: Job, built: BuiltProfile, answers: Reply[]): Checked {
  const plan = buildCheckPlan(job, built, skills, null);
  const bridged = toViewAnswers({ requirements: plan.requirements, entries: plan.entries }, { answers, thrownAway: 0 });
  if (!bridged.ok) throw new Error("the invented reply has a bad shape");
  return { key: plan.key, answers: bridged.answers, thrownAway: bridged.thrownAway, sent: plan.requirements.length };
}
const usable = (checked: Checked | null, job: Job, built: BuiltProfile) => extrasFor(checked, buildCheckPlan(job, built, skills, null))?.answers;

describe("CR-17: a requirement the check judged met gives a pair", () => {
  it("A1: the only met row comes from the check: one pair, with the line the check cited", () => {
    const job = jobOf([R_WOUND]);
    const built = person();
    expect(bulletCandidates(job, built)).toEqual([]); // without a check: nothing, as before
    // sent: requirement 1 = wound care; entry n = line n
    const checked = checkedVia(job, built, [{ requirement: 1, verdict: "met", entry: 3, quote: "Dressed and monitored wounds" }]);
    expect(bulletCandidates(job, built, usable(checked, job, built))).toEqual([{ id: 1, requirement: "You can care for wounds.", skillId: "", line: 3, text: CV[2] }]);
  });

  it("A2: the engine's pairs come first (also a nice-to-have of the engine), then the check's musts, then its nice-to-haves, each in the ad's order", () => {
    const job = jobOf([R_DESK, R_WOUND, req("nice", "sql", "SQL is a plus."), R_INTAKE]);
    const answers = [met(0, 6), met(1, 3), met(3, 4)];
    expect(brief(bulletCandidates(job, person(), answers))).toEqual([
      [1, "SQL is a plus.", 2, CV[1]],
      [2, "You can care for wounds.", 3, CV[2]],
      [3, "You can run patient intake.", 4, CV[3]],
      [4, "Reception work is a plus.", 6, CV[5]],
    ]);
  });

  it("A3: a line the engine uses is not used again; two check rows on one line give one pair (the first in the order)", () => {
    const job = jobOf([R_SQL, R_WOUND, R_INTAKE, R_DESK]);
    const answers = [met(1, 2), met(2, 4), met(3, 4)];
    expect(brief(bulletCandidates(job, person(), answers))).toEqual([
      [1, "You write SQL queries.", 2, CV[1]],
      [2, "You can run patient intake.", 4, CV[3]],
    ]);
    // a must of the check beats a nice-to-have of the check for the same line, whatever the ad's order
    expect(brief(bulletCandidates(jobOf([R_DESK, R_INTAKE]), person(), [met(0, 4), met(1, 4)]))).toEqual([[1, "You can run patient intake.", 4, CV[3]]]);
  });

  it("A4: judged not met, partly met or not answered: no pair", () => {
    const job = jobOf([R_WOUND, R_INTAKE, R_DESK]);
    const built = person();
    const checked = checkedVia(job, built, [
      { requirement: 1, verdict: "none", entry: null, quote: null },
      { requirement: 2, verdict: "partly", entry: 4, quote: "Booked new patients" },
      // requirement 3 is not answered
    ]);
    expect(checked.answers.map((a) => a.verdict)).toEqual(["none", "partly"]);
    expect(bulletCandidates(job, built, usable(checked, job, built))).toEqual([]);
  });

  it("A5: no verified line, no pair: a quote that is not on the line, a met answer with no entry, a line text or number that is not the profile's", () => {
    const job = jobOf([R_WOUND]);
    const built = person();
    const checked = checkedVia(job, built, [{ requirement: 1, verdict: "met", entry: 4, quote: "Dressed and monitored wounds" }]); // the quote is on line 3, not 4
    expect(checked.thrownAway).toBe(1);
    expect(bulletCandidates(job, built, usable(checked, job, built))).toEqual([]);
    const good = met(0, 3);
    expect(bulletCandidates(job, built, [{ ...good, entry: null }])).toEqual([]);
    expect(bulletCandidates(job, built, [{ ...good, entry: { ...good.entry!, evidence: { line: 3, text: "Led the surgical ward" } } }])).toEqual([]);
    expect(bulletCandidates(job, built, [{ ...good, entry: { ...good.entry!, evidence: { line: 4, text: CV[2] } } }])).toEqual([]);
    expect(bulletCandidates(job, built, [{ ...good, entry: { ...good.entry!, evidence: { line: 40, text: CV[2] } } }])).toEqual([]);
  });

  it("A6: a line with a learning marker gives no pair (English and German)", () => {
    expect(bulletCandidates(jobOf([R_KOMBUCHA]), person(), [met(0, 5)])).toEqual([]);
    const german = [...CV];
    german[4] = "Ich lerne Kombucha zu brauen";
    expect(bulletCandidates(jobOf([R_KOMBUCHA]), person(german), [met(0, 5, german)])).toEqual([]);
  });

  it("A7: answers of a check made on another ad or another CV give no pair", () => {
    const job = jobOf([R_WOUND]);
    const built = person();
    const checked = checkedVia(job, built, [{ requirement: 1, verdict: "met", entry: 3, quote: "Dressed and monitored wounds" }]);
    expect(usable(checked, job, built)).toHaveLength(1);
    const otherAd = jobOf([R_INTAKE]);
    expect(usable(checked, otherAd, built)).toBeUndefined();
    expect(bulletCandidates(otherAd, built, usable(checked, otherAd, built))).toEqual([]);
    const lines = [...CV];
    lines[2] = "Cleaned the surgical ward";
    const otherProfile = person(lines);
    expect(usable(checked, job, otherProfile)).toBeUndefined();
    expect(bulletCandidates(job, otherProfile, usable(checked, job, otherProfile))).toEqual([]);
    expect(bulletCandidates(job, otherProfile, checked.answers)).toEqual([]); // even if handed in: line 3 no longer says this
    expect(bulletCandidates(job, null, checked.answers)).toEqual([]);
  });

  it("A8: at most 5 pairs, the engine's first, numbered 1..5", () => {
    const job = jobOf([
      req("must", "new:a", "Linen counting is needed."),
      R_SQL,
      req("must", "new:b", "Trolley washing is needed."),
      req("must", "excel", "Excel is required."),
      req("must", "new:c", "Letter filing is needed."),
      req("must", "new:d", "Bed making is needed."),
      R_DESK,
    ]);
    const answers = [met(0, 7), met(2, 8), met(4, 9), met(5, 10), met(6, 6)];
    expect(brief(bulletCandidates(job, person(CV, [SQL, EXCEL]), answers))).toEqual([
      [1, "You write SQL queries.", 2, CV[1]],
      [2, "Excel is required.", 11, CV[10]],
      [3, "Linen counting is needed.", 7, CV[6]],
      [4, "Trolley washing is needed.", 8, CV[7]],
      [5, "Letter filing is needed.", 9, CV[8]],
    ]);
  });

  it("A9: a check row the route would refuse (a requirement over 300 characters) is not sent; the next takes its place", () => {
    const job = jobOf([req("must", "new:long", "a".repeat(301)), R_INTAKE]);
    expect(brief(bulletCandidates(job, person(), [met(0, 3), met(1, 4)]))).toEqual([[1, "You can run patient intake.", 4, CV[3]]]);
  });

  // CR-19 changed the second expectation: it used to add a pair with line 3, which the report's one row for this sentence does not cite.
  it("A10: one ad sentence: 'or' with a listed piece met gives only the engine's pair, whether the check says partly or met: the row cites the listed line", () => {
    const words = "SQL or wound care is needed.";
    const job = jobOf([req("must", "sql", words), req("must", "new:wound-care", words)]);
    const partly: ViewAnswer = { ...met(1, 3), verdict: "partly" };
    expect(brief(bulletCandidates(job, person(), [partly]))).toEqual([[1, words, 2, CV[1]]]);
    expect(brief(bulletCandidates(job, person(), [met(1, 3)]))).toEqual([[1, words, 2, CV[1]]]);
  });

  it("A10b: a sentence of two open pieces is one row: one answer, one pair", () => {
    const words = "You can care for wounds and run patient intake.";
    const job = jobOf([req("nice", "new:wound-care", words), req("must", "new:patient-intake", words)]);
    const built = person();
    const checked = checkedVia(job, built, [{ requirement: 1, verdict: "met", entry: 3, quote: "Dressed and monitored wounds" }]);
    expect(brief(bulletCandidates(job, built, usable(checked, job, built)))).toEqual([[1, words, 3, CV[2]]]);
  });

  it("A11: the body sent keeps its shape (id, requirement, line), the route's schema accepts it, and no answers means the same pairs as before", () => {
    const job = jobOf([R_SQL, R_WOUND]);
    const pairs = bulletCandidates(job, person(), [met(1, 3)]);
    const body = requestBodyFor(pairs);
    expect(body).toEqual({
      pairs: [
        { id: 1, requirement: "You write SQL queries.", line: CV[1] },
        { id: 2, requirement: "You can care for wounds.", line: CV[2] },
      ],
    });
    expect(writeBulletsRequestSchema.safeParse(body).success).toBe(true);
    const before = [{ id: 1, requirement: "You write SQL queries.", skillId: "sql", line: 2, text: CV[1] }];
    for (const none of [undefined, []]) expect(bulletCandidates(job, person(), none)).toEqual(before);
    expect(bulletCandidatesSafe(job, person(), [met(1, 3)])).toEqual({ kind: "pairs", pairs });
  });
});

describe("CR-17: the block on the page", () => {
  const draw = (answers: ViewAnswer[] | undefined) =>
    renderToStaticMarkup(createElement(CheckAnswers.Provider, { value: answers }, createElement(BulletsView, { job: jobOf([R_WOUND]), built: person() })));

  it("V1: with only a check-met row, 'nothing to write from' is gone and the button is there; without the check it stays", () => {
    expect(draw(undefined)).toContain(BULLETS_NOTHING_TO_WRITE);
    expect(draw(undefined)).not.toContain(BULLETS_BUTTON_OPEN);
    expect(draw([met(0, 3)])).toContain(BULLETS_BUTTON_OPEN);
    expect(draw([met(0, 3)])).not.toContain(BULLETS_NOTHING_TO_WRITE);
  });

  it("V2: what is on screen belongs to the pairs it was written for: other pairs close the block; a call that is waiting stays shown", () => {
    const job = jobOf([R_SQL, R_WOUND]);
    const one = pairsKey(bulletCandidates(job, person()));
    const two = pairsKey(bulletCandidates(job, person(), [met(1, 3)]));
    expect(two).not.toBe(one);
    expect(pairsKey(bulletCandidates(job, person(), []))).toBe(one);
    const shown: BulletsPhase = { kind: "shown", bullets: [], dropped: 0 };
    expect(shownPhase({ key: one, phase: shown }, one)).toEqual(shown);
    expect(shownPhase({ key: one, phase: shown }, two)).toEqual({ kind: "idle" });
    expect(shownPhase({ key: one, phase: { kind: "failed", line: "x" } }, two)).toEqual({ kind: "idle" });
    expect(shownPhase({ key: one, phase: { kind: "waiting" } }, two)).toEqual({ kind: "waiting" });
  });

  it("V3: the page hands the block the check's answers by the same rule the report uses (extrasFor on the plan of the ad and profile in use)", () => {
    const page = readFileSync("app/page.tsx", "utf8");
    expect(page).toContain("const checkAnswers = plan ? extrasFor(checked, plan)?.answers : undefined;");
    expect(page).toMatch(/<CheckAnswers\.Provider value=\{checkAnswers\}>\s*<BulletsView /);
  });
});
