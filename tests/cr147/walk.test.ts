// CR-147, written before the repairs: what a fresh helper (an AI, pictures only) rated 3 on three invented people's walk to the plan. Expected values by hand. Invented texts.
//   1. (the glued duties: tests/cr146, A6.)
//   2. A normal job ad was called "not a job ad": "What we ask" is a heading of ads, and "2 years of office experience" asks for something.
//   3. "Move up" named a task that already stands first under its job, or second under the top job.
//   4. "Nothing to move" read as false beside lines that prove a must-have in part.
//   5. A language the CV never names got "Write your true level".
//   6. "Leave out or shorten" named lines that show record keeping and ordering, for an office job.
import { describe, expect, it } from "vitest";
import { seemsLikeJobAd } from "@/lib/v2/live/adWarning";
import { cvPlan, planText, type PlanLine } from "@/lib/v2/plan/cvPlan";
import * as W from "@/lib/v2/plan/wording";
import type { LiveRow } from "@/lib/v2/live/pipeline";
import type { Group, ReqType, Status } from "@/lib/v2/verdict";

const NOW = new Date("2026-12-28T10:00:00Z");
const cv = (...texts: string[]): PlanLine[] => texts.map((text, i) => ({ id: `L${i + 1}`, text }));
const row = (id: string, group: Group, type: ReqType, quote: string, status: Status, cited: PlanLine[] = []): LiveRow => ({
  id, group, type, quote, summary: quote, status, reason: "", reasonBy: null, rule: null, lines: cited, hints: [],
});

describe("CR-147: a normal ad is not called something else", () => {
  it.each([
    "Office Coordinator at Example Insurance Ltd\nWe are a small and friendly team.\nWhat we ask\n2 years of office experience.\nConfident with Excel.\nGerman at B1.",
    "Junior Sales Associate at Example Software Ltd\nWhat we ask\n4 years of experience with customers.\nCash handling.\nFluent English.\nA cheerful manner.",
  ])("an ad with the heading 'What we ask' (%#)", (ad) => {
    expect(seemsLikeJobAd(ad)).toBe(true);
  });
  it("a page that only says what it asks of its readers is still warned about", () => {
    expect(seemsLikeJobAd("Our library rules for every visitor who comes to the reading room on weekdays\nWhat we ask\nPlease keep quiet and leave the books where you found them.")).toBe(false);
  });
});

describe("CR-147: Move up", () => {
  // the jobs stand in the second half of the CV, so only the job rule can hold a line there back
  const lines = cv(
    "Jane Sample", "Profile", "A calm person", "Likes order", "Lives in Berlin", "Drives a car", "Sings well", "Reads a lot",
    "Experience", "Clerk, Sample AG, 2014 - 2025", "Ordered goods", "Checked invoices in SAP", "Made the monthly tables", "Helped the trainees",
    "Helper, Example Ltd, 2011 - 2013", "Kept the post in order", "Kept the keys",
  );
  const moved = (cited: number[]) => cvPlan([row("R1", "must", "tool", "SAP", "met", cited.map((n) => lines[n - 1]))], lines, "", NOW).moveUp.map((m) => m.line.id);
  it("a task first under its job is not moved up, also under an older job", () => {
    expect(moved([16])).toEqual([]);
  });
  it("the first two tasks under the top job stand high enough", () => {
    expect(moved([11])).toEqual([]);
    expect(moved([12])).toEqual([]);
  });
  it("a task further down still is", () => {
    expect(moved([13])).toEqual(["L13"]);
    expect(moved([17])).toEqual(["L17"]);
  });
});

describe("CR-147: the newest job first", () => {
  const nurse = cv("Jane Sample", "Experience", "Nurse, Sample Hospital, 03/2019 - 09/2024", "Sorted the post", "Clinic Receptionist, Sample Centre, 01/2025 - 06/2025", "Kept the keys");
  it("a newer job below an older one is named, and the copied plan says it too", () => {
    const plan = cvPlan([], nurse, "", NOW);
    expect(plan.newest?.id).toBe("L5");
    expect(planText(plan, null)).toContain(W.NEWEST_NOTE);
    expect(planText(plan, null)).toContain("Clinic Receptionist, Sample Centre");
    expect(planText(plan, null)).not.toContain(W.MOVE_NONE);
  });
  it("with the title above its dates, the title is named", () => {
    expect(cvPlan([], cv("Jane Sample", "Experience", "Nurse", "03/2019 - 09/2024", "Sorted the post", "Receptionist", "01/2025 - 06/2025", "Kept the keys"), "", NOW).newest?.text).toBe("Receptionist");
  });
  it.each([
    ["newest first", cv("Jane Sample", "Experience", "Receptionist, 01/2025 - 06/2025", "Kept the keys", "Nurse, 03/2019 - 09/2024", "Sorted the post")],
    ["both still running", cv("Jane Sample", "Experience", "Barista, seit 03/2022", "Kept the keys", "Helper, seit 05/2024", "Sorted the post")],
    ["a time away is not a job", cv("Jane Sample", "Experience", "Nurse, 03/2019 - 09/2024", "Sorted the post", "Career break, 01/2025 - 06/2025", "Travelled")],
    ["another part of the CV has its own order", cv("Jane Sample", "Experience", "Nurse, 03/2019 - 09/2024", "Sorted the post", "Internships", "Office intern, 01/2025 - 06/2025", "Kept the keys")],
    ["no part about work: the order is not judged", cv("Jane Sample", "Nurse, 03/2019 - 09/2024", "Sorted the post", "Receptionist, 01/2025 - 06/2025", "Kept the keys")],
  ])("%s: nothing is named", (_name, lines) => {
    expect(cvPlan([], lines, "", NOW).newest).toBeNull();
  });
});

describe("CR-147: Don't claim", () => {
  const lines = cv("Jane Sample", "Sorted the post", "Languages: English (native), German (A2)");
  it("a language the CV never names: speak it or leave it out; one it names: its true level", () => {
    const rows = [row("R1", "must", "language", "Spanish at B1", "missing"), row("R2", "must", "language", "German at C1", "missing")];
    const plan = cvPlan(rows, lines, "", NOW);
    expect(plan.dontClaim.map((d) => [d.asks, d.speak])).toEqual([["Spanish at B1", true], ["German at C1", false]]);
    const text = planText(plan, null);
    expect(text).toContain(W.CLAIM_ADVICE.speak);
    expect(text).toContain(W.CLAIM_ADVICE.language);
  });
});

describe("CR-147: Leave out or shorten spares what most jobs value", () => {
  const spared = [
    "Kept patient records up to date in the hospital system",
    "Ordered dressings and supplies for the ward every week",
    "Trained the new people on the late shift",
    "Betreute die Auszubildenden in der ganzen Abteilung",
    "Planned the rota for twelve people",
  ];
  it("B1: none of these is offered; a line that shows none of it still is", () => {
    const lines = cv("Jane Sample", "Experience", "Nurse, Sample Hospital, 2019 - 2024", ...spared, "Sang in the choir of the hospital", "Watered the plants in the hall", "Painted the fence behind the house");
    const offered = cvPlan([], lines, "", NOW).leaveOut.map((l) => l.text);
    expect(offered).toEqual(["Sang in the choir of the hospital", "Watered the plants in the hall", "Painted the fence behind the house"]);
  });
});
