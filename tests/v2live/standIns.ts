import { APICallError } from "ai";
import type { Generate, Generated } from "@/lib/v2/callModel";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F, MATCH_INSTRUCTIONS_F } from "@/lib/v2/promptsF";
import { cvFactsSchemaE, type AdReadE, type CvReadE } from "@/lib/v2/schemasE";
import type { MatchAnswer } from "@/lib/v2/schemas";

// CR-54 part C: stand-ins for the AI service, for the tests only. Nothing here touches the network. The CV and the ad are invented (reserved fakes only); they are the same in every test of part C.

export const CV_LINES = [
  "Jane Sample, data analyst, Berlin",
  "2021-2024 Data analyst, Sample Foods GmbH",
  "Built weekly sales reports in Excel and SQL",
  "Languages: English (native), German (B1)",
  "Based in Berlin, available 10 to 40 hours a week",
];
export const AD_TEXT = "Junior Analyst at Exampleworks GmbH, Berlin. Your profile: Excel and SQL. Fluent German (C1). Experience leading a team of ten. A team player. 20 hours a week.";

export const CV_READ: CvReadE = {
  location: { text: "Berlin", lines: ["L1"] },
  languages: [
    { language: "English", level: "native", lines: ["L4"] },
    { language: "German", level: "B1", lines: ["L4"] },
  ],
  education: [],
  experience: [{ role: "Data analyst", organisation: "Sample Foods GmbH", dates: "2021-2024", lines: ["L2"] }],
  projects: [],
  skills: [
    { name: "Excel", group: "tool", lines: ["L3"] },
    { name: "SQL", group: "tool", lines: ["L3"] },
  ],
  place: { city: "Berlin", region: null, country: "DE", lines: ["L1", "L5"] },
  availability: [{ hoursMin: 10, hoursMax: 40, start: null, durationWeeks: null, contract: null, otherKind: null, holds: true, lines: ["L5"] }],
  permits: [],
};

const NO_LOGISTICS = null;
export const AD_READ: AdReadE = {
  title: "Junior Analyst",
  company: "Exampleworks GmbH",
  requirements: [
    { group: "must", type: "tool", quote: "Excel and SQL", summary: "Excel and SQL", logistics: NO_LOGISTICS },
    { group: "must", type: "language", quote: "Fluent German (C1)", summary: "German at C1", logistics: NO_LOGISTICS },
    { group: "must", type: "experience", quote: "Experience leading a team of ten", summary: "Led a team of ten", logistics: NO_LOGISTICS },
    { group: "nice", type: "quality", quote: "A team player", summary: "Team player", logistics: NO_LOGISTICS },
    {
      group: "must",
      type: "logistics",
      quote: "20 hours a week",
      summary: "20 hours a week",
      logistics: { kinds: ["hours"], mode: null, places: [], hoursMin: 20, hoursMax: 20, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null },
    },
    { group: "must", type: "tool", quote: "SAP certification", summary: "SAP certification", logistics: NO_LOGISTICS }, // not in the ad: the model made it up
  ],
};

// what the model says about R1..R6 (R5, the logistics row, was never shown to it; it answers anyway and the answer must not be used; R6 is not in the ad)
export const MATCH_ANSWER: MatchAnswer = {
  results: [
    { requirement: "R1", status: "met", lines: ["L3"], quote: "Excel and SQL", reason: "Excel and SQL are used for the weekly reports." },
    { requirement: "R2", status: "met", lines: ["L4"], quote: "German (B1)", reason: "German is listed." },
    { requirement: "R3", status: "partly", lines: ["L2"], quote: "Data analyst", reason: "An analyst job, but no team is led." },
    { requirement: "R4", status: "met", lines: ["L3"], quote: "weekly sales reports", reason: "Reports suggest teamwork." },
    { requirement: "R5", status: "met", lines: ["L1"], quote: "Berlin", reason: "Berlin." },
  ],
};

// CR-60: the app reads the CV in two calls with the same instructions and text: "cv" (everything but the three facts) and "cvfacts" (place, availability, permits). The two are the halves of CV_READ.
const { place, availability, permits, ...FIRST } = CV_READ;
export const CV_FIRST = FIRST;
export const CV_FACTS = { place, availability, permits };

export type Kind = "cv" | "cvfacts" | "ad" | "match";
export type Script = Partial<Record<Kind, unknown>>;
export type Call = { kind: Kind; system: string; prompt: string; schema: unknown; maxOutputTokens: number };

export const USAGE = { cv: { inputTokens: 900, outputTokens: 400 }, cvfacts: { inputTokens: 800, outputTokens: 100 }, ad: { inputTokens: 1100, outputTokens: 700 }, match: { inputTokens: 1500, outputTokens: 600 } } as const;

// a stand-in `generate` that answers by the instructions it is given, records every call, and can be told to fail a call
export function standIn(opts: { script?: Script; fail?: Partial<Record<Kind, unknown>> } = {}): { generate: Generate; calls: Call[] } {
  const calls: Call[] = [];
  const generate: Generate = async ({ system, prompt, schema, maxOutputTokens }): Promise<Generated> => {
    const cvKind = schema === cvFactsSchemaE ? "cvfacts" : "cv";
    const kind = system === CV_INSTRUCTIONS_F ? cvKind : system === AD_INSTRUCTIONS_F ? "ad" : system === MATCH_INSTRUCTIONS_F ? "match" : null;
    if (kind === null) throw new Error("a call with instructions that are not the prompts of promptsF");
    calls.push({ kind, system, prompt, schema, maxOutputTokens });
    const failure = opts.fail?.[kind];
    if (failure !== undefined) throw failure;
    const output = opts.script?.[kind] ?? { cv: CV_FIRST, cvfacts: CV_FACTS, ad: AD_READ, match: MATCH_ANSWER }[kind];
    return { output, usage: USAGE[kind], finishReason: "stop" };
  };
  return { generate, calls };
}

export const apiError = (status: number, body: unknown = {}): APICallError =>
  new APICallError({ message: "stand-in service error", url: "stand-in", requestBodyValues: {}, statusCode: status, responseBody: JSON.stringify(body) });
