import { describe, expect, it } from "vitest";
import { analyticsFrom } from "@/app/analytics";
import { profileReport } from "@/app/fitReport";
import { levelCountLine } from "@/lib/saved/messages";
import { ad, must, nice, person, skills, UNLISTED } from "./support/roadmapFixtures";
import { inputsViaPage } from "./support/viaPage";

// CR-11 fix 3: an "At best" level is no longer hidden in the analytics. Every expected line below was worked out by hand before the code was changed.
// The invented person of tests/support/roadmapFixtures.ts: SQL and Excel had, Tableau in progress, no Python, city Berlin.
//   b1 must SQL, must <not in the list>             -> Strong, "At best" (one must-have not judged)
//   b2 must SQL                                     -> Strong
//   b3 must SQL, must Python, must <not in the list> -> Good (Python missing), "At best"
//   b4 must SQL, must Python, nice <not in the list> -> Good; only a nice-to-have is not judged, so no "At best"
//   b5 must SQL, must <not in the list>, other city  -> Long shot: it keeps its plain name, so it is not counted as "At best"
const b1 = () => ad("b1", "Clerk One", "Invented Co One", [must("sql"), must(UNLISTED)]);
const b2 = () => ad("b2", "Clerk Two", "Invented Co Two", [must("sql")]);
const b3 = () => ad("b3", "Clerk Three", "Invented Co Three", [must("sql"), must("python"), must(UNLISTED)]);
const b4 = () => ad("b4", "Clerk Four", "Invented Co Four", [must("sql"), must("python"), nice(UNLISTED)]);
const b5 = () => ad("b5", "Clerk Five", "Invented Co Five", [must("sql"), must(UNLISTED)], { location: "Exampleville" });

const levelLines = (jobs: ReturnType<typeof b1>[]) => {
  const a = analyticsFrom(inputsViaPage(person(), jobs), person(), skills, undefined, 1);
  if (a === null) throw new Error("analytics were expected");
  return a.lines.filter((l) => l.kind === "level").map((l) => [l.text, l.bar]);
};

describe("CR-11: At best in the analytics' level lines", () => {
  it("AB1: the line itself: the bracket only when the number is more than 0", () => {
    expect(levelCountLine("Strong", 3, 10, 1)).toBe("Strong: 3 of your 10 saved ads (1 of them “At best”)");
    expect(levelCountLine("Good", 2, 4, 2)).toBe("Good: 2 of your 4 saved ads (2 of them “At best”)");
    expect(levelCountLine("Strong", 1, 1, 1)).toBe("Strong: 1 of your 1 saved ad (1 of them “At best”)");
    expect(levelCountLine("Strong", 3, 10, 0)).toBe("Strong: 3 of your 10 saved ads");
  });

  it("AB2: the five ads are labelled as the hand case says", () => {
    const labels = [b1(), b2(), b3(), b4(), b5()].map((j) => profileReport(j, person(), skills, []).fitLabel.split(" (")[0]);
    expect(labels).toEqual(["At best Strong", "Strong", "At best Good", "Good", "Long shot"]);
  });

  it("AB3: an 'At best Strong' ad counts under Strong AND in the at-best number; the bars are the level counts as before", () => {
    expect(levelLines([b1(), b2(), b3(), b4(), b5()])).toEqual([
      ["Strong: 2 of your 5 saved ads (1 of them “At best”)", { n: 2, of: 5 }],
      ["Good: 2 of your 5 saved ads (1 of them “At best”)", { n: 2, of: 5 }],
      ["Stretch: 0 of your 5 saved ads", { n: 0, of: 5 }],
      ["Long shot: 1 of your 5 saved ads", { n: 1, of: 5 }],
    ]);
  });

  it("AB4: with no 'At best' ad, no line has brackets", () => {
    expect(levelLines([b2(), b4()])).toEqual([
      ["Strong: 1 of your 2 saved ads", { n: 1, of: 2 }],
      ["Good: 1 of your 2 saved ads", { n: 1, of: 2 }],
      ["Stretch: 0 of your 2 saved ads", { n: 0, of: 2 }],
      ["Long shot: 0 of your 2 saved ads", { n: 0, of: 2 }],
    ]);
  });
});
