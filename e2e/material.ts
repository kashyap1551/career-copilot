import { skills } from "../fixtures/skills";
import { ACCESS_DENIED_MESSAGE } from "../lib/ai/accessMessages";
import { numberLines } from "../lib/cv/numberLines";
import { removeContactDetails } from "../lib/cv/redact";
import { fromCv } from "../lib/engine/fromCv";
import { buildJob } from "../lib/engine/fromAd";
import type { ExtractedAd } from "../lib/schemas/job";
import type { Answer, Call } from "./support";

// Invented material for the browser specs, with only the reserved fake contact details. The faked AI answers are built by the app's OWN checking
// code (fromCv, buildJob) from an invented reading, so they have the real response shape.

export const CV = [
  "Alex Example, boat shed helper",
  "Email: jane.sample@example.com",
  "Phone: +49 30 0000000",
  "Wrote SQL queries for the weekly report",
  "Dressed wounds on a surgical ward",
].join("\n");

export const sentLines = (cv: string) => numberLines(removeContactDetails(cv)); // exactly what the page sends

// SQL is written in line 4 (named, ticked at the start); "Wound care" is not written in line 5 (from the wording, not ticked).
export function cvAnswer(): Answer {
  const { skills: kept, removed, duplicates, unlisted } = fromCv(
    { skills: [{ name: "SQL", line: 4, quote: "Wrote SQL queries" }, { name: "Wound care", line: 5, quote: "Dressed wounds on a surgical ward" }] },
    sentLines(CV),
    skills,
  );
  return { json: { skills: kept, removed, duplicates, unlisted } };
}

export const AD = ["Boat shed helper at Imaginary Harbour Ltd", "You write SQL queries.", "You can care for wounds.", "To apply, write to recruiter@example.org."].join("\n");

const EXTRACTION: ExtractedAd = {
  title: "Boat shed helper",
  company: "Imaginary Harbour Ltd",
  location: null,
  workMode: null,
  minYears: null,
  startDate: null,
  languages: [],
  otherConditions: [],
  requirements: [
    { quote: "You write SQL queries.", importance: "must", skills: [{ name: "SQL" }] },
    { quote: "You can care for wounds.", importance: "must", skills: [{ name: "Wound care" }] },
  ],
};

export function adAnswer(): Answer {
  return { json: { ...buildJob(EXTRACTION, AD, skills, { id: "pasted-ad", source: null }), extraction: EXTRACTION } };
}

// A long CV of three invented list lines of 20 words each: three parts (tests/cvParts.test.ts has the rule).
const letters = (i: number) => String.fromCharCode(97 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26));
export const LONG_CV = ["sail", "rope", "kite"].map((stem) => Array.from({ length: 20 }, (_, i) => `${stem}${letters(i)}`).join(", ")).join("\n");

// One part's answer: the first word of its first line, cited on that line.
export function partAnswer(call: Call): Answer {
  const lines = call.body.lines ?? [];
  const first = call.body.firstLine ?? 1;
  const name = lines[0].split(",")[0];
  const { skills: kept, removed, duplicates, unlisted } = fromCv({ skills: [{ name, line: first, quote: name }] }, lines, skills, first);
  return { json: { skills: kept, removed, duplicates, unlisted } };
}

export const emptyReading: Answer = { json: { skills: [], removed: [], duplicates: 0, unlisted: [] } };
export const noCode: Answer = { status: 401, json: { error: ACCESS_DENIED_MESSAGE } };

// Very long names with no place to break, to see that nothing runs off a phone screen.
const LONG_WORD = "Harbourmasterassistant".repeat(5);
export const LONG_AD = [`${LONG_WORD} at ${LONG_WORD} Ltd`, `You know ${LONG_WORD}.`, "You write SQL queries."].join("\n");

export function longAdAnswer(): Answer {
  const extraction: ExtractedAd = {
    ...EXTRACTION,
    title: LONG_WORD,
    company: `${LONG_WORD} Ltd`,
    requirements: [
      { quote: `You know ${LONG_WORD}.`, importance: "must", skills: [{ name: LONG_WORD.slice(0, 55) }] },
      { quote: "You write SQL queries.", importance: "must", skills: [{ name: "SQL" }] },
    ],
  };
  return { json: { ...buildJob(extraction, LONG_AD, skills, { id: "pasted-ad", source: null }), extraction } };
}

// ST-8b: a long report: twelve invented requirement lines and one condition to check by hand.
export const MANY_LINES = [
  "You write SQL queries.",
  "You can care for wounds.",
  "You can tie sailing knots.",
  "You can varnish wooden oars.",
  "You can read a tide table.",
  "You can repair canvas sails.",
  "You can sort rope by length.",
  "You can paint numbers on boats.",
  "You can sweep the slipway each morning.",
  "You can count life jackets after a trip.",
  "You can oil the winch.",
  "You can label the storage shelves.",
];
const MANY_CONDITION = "Bring your own rubber boots.";
export const MANY_AD = ["Boat shed helper at Imaginary Harbour Ltd", ...MANY_LINES, MANY_CONDITION].join("\n");

export function manyAdAnswer(): Answer {
  const names = ["SQL", "Wound care", "Knot tying", "Oar varnishing", "Tide tables", "Sail repair", "Rope sorting", "Boat numbering", "Slipway sweeping", "Jacket counting", "Winch oiling", "Shelf labelling"];
  const extraction: ExtractedAd = {
    ...EXTRACTION,
    otherConditions: [{ quote: MANY_CONDITION }],
    requirements: MANY_LINES.map((quote, i) => ({ quote, importance: i < 8 ? "must" : "nice", skills: [{ name: names[i] }] })),
  };
  return { json: { ...buildJob(extraction, MANY_AD, skills, { id: "pasted-ad", source: null }), extraction } };
}
