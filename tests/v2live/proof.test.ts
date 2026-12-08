import { createElement } from "react";
import { describe, expect, it } from "vitest";
import ResultView from "@/app/v2/ResultView";
import { skills } from "@/fixtures/skills";
import { engineView } from "@/lib/cv/engineView";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import type { Job } from "@/lib/engine/types";
import { checkMatchWithRule } from "@/lib/v2/cantTellRule";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import { decideLogistics, type AdLogistics, type CvAvailability, type CvLogistics } from "@/lib/v2/logisticsRule";
import type { LogicalLine } from "@/lib/v2/logicalLines";
import { AD_READ, AD_TEXT, CV_FACTS, CV_LINES, standIn, type Script } from "./standIns";
import { words } from "./pageText";

// CR-66 B: a requirement is "met" or "partly" only when it shows its proof, and a condition of the job that asks nothing of the person is not counted. Written BEFORE the rules changed. Every value is
// WORKED BY HAND from the round's words (docs/rounds/CR-66.md part B):
//  - proof, in version 2, is a CV line that exists (version 2 takes no setting from the person);
//  - "Remote, from anywhere", which names no place, asks nothing: it is a condition, listed apart, in none of met, partly, missing, and not in the must-have total;
//  - a requirement that asks for remote work AND something else is judged on the something else alone;
//  - a met or partly that rests on a fact with no CV line (or a line the CV does not have) is "Couldn't confirm"; every part it rests on needs its line;
//  - a "missing" claims nothing about the CV, so it needs no line.

const NONE: AdLogistics = { kinds: [], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null };
const ANYWHERE: AdLogistics = { ...NONE, kinds: ["place"], mode: "remote" };
const HOURS: AdLogistics = { ...NONE, kinds: ["hours"], hoursMin: 20, hoursMax: 20 };
const BERLIN: AdLogistics = { ...NONE, kinds: ["place"], mode: "on_site", places: [{ city: "Berlin", region: null, country: "DE", nearby: false }] };
const avail = (a: Partial<CvAvailability>): CvAvailability => ({ hoursMin: null, hoursMax: null, start: null, durationWeeks: null, contract: null, otherKind: null, holds: true, lines: ["L2"], ...a });
const facts = (cv: Partial<CvLogistics>): CvLogistics => ({ place: null, availability: [], permits: [], ...cv });
const at = (city: string, lines: string[]) => ({ city, region: null, country: "DE", lines });

const LINES: LogicalLine[] = [
  { id: "L1", text: "Based in Berlin", from: [1] },
  { id: "L2", text: "Available 10 to 40 hours a week", from: [2] },
];
const rule = (logistics: AdLogistics, cv: CvLogistics) => checkMatchWithRule({ results: [] }, [{ id: "R1", type: "logistics", quote: "q", logistics }], LINES, { logistics: cv })[0];

describe("CR-66 B: a job condition that asks nothing", () => {
  it("PR1: remote from anywhere is a condition: no status of met or partly, no line, no reason", () => {
    expect(decideLogistics(ANYWHERE, facts({}))).toMatchObject({ status: "cant_tell", condition: true, lines: [] });
    expect(rule(ANYWHERE, facts({ place: at("Berlin", ["L1"]) }))).toMatchObject({ status: "cant_tell", rule: "condition", lines: [], reason: null, refused: null });
  });
  it("PR2: remote from anywhere with hours: the hours alone decide it", () => {
    const both: AdLogistics = { ...HOURS, kinds: ["place", "hours"], mode: "remote" };
    expect(rule(both, facts({ availability: [avail({ hoursMin: 10, hoursMax: 40 })] }))).toMatchObject({ status: "met", rule: "logistics", lines: ["L2"] });
    expect(rule(both, facts({}))).toMatchObject({ status: "cant_tell", rule: "logistics" }); // it was "met" with no line before CR-66
    expect(rule(both, facts({ availability: [avail({ hoursMin: 40, hoursMax: 40 })] }))).toMatchObject({ status: "missing", rule: "logistics" });
  });
  it("PR3: remote WITHIN a place is still judged: it asks where the person is", () => {
    const withinDe: AdLogistics = { ...ANYWHERE, places: [{ city: null, region: null, country: "DE", nearby: false }] };
    expect(rule(withinDe, facts({ place: at("Berlin", ["L1"]) }))).toMatchObject({ status: "met", rule: "logistics", lines: ["L1"] });
    expect(rule(withinDe, facts({}))).toMatchObject({ status: "cant_tell", rule: "logistics" });
  });
});

describe("CR-66 B: no line, no met", () => {
  for (const [name, lines] of [["no line", []], ["a line the CV does not have", ["L99"]]] as [string, string[]][]) {
    it(`PR4: a place met or partly that cites ${name} is not counted`, () => {
      expect(rule(BERLIN, facts({ place: at("Berlin", lines) }))).toMatchObject({ status: "unconfirmed", lines: [], reason: null });
      expect(rule(BERLIN, facts({ place: at("Worms", lines) }))).toMatchObject({ status: "unconfirmed", lines: [] }); // it would be partly
    });
    it(`PR5: hours, a permit and a licence that cite ${name} are not counted`, () => {
      expect(rule(HOURS, facts({ availability: [avail({ hoursMin: 10, hoursMax: 40, lines })] })).status).toBe("unconfirmed");
      expect(rule({ ...NONE, kinds: ["permit"], permitCountry: "DE" }, facts({ permits: [{ country: "DE", holds: true, lines }] })).status).toBe("unconfirmed");
      expect(rule({ ...NONE, kinds: ["other"], otherKind: "driving_licence" }, facts({ availability: [avail({ otherKind: "driving_licence", lines })] })).status).toBe("unconfirmed");
    });
  }
  it("PR6: a part of a met that has no line is enough to refuse it: the place has none, the hours have one", () => {
    const both: AdLogistics = { ...BERLIN, kinds: ["place", "hours"], hoursMin: 20, hoursMax: 20 };
    expect(rule(both, facts({ place: at("Berlin", []), availability: [avail({ hoursMin: 10, hoursMax: 40 })] })).status).toBe("unconfirmed");
    expect(rule(both, facts({ place: at("Berlin", ["L1"]), availability: [avail({ hoursMin: 10, hoursMax: 40 })] }))).toMatchObject({ status: "met", lines: ["L1", "L2"] });
  });
  it("PR7: a missing needs no line", () => {
    expect(rule(HOURS, facts({ availability: [avail({ hoursMin: 40, hoursMax: 40, lines: [] })] })).status).toBe("missing");
  });
  it("PR8: of two facts that fit equally, the one with a line is used", () => {
    expect(rule(HOURS, facts({ availability: [avail({ hoursMin: 10, hoursMax: 40, lines: [] }), avail({ hoursMin: 10, hoursMax: 40, lines: ["L2"] })] }))).toMatchObject({ status: "met", lines: ["L2"] });
  });
});

// The stand-in's check (tests/v2live/pipeline.test.ts) with one more must-have, "Remote, from anywhere" (R7). By hand: R1 met, R2 missing, R3 partly, R5 met as before; R7 is a condition. So the must-haves
// stay 4 (met 2, partly 1, missing 1). BEFORE CR-66 R7 was "met" with no line: 5 must-haves, 3 met.
const REMOTE_AD = `${AD_TEXT} Remote, from anywhere.`;
const REMOTE_READ = { ...AD_READ, requirements: [...AD_READ.requirements, { group: "must" as const, type: "logistics" as const, quote: "Remote, from anywhere", summary: "Remote", logistics: ANYWHERE }] };
const live = async (script: Script, adText = AD_TEXT) => (await runLiveCheck({ lines: CV_LINES, adText }, { generate: standIn({ script }).generate, modelId: "m" })).report;

describe("CR-66 B: in the live check and on the page", () => {
  it("PR9: the condition is a row of its own kind, in none of the counts", async () => {
    const report = await live({ ad: REMOTE_READ }, REMOTE_AD);
    expect(report.rows.find((r) => r.id === "R7")).toMatchObject({ status: "cant_tell", rule: "condition", reason: "", reasonBy: null, lines: [], hints: [] });
    expect(report.verdict).toMatchObject({ judged: 4, mustTotal: 4, mustJudged: 4, mustMet: 2, mustPartly: 1, level: "Long shot" });
  });
  it("PR10: the page lists it apart, under its own heading, with no status word", async () => {
    const report = await live({ ad: REMOTE_READ }, REMOTE_AD);
    const page = words(createElement(ResultView, { report, onAgain: () => {} })).split("\n");
    const heading = page.indexOf(L.LIVE_CONDITIONS_TITLE);
    expect(heading).toBeGreaterThan(page.indexOf(L.LIVE_REQUIREMENTS_TITLE));
    expect(page.slice(heading)).toContain("Remote, from anywhere");
    expect(page.slice(0, heading)).not.toContain("Remote, from anywhere");
    expect(page.slice(heading, heading + 3)).toEqual([L.LIVE_CONDITIONS_TITLE, L.LIVE_CONDITIONS_NOTE, "Remote, from anywhere"]);
    expect(words(createElement(ResultView, { report: await live({}), onAgain: () => {} }))).not.toContain(L.LIVE_CONDITIONS_TITLE);
  });
  it("PR11: hours the CV reading states with no line are 'Couldn't confirm', and not counted: met 1 of 4", async () => {
    const report = await live({ cvfacts: { ...CV_FACTS, availability: CV_FACTS.availability.map((a) => ({ ...a, lines: [] })) } });
    expect(report.rows.find((r) => r.id === "R5")).toMatchObject({ status: "unconfirmed", lines: [], reason: L.UNCONFIRMED_REASON, reasonBy: "code" });
    expect(report.verdict).toMatchObject({ judged: 3, mustTotal: 4, mustJudged: 3, mustMet: 1, mustPartly: 1 });
  });
  it("PR12: the new words (DRAFT), exactly", () => {
    expect([L.LIVE_CONDITIONS_TITLE, L.LIVE_CONDITIONS_NOTE]).toEqual(["Conditions of the job", "These ask nothing of you, so they are not counted."]);
  });
});

// Version 1: the same rule. Its page proves every answer again before it gets here (lib/cv/checkBridge.ts); the engine's view now refuses a "partly" with no entry too, as it already refused a "met".
describe("CR-66 B: version 1", () => {
  it("PR13: an answer of met or partly with no CV line is left unanswered", () => {
    const built = buildProfile(["Kept sheets"], [], initialConfirm([]), skills);
    const job: Job = { id: "j", title: "t", company: null, source: null, constraints: { languages: [], location: null, remote: null, minYears: null, startDate: null, otherConditions: [] }, requirements: [{ skillIds: ["new:made-up-thing"], importance: "must", quote: "A made-up thing" }] };
    for (const verdict of ["met", "partly"] as const) {
      const view = engineView(job, built, { answers: [{ index: 0, verdict, entry: null, quote: null }] });
      expect(view.aiJudged ?? [], verdict).toEqual([]);
      expect(view.couldNotJudge, verdict).toHaveLength(1);
    }
  });
});
