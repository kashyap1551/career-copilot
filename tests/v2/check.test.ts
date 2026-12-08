import { describe, expect, it } from "vitest";
import { checkAdRead, checkCvRead, checkMatch } from "@/lib/v2/check";
import type { LogicalLine } from "@/lib/v2/logicalLines";
import type { AdRead, CvRead, MatchAnswer } from "@/lib/v2/schemas";

// CR-44 part E: what the code does with the AI's answers. Invented texts only. Hand-worked: see each test.

const line = (n: number, text: string): LogicalLine => ({ id: `L${n}`, text, from: [n] });
const CV = [line(1, "Sam Example, junior developer, Exampletown"), line(2, "Built a small web shop in TypeScript and React"), line(3, "Languages: English (native), German (B1)")];
const res = (requirement: string, status: MatchAnswer["results"][number]["status"], lines: string[], quote: string | null) => ({ requirement, status, lines, quote, reason: "x" });

describe("CR-44 checkMatch", () => {
  it("CM1: a met with a real line and words that are in it stands", () => {
    const out = checkMatch({ results: [res("R1", "met", ["L2"], "web shop in TypeScript")] }, ["R1"], CV);
    expect(out).toEqual([{ requirement: "R1", asked: "met", status: "met", refused: null, lines: ["L2"] }]);
  });

  it("CM2: a met or partly with no line, with a line that does not exist, or with words that are not in the line is refused and becomes 'unconfirmed'", () => {
    const out = checkMatch(
      {
        results: [
          res("R1", "met", [], "TypeScript"),
          res("R2", "met", ["L9"], "TypeScript"),
          res("R3", "partly", ["L2"], "Kubernetes clusters"),
          res("R4", "met", ["L2"], null),
        ],
      },
      ["R1", "R2", "R3", "R4"],
      CV,
    );
    expect(out.map((r) => [r.status, r.refused])).toEqual([
      ["unconfirmed", "no-line"],
      ["unconfirmed", "unknown-line"],
      ["unconfirmed", "quote-not-in-line"],
      ["unconfirmed", "quote-not-in-line"],
    ]);
    expect(out.map((r) => r.asked)).toEqual(["met", "met", "partly", "met"]); // what the AI said is kept
  });

  it("CM3: the quote may be in any one of several cited lines", () => {
    const out = checkMatch({ results: [res("R1", "partly", ["L1", "L3"], "German (B1)")] }, ["R1"], CV);
    expect(out[0]).toMatchObject({ status: "partly", refused: null, lines: ["L1", "L3"] });
  });

  it("CM4: missing and cant_tell stand, with their lines ignored; a requirement with no result is cant_tell; a result for an unknown requirement or a second result is ignored", () => {
    const out = checkMatch({ results: [res("R1", "missing", ["L2"], "x"), res("R2", "cant_tell", [], null), res("R9", "met", ["L2"], "TypeScript"), res("R1", "met", ["L2"], "TypeScript")] }, ["R1", "R2", "R3"], CV);
    expect(out.map((r) => [r.requirement, r.asked, r.status, r.lines])).toEqual([
      ["R1", "missing", "missing", []],
      ["R2", "cant_tell", "cant_tell", []],
      ["R3", "none", "cant_tell", []],
    ]);
  });
});

describe("CR-44 checkAdRead", () => {
  const ad = "Your profile: studies in business, strong Excel, fluent German. 20 hours a week.";
  const read: AdRead = {
    title: "Junior Buyer",
    company: null,
    requirements: [
      { group: "must", type: "tool", quote: "strong Excel", summary: "Excel" },
      { group: "must", type: "language", quote: "fluent French", summary: "French" },
      { group: "must", type: "logistics", quote: "20 hours a week", summary: "20 h" },
    ],
  };

  it("CA1: numbers R1, R2, ... in order, and marks a quote that is not in the ad as invented", () => {
    const out = checkAdRead(read, ad);
    expect(out.map((r) => [r.id, r.inAd])).toEqual([["R1", true], ["R2", false], ["R3", true]]);
  });
});

describe("CR-44 checkCvRead", () => {
  it("CC1: counts the cited line numbers and the ones that do not exist", () => {
    const read: CvRead = {
      location: { text: "Exampletown", lines: ["L1"] },
      languages: [{ language: "English", level: "native", lines: ["L3"] }],
      education: [],
      experience: [{ role: "Junior developer", organisation: null, dates: null, lines: ["L1", "L7"] }],
      projects: [{ name: "Web shop", lines: ["L2"] }],
      skills: [{ name: "React", group: "tool", lines: ["L2", "L12"] }],
    };
    expect(checkCvRead(read, CV)).toEqual({ cited: 7, unknown: 2 });
  });
});
