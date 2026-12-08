import { describe, expect, it } from "vitest";
import { candidateLines, evidenceRecall, MAX_CANDIDATES, sharedStems, stemsOf } from "@/lib/v2/candidates";
import type { LogicalLine } from "@/lib/v2/logicalLines";

// CR-47 part C: the candidate lines of each requirement, chosen by plain code BEFORE the model. Worked out by hand on an invented CV.
//
// THE SCORE of a line for a requirement: 3 for each skill of the vocabulary that both name; plus 1 for each stem the requirement and the line share (a stem is a word of 3 letters or
// more that is not a filler word, with its ending cut; a spoken language counts as one stem whatever its name in English or German); plus 0.5 when the line sits in a section that fits the
// requirement's type, or 1 when that section has 6 lines or fewer (it is shown whole); in a CV with no heading at all every line fits every type. A heading is never a candidate. A line with a score above 0 is a candidate. At most 6 are kept: the highest scores, a tie going to the earlier line; they are shown in
// the CV's own order.
//
// THE CV (headings are lines too):
//  L1 Sam Example, junior developer, Hamburg        (before any heading)
//  L2 Experience                                         (heading)
//  L3 2022-2024 Working student, Sample Shop GmbH
//  L4 Built a small web shop in TypeScript and React
//  L5 Wrote SQL reports for the sales team
//  L6 Education                                          (heading)
//  L7 B.Sc. Business Informatics, Example University
//  L8 Skills                                             (heading)
//  L9 TypeScript, React, SQL, Git
//  L10 Languages                                         (heading)
//  L11 English (native), German (B1)
const TEXT = [
  "Sam Example, junior developer, Hamburg",
  "Experience",
  "2022-2024 Working student, Sample Shop GmbH",
  "Built a small web shop in TypeScript and React",
  "Wrote SQL reports for the sales team",
  "Education",
  "B.Sc. Business Informatics, Example University",
  "Skills",
  "TypeScript, React, SQL, Git",
  "Languages",
  "English (native), German (B1)",
];
const CV: LogicalLine[] = TEXT.map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
const ids = (type: Parameters<typeof candidateLines>[0]["type"], quote: string) => candidateLines({ id: "R1", type, quote }, CV).map((l) => l.id);

describe("CR-47 candidate lines", () => {
  it("CA1: a tool: the lines that name the skill, the skills line first by score; shown in the CV's order", () => {
    // TypeScript is a vocabulary skill. L4: 3 + 1 = 4. L9: 3 + 1 + 1 (the skills section fits a tool and has 1 line) = 5. "strong" is a filler word.
    expect(ids("tool", "strong TypeScript")).toEqual(["L4", "L9"]);
  });

  it("CA2: a tool that no line names still shows the skills section, so that the model can say 'missing' after reading it", () => {
    // SAP is in no line. Only the 1 of the small skills section: L9.
    expect(ids("tool", "SAP")).toEqual(["L9"]);
  });

  it("CA3: education: the line that shares a word, found in the education section; the heading is never a candidate", () => {
    // "business": L7 shares it (1) and sits in the small education section (1) = 2. "degree" is shared with nothing. L6 is a heading.
    expect(ids("education", "degree in business")).toEqual(["L7"]);
  });

  it("CA4: a language: its name in the other language counts as the same stem, and the languages section fits", () => {
    // "Deutsch" and "German" are one stem: L11 = 1 + 1. Nothing else names a language.
    expect(ids("language", "Deutsch fließend")).toEqual(["L11"]);
    expect(ids("language", "fluent German")).toEqual(["L11"]);
  });

  it("CA5: experience: the lines that share words come first, and the other lines of the experience section fill the rest", () => {
    // "write reports for the sales team": L5 shares reports, sales and team = 3, plus 1 (the experience section has 3 lines). L3 and L4 only have that 1. The heading L2 is out.
    expect(ids("experience", "write reports for the sales team")).toEqual(["L3", "L4", "L5"]);
  });

  it("CA6: logistics: the lines before the first heading (name, place) fit, and a shared word counts", () => {
    // "based in Hamburg": "hamburg" is shared with L1 (1) and L1 is before any heading, a small part (1). No other line has the word.
    expect(ids("logistics", "based in Hamburg")).toEqual(["L1"]);
  });

  it("CA7: a quality that no line shares and no section fits has no candidate", () => {
    expect(ids("quality", "careful and structured")).toEqual([]);
  });

  it("CA8: at most 6, the highest scores; a tie goes to the earlier line", () => {
    const many: LogicalLine[] = [{ id: "L1", text: "Skills", from: [1] }, ...Array.from({ length: 9 }, (_, i) => ({ id: `L${i + 2}`, text: i === 7 ? "SQL, Python and Git" : "SQL reports", from: [i + 2] }))];
    // every line names SQL: 3 + 1 + 0.5 (the skills section has 9 lines: not small) = 4.5; L9 (index 7) also names Python, which the requirement lacks: no more. All tie at 4.5 -> the first six.
    const got = candidateLines({ id: "R1", type: "tool", quote: "SQL" }, many).map((l) => l.id);
    expect(MAX_CANDIDATES).toBe(6);
    expect(got).toEqual(["L2", "L3", "L4", "L5", "L6", "L7"]);
    // a line that shares two skills outranks the others
    const two = candidateLines({ id: "R1", type: "tool", quote: "SQL and Python" }, many).map((l) => l.id);
    expect(two).toContain("L9");
    expect(two).toHaveLength(6);
  });

  it("CA9: each candidate carries its line number, the section it is in and its text", () => {
    expect(candidateLines({ id: "R1", type: "tool", quote: "strong TypeScript" }, CV)).toEqual([
      { id: "L4", section: "experience", text: "Built a small web shop in TypeScript and React" },
      { id: "L9", section: "skills", text: "TypeScript, React, SQL, Git" },
    ]);
    expect(candidateLines({ id: "R1", type: "logistics", quote: "based in Hamburg" }, CV)[0].section).toBeNull();
  });
});

describe("CR-47 candidate lines: the vocabulary", () => {
  it("CV1: a skill the requirement spells out and the line abbreviates is found through the vocabulary alone (no word is shared)", () => {
    // L1 Experience (heading); L2 "Improved SEO for the shop"; L3 "Packed boxes". Requirement: tool "search engine optimisation". The vocabulary knows SEO and its long name as one skill:
    // L2 = 3 (the skill). The experience section does not fit a tool, and no stem is shared. L3 = 0. So L2 is the only candidate, and only because of the vocabulary.
    const cv: LogicalLine[] = ["Experience", "Improved SEO for the shop", "Packed boxes"].map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
    expect(candidateLines({ id: "R1", type: "tool", quote: "search engine optimisation" }, cv).map((l) => l.id)).toEqual(["L2"]);
  });
});

describe("CR-47 candidate lines: sections", () => {
  it("CS1: a small section that fits the type is shown whole, and a summary line that states the degree is a candidate for education", () => {
    // L1 Sam; L2 Profile (heading); L3 "Curious developer with a business degree"; L4 Education (heading); L5 "B.Sc. Physics"; L6 "M.Sc. Computer Science".
    // Requirement: education "degree". L3: shares "degre" (1) + the profile section fits education and is small (1) = 2. L5 and L6: 1 each (the education section has 2 lines).
    const cv: LogicalLine[] = ["Sam", "Profile", "Curious developer with a business degree", "Education", "B.Sc. Physics", "M.Sc. Computer Science"].map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
    expect(candidateLines({ id: "R1", type: "education", quote: "degree" }, cv).map((l) => l.id)).toEqual(["L3", "L5", "L6"]);
  });

  it("CS2: in a CV with no heading at all every line fits every type, so nothing is left out for want of a section", () => {
    // L1 "Built dashboards in Tableau"; L2 "Managed a team of four". Requirement: experience "manage a team". L2: manag + team = 2, + 0.5 (it fits: no heading anywhere) = 2.5. L1: 0.5.
    const cv: LogicalLine[] = ["Built dashboards in Tableau", "Managed a team of four"].map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
    expect(candidateLines({ id: "R1", type: "experience", quote: "manage a team" }, cv).map((l) => l.id)).toEqual(["L1", "L2"]);
    expect(candidateLines({ id: "R1", type: "quality", quote: "careful" }, cv).map((l) => l.id)).toEqual(["L1", "L2"]);
  });

  it("CS4: a small section's lines (1 each) come before a large section's (0.5 each) when there is no room for both", () => {
    // L1 Profile (heading); L2..L8 seven lines (a large section that fits education: 0.5 each); L9 Education (heading); L10, L11 two lines (a small section: 1 each). Requirement: education, no shared word.
    // Scores: L10 1, L11 1, L2..L8 0.5. The best six: L10, L11, then the first four of the profile: L2, L3, L4, L5.
    const lines = ["Profile", ...Array.from({ length: 7 }, (_, i) => `Worked on thing ${i}`), "Education", "B.Sc. Physics", "M.Sc. Mathematics"];
    const cv: LogicalLine[] = lines.map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
    expect(candidateLines({ id: "R1", type: "education", quote: "diploma" }, cv).map((l) => l.id)).toEqual(["L2", "L3", "L4", "L5", "L10", "L11"]);
  });

  it("CS3: a large section (more than 6 lines) gets only the 0.5, so a line that shares a word beats the rest of it", () => {
    // L1 Experience (heading); L2..L9: eight lines; only L7 shares a word with the requirement ("Tableau", a skill). 3 + 1 + 0.5 = 4.5 for L7; the others 0.5. Six are kept: L7 and the first five others.
    const lines = ["Experience", ...Array.from({ length: 8 }, (_, i) => (i === 5 ? "Built dashboards in Tableau" : `Did task number ${i}`))];
    const cv: LogicalLine[] = lines.map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }));
    expect(candidateLines({ id: "R1", type: "experience", quote: "Tableau" }, cv).map((l) => l.id)).toEqual(["L2", "L3", "L4", "L5", "L6", "L7"]);
  });
});

describe("CR-47 stems", () => {
  it("ST1: endings are cut, English and German, so that related words share a stem", () => {
    const same = (a: string, b: string) => sharedStems(a, b) > 0;
    expect(same("managing teams", "managed a team")).toBe(true); // manag + team
    expect(same("management", "managing")).toBe(true);
    expect(same("Projektmanagement", "managed projects")).toBe(true); // a longer word that holds a shorter stem of 5 letters or more ("project", "manag")
    expect(same("Erfahrung im Vertrieb", "sales experience")).toBe(true); // vertrieb = sales
    expect(same("Kundenbetreuung", "customer support")).toBe(true); // kund = customer
    expect(same("reports", "cooking")).toBe(false);
  });

  it("ST5: a compound word holds the stem of its last part: 'Kundenmanagement' holds 'manag' (5 letters or more), and a short part is not enough", () => {
    // "kundenmanagement" cuts to "kundenmanag" (the ending "ment", then the final e) and holds "manag" of "manager". It also gets "custom" (kund = customer), which "manager" lacks: 1 shared stem.
    expect(sharedStems("Kundenmanagement", "manager")).toBe(1);
    // "bookkeeping" cuts to "bookkeep", which holds "keep", but a held stem needs 5 letters or more: "keep" has 4, so nothing is shared
    expect(sharedStems("bookkeeping", "keep")).toBe(0);
  });

  it("ST2: filler words are not stems", () => {
    expect(stemsOf("experience in the knowledge of skills")).toEqual([]);
    expect(stemsOf("Erfahrung mit und für Kenntnisse")).toEqual([]);
  });

  it("ST3: umlauts and ß are folded", () => {
    expect(sharedStems("Qualität", "quality")).toBe(1);
    expect(stemsOf("Straße")).toEqual(stemsOf("Strasse"));
  });

  it("ST4: a vocabulary skill is found by its German name or an alias too", () => {
    const line: LogicalLine[] = [
      { id: "L1", text: "Skills", from: [1] },
      { id: "L2", text: "Excel, SQL", from: [2] },
    ];
    expect(candidateLines({ id: "R1", type: "tool", quote: "Excel-Kenntnisse" }, line).map((l) => l.id)).toEqual(["L2"]);
    expect(candidateLines({ id: "R1", type: "tool", quote: "Microsoft Excel" }, line).map((l) => l.id)).toEqual(["L2"]);
  });
});

describe("CR-47 recall of the candidate step", () => {
  // THE CASE: four key requirements. Evidence lines of the key: Q1 [L4, L9]; Q2 [L7]; Q3 [L5, L3]; Q4 [] (missing: nothing to find).
  // The candidates: Q1 [L4, L9] (both found); Q2 [L1] (none found); Q3 [L5] (one of two); Q4 [L1] (no evidence: not counted).
  // Lines of evidence in all: 2 + 1 + 2 = 5. Found: 2 + 0 + 1 = 3. Share: 60%. Requirements with every evidence line found: Q1 only = 1 of 3.
  const items = [
    { id: "Q1", type: "tool", evidence: ["L4", "L9"], candidates: ["L4", "L9"] },
    { id: "Q2", type: "education", evidence: ["L7"], candidates: ["L1"] },
    { id: "Q3", type: "experience", evidence: ["L5", "L3"], candidates: ["L5"] },
    { id: "Q4", type: "tool", evidence: [], candidates: ["L1"] },
  ];

  it("RC1: the share of the key's evidence lines that are among the candidates, and the requirements that miss", () => {
    const r = evidenceRecall(items);
    expect(r).toMatchObject({ lines: 5, found: 3, requirements: 3, complete: 1 });
    expect(r.share).toBeCloseTo(0.6, 10);
    expect(r.missed.map((m) => [m.id, m.type, m.lines])).toEqual([
      ["Q2", "education", ["L7"]],
      ["Q3", "experience", ["L3"]],
    ]);
  });

  it("RC2: with no evidence at all the share is null, not 100%", () => {
    expect(evidenceRecall([{ id: "Q4", type: "tool", evidence: [], candidates: [] }]).share).toBeNull();
  });
});
