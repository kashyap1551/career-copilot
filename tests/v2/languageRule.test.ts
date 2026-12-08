import { describe, expect, it } from "vitest";
import { checkMatchWithRule } from "@/lib/v2/cantTellRule";
import { cvLevelOf, LANGUAGE_BELOW_REASON, languageBelow, languageDemands, type CvLanguage } from "@/lib/v2/languageRule";
import type { LogicalLine } from "@/lib/v2/logicalLines";
import type { MatchAnswer } from "@/lib/v2/schemas";
import { verdict } from "@/lib/v2/verdict";

// CR-50 part B: the language-level rule, worked out BY HAND on invented texts (no ad, no CV, no fixture row is copied; the four rows of the round are tested by their structure).
//
// Levels A1 < A2 < B1 < B2 < C1 < C2. Words (case ignored, English and German): C2 native, mother tongue, bilingual, native or bilingual proficiency, Muttersprache, muttersprachlich;
// C1 near-native, near native, fluent, full professional proficiency, fließend, verhandlungssicher, sehr gute, excellent; B2 good, professional working proficiency, gute;
// B1 limited working proficiency, intermediate; A2 basic, elementary, elementary proficiency, Grundkenntnisse. A CEFR code wins over a word. Another scale (JLPT N2, HSK 5) is not mapped.
// CV side: "working towards X" and "learning" mean one level below X (no X: A2).
// If ANY named language is below the level asked, or missing from the CV: missing. A CV with no level for a language that is there: the model's status stands.

const cv = (...pairs: [string, string | null][]): CvLanguage[] => pairs.map(([language, level]) => ({ language, level }));

describe("CR-50 the levels the words mean (the table of the round)", () => {
  it("L1: each word of the table is its level, in English and German, case ignored", () => {
    const table: [string, string][] = [
      ["Native", "C2"], ["MOTHER TONGUE", "C2"], ["bilingual", "C2"], ["native or bilingual proficiency", "C2"], ["Muttersprache", "C2"], ["muttersprachlich", "C2"],
      ["near-native", "C1"], ["near native", "C1"], ["Fluent", "C1"], ["full professional proficiency", "C1"], ["fließend", "C1"], ["verhandlungssicher", "C1"], ["sehr gute", "C1"], ["excellent", "C1"],
      ["good", "B2"], ["Professional working proficiency", "B2"], ["gute", "B2"],
      ["limited working proficiency", "B1"], ["Intermediate", "B1"],
      ["basic", "A2"], ["elementary", "A2"], ["elementary proficiency", "A2"], ["Grundkenntnisse", "A2"],
    ];
    for (const [word, level] of table) expect(cvLevelOf(word), word).toBe(level);
  });

  it("L2: a CEFR code wins over a word; a level of another scale is no level", () => {
    expect(cvLevelOf("Fluent (B2)")).toBe("B2");
    expect(cvLevelOf("C1")).toBe("C1");
    expect(cvLevelOf("JLPT N2")).toBeNull();
    expect(cvLevelOf("HSK 5")).toBeNull();
    expect(cvLevelOf(null)).toBeNull();
  });

  it("L3: on the CV side, working towards X and learning mean one level below X (no X: A2); never below A1", () => {
    expect(cvLevelOf("working towards B1")).toBe("A2");
    expect(cvLevelOf("learning, working towards B1")).toBe("A2");
    expect(cvLevelOf("working towards C1")).toBe("B2");
    expect(cvLevelOf("learning")).toBe("A2");
    expect(cvLevelOf("working towards A1")).toBe("A1");
  });

  it("L4: German endings and the sharp s", () => {
    expect(cvLevelOf("Fließende")).toBe("C1");
    expect(cvLevelOf("fliessend")).toBe("C1");
    expect(cvLevelOf("verhandlungssicheres")).toBe("C1");
    expect(cvLevelOf("muttersprachliche")).toBe("C2");
    expect(cvLevelOf("gutes")).toBe("B2");
  });
});

describe("CR-50 what a requirement asks", () => {
  it("D1: a language with a CEFR code; Germany and Deutschland are not languages", () => {
    expect(languageDemands("Fließende Deutschkenntnisse (mind. C1)")).toEqual([{ languages: ["german"], level: "C1" }]);
    expect(languageDemands("Fluent communication in Germany, Deutschland")).toEqual([]);
  });
  it("D2: two languages with one level are one group", () => {
    expect(languageDemands("Deutsch und Englisch in Wort und Schrift (C1 Level oder höher)")).toEqual([{ languages: ["german", "english"], level: "C1" }]);
    expect(languageDemands("Sehr gute Deutsch- und Englischkenntnisse (mind. C1)")).toEqual([{ languages: ["german", "english"], level: "C1" }]); // the code C1 wins over "sehr gute"
    expect(languageDemands("Fluent English and German")).toEqual([{ languages: ["english", "german"], level: "C1" }]);
  });
  it("D3: a level between two languages makes two groups", () => {
    expect(languageDemands("German C1 and English B2")).toEqual([{ languages: ["german"], level: "C1" }, { languages: ["english"], level: "B2" }]);
  });
  it("D4: a level belongs to the nearest language: 'Native German speaker with strong English' asks nothing of English", () => {
    expect(languageDemands("Native German speaker with strong English")).toEqual([{ languages: ["german"], level: "C2" }]);
  });
  it("D5: 'native or near native' are alternatives: the lower, C1, counts", () => {
    expect(languageDemands("Fluency in German at native or near native level")).toEqual([{ languages: ["german"], level: "C1" }]);
  });
  it("D6: no level, or another scale, is no demand", () => {
    expect(languageDemands("Proficient in spoken and written English")).toEqual([]);
    expect(languageDemands("Japanese, JLPT N2")).toEqual([]);
    expect(languageDemands("Additional language is a plus")).toEqual([]);
  });
  it("D7: any country: Spanish, Hindi; LinkedIn's English scale", () => {
    expect(languageDemands("Fluent Spanish required")).toEqual([{ languages: ["spanish"], level: "C1" }]);
    expect(languageDemands("Professional working proficiency in Hindi")).toEqual([{ languages: ["hindi"], level: "B2" }]);
    expect(languageDemands("Native or bilingual proficiency in French")).toEqual([{ languages: ["french"], level: "C2" }]);
  });
});

describe("CR-50 the rule: below the level asked, or missing, is missing", () => {
  it("R1: the four rows of the round, by structure", () => {
    // 1. a German level of C1 asked, the CV says it is learning and working towards B1 (A2)
    expect(languageBelow("Fließende Deutschkenntnisse (mind. C1)", cv(["English", "fluent"], ["German", "learning, working towards B1"]))).toBe(true);
    // 2. German and English at C1 or higher, the CV has English fluent and German A2
    expect(languageBelow("Deutsch und Englisch in Wort und Schrift (C1 Level oder höher)", cv(["English", "fluent"], ["German", "learning"]))).toBe(true);
    // 3. very good German and English, at least C1, the CV has German B2
    expect(languageBelow("Sehr gute Deutsch- und Englischkenntnisse (mind. C1)", cv(["English", "native"], ["German", "B2"]))).toBe(true);
    // 4. fluency at native or near native level, the CV has B2
    expect(languageBelow("Fluency in German at native or near native level", cv(["English", "native"], ["German", "B2"]))).toBe(true);
  });
  it("R2: two languages in one requirement, one met and one below: missing; both met: not", () => {
    expect(languageBelow("German C1 and English B2", cv(["German", "C1"], ["English", "B1"]))).toBe(true);
    expect(languageBelow("German C1 and English B2", cv(["German", "B2"], ["English", "C2"]))).toBe(true);
    expect(languageBelow("German C1 and English B2", cv(["German", "C2"], ["English", "B2"]))).toBe(false);
  });
  it("R3: a CV with no level for the language keeps the model's status; a language missing from the CV is missing", () => {
    expect(languageBelow("Fluent German", cv(["German", null]))).toBe(false);
    expect(languageBelow("Fluent German", cv(["English", "native"]))).toBe(true);
    expect(languageBelow("Fluent German", cv())).toBe(true);
    expect(languageBelow("Fluent German", cv(["Deutsch", "JLPT N2"]))).toBe(false); // a level of another scale is no level
  });
  it("R4: one language below makes it missing even if another has no level", () => {
    expect(languageBelow("German C1 and English B2", cv(["German", "B1"], ["English", null]))).toBe(true);
  });
  it("R5: German words", () => {
    expect(languageBelow("Verhandlungssicheres Deutsch", cv(["German", "B2"]))).toBe(true);
    expect(languageBelow("Verhandlungssicheres Deutsch", cv(["Deutsch", "Muttersprache"]))).toBe(false);
    expect(languageBelow("Gute Englischkenntnisse", cv(["English", "B1"]))).toBe(true);
    expect(languageBelow("Gute Englischkenntnisse", cv(["Englisch", "B2"]))).toBe(false);
    expect(languageBelow("Französisch-Grundkenntnisse", cv(["French", "A1"]))).toBe(true);
    expect(languageBelow("Fließende Deutschkenntnisse", cv(["German", "fliessend"]))).toBe(false);
  });
  it("R6: LinkedIn's English scale", () => {
    expect(languageBelow("Professional working proficiency in French", cv(["French", "Limited working proficiency"]))).toBe(true);
    expect(languageBelow("Professional working proficiency in French", cv(["French", "Full professional proficiency"]))).toBe(false);
    expect(languageBelow("Native or bilingual proficiency in Spanish", cv(["Spanish", "Full professional proficiency"]))).toBe(true);
    expect(languageBelow("Native or bilingual proficiency in Spanish", cv(["Spanish", "Native or bilingual proficiency"]))).toBe(false);
  });
  it("R7: a US-style requirement: 'Fluent Spanish required' against 'Spanish (B1)' is missing", () => {
    expect(languageBelow("Fluent Spanish required", cv(["English", "native"], ["Spanish", "B1"]))).toBe(true);
    expect(languageBelow("Fluent Spanish required", cv(["Spanish", "C1"]))).toBe(false);
  });
  it("R8: another scale in the requirement, or no level, leaves the status to the model", () => {
    expect(languageBelow("Japanese, JLPT N2", cv(["Japanese", "A2"]))).toBe(false);
    expect(languageBelow("Proficient in spoken and written English", cv(["English", "A2"]))).toBe(false);
  });
  it("R9: 'Native German speaker with strong English': English is not held to native", () => {
    expect(languageBelow("Native German speaker with strong English", cv(["German", "native"], ["English", "B1"]))).toBe(false);
    expect(languageBelow("Native German speaker with strong English", cv(["German", "C1"], ["English", "native"]))).toBe(true);
  });
  it("R10: the best of two entries for one language counts", () => {
    expect(languageBelow("Fluent German", cv(["German", "B1"], ["Deutsch", "C1"]))).toBe(false);
  });
});

describe("CR-50 in the matching: lib/v2/cantTellRule.ts", () => {
  const line = (n: number, text: string): LogicalLine => ({ id: `L${n}`, text, from: [n] });
  const LINES = [line(1, "Languages: English (native), German (B1)"), line(2, "Built a small web shop in TypeScript")];
  const answered = (requirement: string, status: MatchAnswer["results"][number]["status"], lines: string[], quote: string | null) => ({ requirement, status, lines, quote, reason: "x" });
  const ANSWER: MatchAnswer = {
    results: [
      answered("R1", "met", ["L1"], "German (B1)"), // asks fluent German: the CV says B1
      answered("R2", "met", ["L1"], "English (native)"), // asks good English: fine
      answered("R3", "partly", ["L2"], "TypeScript"), // a tool: untouched
      answered("R4", "met", ["L1"], "English (native)"), // asks fluent Spanish: missing from the CV
      answered("R5", "met", ["L1"], "German (B1)"), // asks no level
    ],
  };
  const REQS = [
    { id: "R1", type: "language" as const, quote: "Fluent German (mind. C1)" },
    { id: "R2", type: "language" as const, quote: "Good English" },
    { id: "R3", type: "tool" as const, quote: "Fluent TypeScript" },
    { id: "R4", type: "language" as const, quote: "Fluent Spanish required" },
    { id: "R5", type: "language" as const, quote: "German is a plus" },
  ];
  const LANGS = cv(["English", "native"], ["German", "B1"]);

  it("M1: with the CV's languages: R1 and R4 become missing, with the reason; nothing else moves", () => {
    const r = checkMatchWithRule(ANSWER, REQS, LINES, { languages: LANGS });
    expect(r.map((x) => x.status)).toEqual(["missing", "met", "partly", "missing", "met"]);
    expect(r[0]).toMatchObject({ rule: "language-level", reason: LANGUAGE_BELOW_REASON, lines: [], asked: "met" });
    expect(r[3]).toMatchObject({ rule: "language-level", reason: LANGUAGE_BELOW_REASON });
    expect(r[1].rule).toBeNull();
    expect(r[2].rule).toBeNull();
    expect(r[4].rule).toBeNull();
  });
  it("M2: without the languages the step is off: today's answers, exactly", () => {
    const r = checkMatchWithRule(ANSWER, REQS, LINES);
    expect(r.map((x) => x.status)).toEqual(["met", "met", "partly", "met", "met"]);
    expect(r.every((x) => x.rule !== "language-level")).toBe(true);
  });
  it("M3: a must-have language that is missing is a blocker: the verdict is a long shot", () => {
    const r = checkMatchWithRule(ANSWER, REQS, LINES, { languages: LANGS });
    const items = [
      { group: "must" as const, type: "language" as const, status: r[0].status },
      { group: "must" as const, type: "tool" as const, status: r[2].status },
      { group: "must" as const, type: "language" as const, status: r[1].status },
    ];
    const v = verdict(items);
    expect(v.blocker).toBe(true);
    expect(v.level).toBe("Long shot");
  });
  it("M4: a CV language with no level keeps the model's status", () => {
    const r = checkMatchWithRule(ANSWER, REQS, LINES, { languages: cv(["English", "native"], ["German", null]) });
    expect(r[0].status).toBe("met");
    expect(r[0].rule).toBeNull();
  });
});
