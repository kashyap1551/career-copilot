import { describe, expect, it } from "vitest";
import { skillTable } from "@/lib/v2/market/count";
import { applyMapping, standardName } from "@/lib/v2/market/mapping";
import { SAME_SKILL, skillKey } from "@/lib/v2/market/skillMap";
import { SKILL_NAMES } from "@/lib/v2/market/skillNames";
import type { MarketAd, MarketRow } from "@/lib/v2/market/types";
import { agreesMap, scoreWithMap } from "@/scripts/market/skillScore";

// CR-96: skill names that match. Every expected name is written here by hand. Invented requirements.

// every other way of writing a skill, one line each
const WRITTEN: [string, string][] = [
  ["ms excel", "Excel"], ["Microsoft Excel", "Excel"],
  ["PowerBI", "Power BI"], ["Microsoft Power BI", "Power BI"],
  ["MS PowerPoint", "PowerPoint"], ["Microsoft PowerPoint", "PowerPoint"],
  ["MS Office", "Microsoft Office"], ["Microsoft Office Suite", "Microsoft Office"], ["Microsoft 365", "Microsoft Office"], ["Office 365", "Microsoft Office"],
  ["G Suite", "Google Workspace"], ["GA4", "Google Analytics"],
  ["JS", "JavaScript"], ["TS", "TypeScript"], ["K8s", "Kubernetes"], ["ReactJS", "React"], ["React.js", "React"], ["NodeJS", "Node.js"], ["Node JS", "Node.js"],
  ["GCP", "Google Cloud"], ["Google Cloud Platform", "Google Cloud"], ["Amazon Web Services", "AWS"], ["Microsoft Azure", "Azure"],
  ["HTML/CSS", "HTML and CSS"], ["HTML CSS", "HTML and CSS"],
  ["Data analytics", "Data analysis"], ["Statistical analysis", "Statistics"], ["Split testing", "A/B testing"], ["AB testing", "A/B testing"], ["AB test", "A/B testing"], ["ML", "Machine learning"],
  ["Software engineering", "Software development"], ["Programming", "Software development"], ["Coding", "Software development"],
  ["PM", "Product management"], ["Product mgmt", "Product management"], ["Project mgmt", "Project management"],
  ["Roadmapping", "Roadmap planning"], ["Roadmap management", "Roadmap planning"], ["Product roadmapping", "Roadmap planning"],
  ["UX", "UX design"], ["User experience", "UX design"], ["User experience design", "UX design"],
  ["Agile methodology", "Agile"], ["Agile methods", "Agile"], ["QA", "Quality assurance"], ["Search engine optimisation", "SEO"],
  ["Customer support", "Customer service"], ["Customer care", "Customer service"],
  ["Team management", "People management"], ["Team leadership", "People management"], ["People leadership", "People management"], ["Recruitment", "Recruiting"],
  ["Bachelor's degree", "University degree"], ["Bachelor degree", "University degree"], ["BSc", "University degree"], ["Masters degree", "Master's degree"], ["MSc", "Master's degree"],
  ["Apprenticeship", "Vocational training"], ["Ausbildung", "Vocational training"],
  ["Englisch", "English"], ["Deutsch", "German"], ["Französisch", "French"], ["Spanisch", "Spanish"], ["Italienisch", "Italian"], ["Niederländisch", "Dutch"], ["Polnisch", "Polish"], ["Portugiesisch", "Portuguese"],
];

describe("CR-96 S: other names and abbreviations", () => {
  it.each(WRITTEN)("%j is %j", (written, name) => expect(standardName(written)).toBe(name));
  it("S1: every entry of the map has its line above", () => {
    const covered = new Set(WRITTEN.map(([w]) => skillKey(w)));
    expect(Object.values(SAME_SKILL).flat().filter((v) => !covered.has(skillKey(v)))).toEqual([]);
  });
  it("S2: every name the map gives is on the list the AI is shown", () => {
    expect(Object.keys(SAME_SKILL).filter((name) => !SKILL_NAMES.includes(name))).toEqual([]);
  });
});

describe("CR-96 V: spelling, plural and punctuation", () => {
  it.each([
    ["  sQL ", "SQL"],
    ["AB tests", "A/B testing"],
    ["A-B testing", "A/B testing"],
    ["a/b test", "A/B testing"],
    ["Data visualization", "Data visualisation"],
    ["Data visualisations", "Data visualisation"],
    ["Stakeholder-management", "Stakeholder management"],
    ["HTML & CSS", "HTML and CSS"],
    ["Master’s degree", "Master's degree"],
    ["University degrees", "University degree"],
    ["Process improvements", "Process improvement"],
    ["Agile methodologies", "Agile"],
    ["AWS", "AWS"],
  ])("%j is %j", (written, name) => expect(standardName(written)).toBe(name));

  it.each([
    ["GPU clusters", "GPU cluster"],
    ["Payments", "payment"],
    ["Data modeling", "Data modelling"],
    ["Database optimization", "database optimisation"],
    ["Programme design", "Program design"],
    ["Release processes", "release process"],
    ["Grant-writing", "grant writing"],
  ])("a name that is not on the list counts as one: %j and %j", (a, b) => expect(skillKey(a)).toBe(skillKey(b)));

  it.each([
    ["Java", "JavaScript"],
    ["C", "C#"],
    ["C#", "C++"],
    ["R", "Ruby"],
    ["Sales", "Sales operations"],
    ["Tableau", "Data visualisation"],
    ["Excel", "Microsoft Office"],
    ["Linux", "Kubernetes"],
    ["Product management", "Project management"],
    ["Data analysis", "Data engineering"],
  ])("two skills stay two: %j and %j", (a, b) => expect(skillKey(standardName(a)!)).not.toBe(skillKey(standardName(b)!)));

  it("V1: no two names of the list fall together", () => {
    expect(new Set(SKILL_NAMES.map(skillKey)).size).toBe(SKILL_NAMES.length);
  });

  it("V2: the counting puts two spellings of one unlisted skill on one line", () => {
    const row = (skill: string): MarketRow => ({ id: "R1", group: "must", type: "tool", quote: skill, summary: skill, status: "met", condition: false, lines: [], skill });
    const ad = (id: string, skill: string): MarketAd => ({ id, title: id, company: null, checkedAt: "2026-12-15T00:00:00Z", rows: [row(skill)] });
    expect(skillTable([ad("a", "Grant writing"), ad("b", "Grant-writing"), ad("c", "GPU clusters"), ad("d", "GPU cluster")]).map((l) => [l.skill, l.asked])).toEqual([
      ["GPU cluster", 2],
      ["Grant writing", 2],
    ]);
  });
});

const need = (type: MarketRow["type"], summary: string, quote = summary): MarketRow => ({ id: "R1", group: "must", type, quote, summary, status: "met", condition: false, lines: [], skill: null });
const named = (row: MarketRow, said: string | null) => applyMapping([row], [{ id: "R1", skill: said }])[0].skill;

describe("CR-96 D: a degree the AI gave no name", () => {
  it.each([
    ["A degree in economics", "University degree"],
    ["Bachelor’s or Master’s in business", "University degree"],
    ["University degree or a Master's", "University degree"],
    ["A Master's in statistics", "Master's degree"],
    ["MSc in a technical field", "Master's degree"],
    ["BSc or similar", "University degree"],
    ["Abgeschlossenes Studium der Informatik", "University degree"],
  ])("%j is %j", (summary, name) => expect(named(need("education", summary), null)).toBe(name));

  it("D1: a name the AI did give stays", () => expect(named(need("education", "A degree in computer science"), "Computer science")).toBe("Computer science"));
  it("D2: education that is no degree gets no name", () => expect(named(need("education", "A Scrum Master certificate"), null)).toBeNull());
  it("D3: the word in another kind of requirement names nothing", () => expect(named(need("experience", "A high degree of care"), null)).toBeNull());
});

describe("CR-96 L: a language requirement is named after the language it is about", () => {
  const both = "You are fluent in French and English";
  it("L1: the summary names it, whatever the AI said", () => {
    expect(named(need("language", "fluent French", both), "English")).toBe("French");
    expect(named(need("language", "fluent English", both), "English")).toBe("English");
  });
  it("L2: a German summary", () => expect(named(need("language", "Gute Deutschkenntnisse"), null)).toBe("German"));
  it("L3: a summary that names none: the ad's words, if they name one", () => expect(named(need("language", "business level", "Swedish is required"), null)).toBe("Swedish"));
  it("L4: two languages or none: the AI's name stays", () => {
    expect(named(need("language", "two languages", both), "French")).toBe("French");
    expect(named(need("language", "good writing"), "English")).toBe("English");
  });
  it("L5: a language word in another kind of requirement changes nothing", () => expect(named(need("experience", "Sales to Dutch customers"), "Sales")).toBe("Sales"));
});

describe("CR-96 C: the score with the map", () => {
  it("C1: the same name by the map counts; no name only with no name", () => {
    expect(agreesMap("A/B testing", "AB tests")).toBe(true);
    expect(agreesMap("JS", "JavaScript")).toBe(true);
    expect(agreesMap("GPU clusters", "GPU cluster")).toBe(true);
    expect(agreesMap("", null)).toBe(true);
    expect(agreesMap("SQL", null)).toBe(false);
    expect(agreesMap("", "SQL")).toBe(false);
    expect(agreesMap("Data visualisation", "Tableau")).toBe(false);
  });
  it("C2: the model's names go through the app's own rules first; an unlabelled row is not counted", () => {
    const items = [
      { key: "s9-01:R1", type: "education", summary: "a degree", quote: "a degree" },
      { key: "s9-01:R2", type: "language", summary: "fluent French", quote: "French and English" },
      { key: "s9-01:R3", type: "tool", summary: "charts", quote: "charts in Tableau" },
      { key: "s9-01:R4", type: "tool", summary: "not labelled", quote: "not labelled" },
    ];
    const mine = { "s9-01:R1": "University degree", "s9-01:R2": "French", "s9-01:R3": "Data visualisation" };
    expect(scoreWithMap(items, mine, [null, "English", "Tableau", "SQL"])).toEqual({
      labelled: 3,
      agreed: 2,
      missed: [{ key: "s9-01:R3", mine: "Data visualisation", said: "Tableau" }],
    });
  });
});
