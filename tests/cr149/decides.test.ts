// CR-149: "What decides first". The 26 invented ads of ./ads.ts and their right answers were written and committed before the finder (commit e661496). The other cases here are worked out by hand.
// The finder only reads: it changes no row, count or level.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DecidesView from "@/app/v2/DecidesView";
import ResultView from "@/app/v2/ResultView";
import { conditions, cvShows, type Condition, type CvLine } from "@/lib/v2/decides/find";
import * as W from "@/lib/v2/decides/wording";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import type { AdReadE } from "@/lib/v2/schemasE";
import type { MatchAnswer } from "@/lib/v2/schemas";
import { standIn } from "../v2live/standIns";
import { ADS } from "./ads";

const plain = (html: string) => html.replace(/&#x27;/g, "'").replace(/&quot;/g, '"');

describe("CR-149: the invented ads", () => {
  it("26 ads from at least ten fields, half of them German", () => {
    expect(ADS).toHaveLength(26);
    expect(new Set(ADS.map((a) => a.field)).size).toBeGreaterThanOrEqual(10);
    expect(ADS.filter((a) => a.german)).toHaveLength(13);
  });
  it.each(ADS.map((a) => [a.id, a] as const))("%s: every condition with its strictness, and nothing else", (_id, a) => {
    const found = conditions(a.text).map((c) => `${c.kind} ${c.strict} ${a.expected.find(([kind, , piece]) => kind === c.kind && c.quote.includes(piece))?.[2] ?? `NOT EXPECTED: ${c.quote}`}`);
    expect(found.sort()).toEqual(a.expected.map(([kind, strict, piece]) => `${kind} ${strict} ${piece}`).sort());
  });
});

const kinds = (ad: string) => conditions(ad).map((c) => c.kind);

describe("CR-149: what is not a condition", () => {
  it.each([
    "We offer a company car, so bring your driving licence or we pay for it.",
    "Our company has 20 years of experience in the market.",
    "You will get 360 degree feedback twice a year.",
    "The cold store is kept at -18 degrees.",
    "A Scrum Master will help you settle in.",
    "No driving licence required.",
    "Ein abgeschlossenes Studium ist nicht erforderlich.",
    "Our office has on-site parking.",
    "You greet customers every day.",
    "We pay with Visa and Mastercard.",
    "Zwei Jahre befristet, danach unbefristet.",
    "Applicants must be 18 years old.",
    // from the first run on ads the finder had never seen (6 false alarms): a perk, "not needed" said other ways, work "on site", an offer of sponsorship
    "Free lunch and full funding for your Level 3 diploma.",
    "Obstkorb und ein Zuschuss zum Führerschein, falls du ihn noch machen willst.",
    "Einen Führerschein brauchst du nicht, der Bus hält vor der Tür.",
    "A degree really isn't necessary.",
    "You will fit and test circuits, often as the lead person on site.",
    "Uniform supplied, and visa sponsorship is available for the right person.",
    "You get extra holiday after two years in the job.",
    // from the second unseen set (2 false alarms): the employer's own years, and work permits as the work itself
    "Our founder brings 25 years in the industry.",
    "Several clients are appealing work permit refusals, so you will look after those files too.",
    "You answer questions from residents about their work permit applications.",
    // from the third unseen set: a perk that names other people's years, and a student OR a graduate
    "Mentoring from people with ten years in the trade, and very good coffee.",
  ])("%s", (ad) => {
    expect(kinds(ad)).toEqual([]);
  });
  it("what stands under 'We offer' is not asked of anybody, until the next heading", () => {
    expect(kinds("What we offer\nFluent English classes\nDriving licence course\nRequirements\nFluent German")).toEqual(["language"]);
  });
});

// wordings the same first run missed
describe("CR-149: other ways of asking", () => {
  const one = (ad: string) => conditions(ad).map((c) => `${c.kind} ${c.strict}`);
  it.each([
    // from the second unseen set
    ["What you must bring\nEnglish at C1 level", "language must"],
    ["Das setzen wir voraus\nSehr gutes Deutsch in Wort und Schrift", "language must"],
    ["Zwingende Anforderungen\nAbgeschlossene Ausbildung zur Verwaltungsfachangestellten", "degree must"],
    ["Das brauchst du\nDu bist an einer Hochschule immatrikuliert.", "enrolment must"],
    ["Pluspunkte\nEnglisch auf B2-Niveau.", "language nice"],
    ["It counts in your favour if you hold a completed legal secretary qualification.", "degree nice"],
    ["We can only consider people who already have the right to work here.", "permit must"],
    ["Gutes Deutsch ist nötig.", "language must"],
    ["It's a plus if you can hold a conversation in Polish.", "language nice"],
    ["Conversational Welsh is desirable.", "language nice"],
    ["A tourism degree is desirable.", "degree nice"],
    ["Three or more years operating farm machinery.", "years unsaid"],
    ["You have to be a registered student at a university.", "enrolment must"],
    ["Presence in our chambers every Monday, Wednesday and Friday.", "office unsaid"],
    ["Dienstags und donnerstags bist du verbindlich bei uns im Büro.", "office must"],
    ["Präsenz im Rathaus an allen fünf Werktagen.", "office unsaid"],
    ["The case system DocSample is open on your screen all day, every day.", "tool unsaid"],
    ["PharmSample is what you will use for every single prescription.", "tool unsaid"],
    ["Die Touren-App auf dem Diensthandy begleitet dich jeden Tag.", "tool unsaid"],
    ["Die Software ist von morgens bis abends Ihr wichtigstes Werkzeug.", "tool unsaid"],
    ["Ohne eine abgeschlossene Ausbildung als Koch können wir Ihre Bewerbung leider nicht berücksichtigen.", "degree must"],
    ["Außerdem freuen wir uns, wenn Sie sich auf Türkisch oder Arabisch verständigen können.", "language nice"],
    // a later clause's "a plus" belongs to its own thing, not to what stands before it
    ["Du sprichst fließend Deutsch, gutes Englisch ist ein Plus.", "language unsaid"],
    ["Du bist an einer Hochschule immatrikuliert, idealerweise in Psychologie.", "enrolment unsaid"],
    ["A driving licence, which would be a plus.", "licence nice"],
    ["Ideally, you have 3 years of experience.", "years nice"],
    ["Zwingende Voraussetzungen\nPräsenz im Labor an drei Tagen pro Woche.", "office must"],
    ["Schön, aber kein Muss\nEin Staplerschein", "licence nice"],
    // studying or graduated: not an enrolment condition, but the degree is still asked
    ["You are studying for, or already hold, a degree in a subject you love to explain.", "degree unsaid"],
    // the demo's own ads
    ["What we ask\nThree years of reporting work.", "years must"],
    ["At least one year behind you in a kitchen.", "years must"],
    ["Mindestens 24 Monate in der Analytik.", "years must"],
    ["Four years or more on commercial sites.", "years unsaid"],
    ["Permission to work in this country is needed.", "permit must"],
    ["You must be legally allowed to work in the country.", "permit must"],
    ["You must hold a category C1 licence.", "licence must"],
    ["A counterbalance forklift ticket is essential.", "licence must"],
    ["Dein Deutsch liegt bei C1 oder höher.", "language unsaid"],
    ["Sicheres Deutsch in Wort und Schrift.", "language unsaid"],
    ["Englisch ist wünschenswert.", "language nice"],
    ["German would be a lovely extra.", "language nice"],
    ["French at roughly B1 would help, ideally.", "language nice"],
    ["Nice to have\nTürkisch oder Arabisch", "language nice"],
    ["Unsere Anforderungen\nDu sprichst fließend Deutsch", "language must"],
    ["Ohne gute Deutschkenntnisse geht es bei uns leider nicht.", "language must"],
    ["Gute Deutschkenntnisse setzen wir voraus.", "language must"],
    ["Staatliche Anerkennung als Erzieher.", "degree unsaid"],
    ["Präsenz in unserer Einrichtung von Montag bis Freitag.", "office unsaid"],
    ["Drei Tage die Woche arbeitest du in unserem Studio.", "office unsaid"],
    ["An zwei festen Tagen pro Woche brauchen wir dich.", "office must"],
    ["Gezeichnet wird tagtäglich in Figma.", "tool unsaid"],
    ["Jira ist dein täglicher Begleiter.", "tool unsaid"],
  ])("%s", (ad, expected) => {
    expect(one(ad)).toEqual([expected]);
  });
});

describe("CR-149: order, and a row's words that the ad's text does not hold", () => {
  it("musts before the unsaid before the plus; inside one strictness the right to work, then the language", () => {
    const ad = "Nice to have: a driving licence\nYou speak German\nRequirements\n3 years of experience as a cook\nFluent English\nYou have the right to work here";
    expect(conditions(ad).map((c) => `${c.kind} ${c.strict}`)).toEqual(["permit must", "language must", "years must", "language unsaid", "licence nice"]);
  });
  it("a requirement row's words are read when they are not in the text", () => {
    expect(conditions("Cook", ["Fluent German"]).map((c) => c.quote)).toEqual(["Fluent German"]);
    expect(conditions("You need fluent German.", ["fluent German"])).toHaveLength(1);
  });
});

const cv = (...texts: string[]): CvLine[] => texts.map((text, i) => ({ id: `L${i + 1}`, text }));
const CV = cv(
  "Jane Sample, Berlin",
  "Experience",
  "Cook, Sample Kitchen, Mar 2024 - Sep 2025",
  "Cooked lunch with the SAP order system",
  "Education",
  "Bachelor of Arts, Example University, 2023",
  "Languages: German B1, English C1",
  "Driving licence class B",
  "Forklift licence",
);
const shown = (kind: Condition["kind"], quote: string, lines = CV) => cvShows({ kind, strict: "must", quote }, lines).map((l) => l.id);

describe("CR-149: what the CV shows beside a condition", () => {
  it("the language, the licence, the degree, the tool and the place from the CV's own lines", () => {
    expect(shown("language", "Fluent German")).toEqual(["L7"]);
    expect(shown("language", "Gute Deutschkenntnisse")).toEqual(["L7"]);
    expect(shown("licence", "Führerschein Klasse B")).toEqual(["L8"]);
    expect(shown("licence", "Forklift licence")).toEqual(["L9"]);
    expect(shown("degree", "A degree in cooking")).toEqual(["L6"]);
    expect(shown("tool", "You use SAP daily")).toEqual(["L4"]);
    expect(shown("office", "3 days a week in our Berlin office")).toEqual(["L1"]);
  });
  it("years: the CV's own stated years, else the lines of its jobs with dates", () => {
    expect(shown("years", "3 years of experience", cv("Jane Sample", "4 years of experience as a cook"))).toEqual(["L2"]);
    expect(shown("years", "3 years of experience")).toEqual(["L3"]);
  });
  it("nothing found says nothing; the right to work is never judged, whatever the CV says", () => {
    expect(shown("language", "Fluent French")).toEqual([]);
    expect(shown("enrolment", "You are enrolled at a university", cv("Jane Sample", "Cook"))).toEqual([]);
    expect(shown("permit", "You have the right to work in the UK", cv("British citizen with a work permit"))).toEqual([]);
  });
  it("where the word lists find nothing, the lines the check showed as proof for the same words", () => {
    const rows = [{ quote: "a reliable way with knives", lines: cv("x", "y", "Sharpened every knife") }];
    expect(cvShows({ kind: "tool", strict: "unsaid", quote: "You need a reliable way with knives, daily." }, cv("Jane Sample"), rows).map((l) => l.text)).toEqual(["x", "y"]);
  });
});

const AD = [
  "Analyst at Exampleworks GmbH, Berlin.",
  "Requirements",
  "Excel",
  "Fluent German (C1)",
  "You have the right to work in Germany",
  "A driving licence is a plus",
].join("\n");
const read: AdReadE = {
  title: "Analyst",
  company: "Exampleworks GmbH",
  requirements: [
    { group: "must", type: "tool", quote: "Excel", summary: "Excel", logistics: null },
    { group: "must", type: "language", quote: "Fluent German (C1)", summary: "German C1", logistics: null },
  ],
};
const match: MatchAnswer = { results: [{ requirement: "R1", status: "met", lines: ["L2"], quote: "Excel", reason: "Excel is used." }] };
const LINES = ["Jane Sample, data analyst, Berlin", "Built weekly reports in Excel", "German A2"];
const cvLines = cv(...LINES);
const report = async () => {
  const { generate } = standIn({ script: { ad: read, match } });
  return (await runLiveCheck({ lines: LINES, adText: AD }, { generate, modelId: "m", now: new Date("2026-12-28T10:00:00Z") })).report;
};

describe("CR-149: the block on the result", () => {
  it("says the ad's words, how strict the ad is, and what the CV shows; the right to work only to check; a plus in one line", async () => {
    const html = plain(renderToStaticMarkup(createElement(DecidesView, { report: await report(), ad: AD, cv: cvLines })));
    expect(html).toContain(W.DECIDES_TITLE);
    expect(html).toContain("“Fluent German (C1)”");
    expect(html).toContain(W.DECIDES_MUST);
    expect(html).toContain("German A2");
    expect(html).toContain("“You have the right to work in Germany”");
    expect(html).toContain(W.DECIDES_PERMIT);
    expect(html).toContain(W.DECIDES_PLUS("“A driving licence is a plus”"));
    expect(html).not.toMatch(/reject/i);
  });
  it("nothing of this kind: one line", async () => {
    const html = plain(renderToStaticMarkup(createElement(DecidesView, { report: { ...(await report()), rows: [] }, ad: "Cook\nWe like soup.", cv: cvLines })));
    expect(html).toContain(W.DECIDES_NONE);
    expect(html).not.toContain(W.DECIDES_NOTE);
  });
  it("only a plus: said so, not 'nothing of this kind'", async () => {
    const html = plain(renderToStaticMarkup(createElement(DecidesView, { report: { ...(await report()), rows: [] }, ad: "A driving licence is a plus", cv: cvLines })));
    expect(html).toContain(W.DECIDES_ONLY_PLUS);
    expect(html).not.toContain(W.DECIDES_NONE);
  });
  it("at most four conditions, and a line that says there are more", async () => {
    const many = "Requirements\nFluent German\nFluent English\n3 years of experience as a cook\nA driving licence\nA nursing degree\nYou are enrolled at a university";
    const html = plain(renderToStaticMarkup(createElement(DecidesView, { report: await report(), ad: many, cv: cvLines })));
    expect(html.match(/data-decides=/g)).toHaveLength(4);
    expect(html).toContain(W.DECIDES_MORE);
  });
  it("it changes no row, no count and no level: the report is the same after, and the result's figures and rows are drawn the same with the block and without", async () => {
    const found = await report();
    const before = structuredClone(found);
    const without = renderToStaticMarkup(createElement(ResultView, { report: found }));
    const withBlock = renderToStaticMarkup(createElement(ResultView, { report: found, ad: AD, cvLines }));
    expect(found).toEqual(before);
    expect(withBlock).toContain(W.DECIDES_TITLE);
    expect(without).not.toContain(W.DECIDES_TITLE);
    expect(withBlock.replace(/<section[^>]*data-testid="decides".*?<\/section>/, "")).toBe(without);
    // and it stands above the rows
    expect(withBlock.indexOf(W.DECIDES_TITLE)).toBeLessThan(withBlock.indexOf('id="requirements"'));
  });
});

describe("CR-149: the new words and their list", () => {
  it("every sentence is on docs/WORDS-TO-APPROVE-1229.md", () => {
    const listed = readFileSync("docs/WORDS-TO-APPROVE-1229.md", "utf8")
      .split("\n")
      .filter((l) => /^\| W\d+ \|/.test(l))
      .map((l) => l.slice(1, -1).split("|")[1].trim());
    const inCode = [...Object.values(W)].map((v) => (typeof v === "function" ? v("“…”") : v));
    expect(inCode.filter((s) => !listed.includes(s))).toEqual([]);
  });
});
