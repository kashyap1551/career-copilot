import { createHash } from "node:crypto";
import { formatLogical, type LogicalLine } from "./logicalLines";
import { CV_INSTRUCTIONS } from "./prompts";
import { AD_INSTRUCTIONS_B, MATCH_INSTRUCTIONS_B } from "./promptsB";

// CR-52 part B: the prompts of the next test set (SET-2, docs/v2/SET-2-PLAN.md). The texts of lib/v2/prompts.ts (hash fddb66ae19) and lib/v2/promptsB.ts (hash 005a88c15d) are NOT edited: these are
// those texts with the rules the logistics rule needs (lib/v2/logisticsRule.ts):
//  - CV reading: where the person is based, what the CV states about availability, and the permits it states (never a nationality, a name or a birthplace);
//  - ad reading: for each logistics requirement, its kinds and the facts to compare (places with ISO country codes, hours, duration, start, contract, permit country);
//  - matching: logistics requirements are decided by code, so the model is not shown them.
// The wording is an instruction to the AI, not a sentence a person reads; it is new text, so DRAFT until the owner approves it (docs/v2/DRAFT-SENTENCES.md). The examples are made up.

const swap = (text: string, from: string, to: string): string => {
  if (!text.includes(from)) throw new Error("the earlier prompt changed: the anchor text is gone");
  return text.replace(from, to);
};

const SKILLS_LINE = `- skills: each tool, method or domain the CV names, one item each, with its group (tool, method or domain) and the line it is named in. A line that lists many skills gives many items.`;
const CV_EXTRA = `- place: where the person is based now: city, region (only if the CV gives one) and country as an ISO 3166 two-letter code (such as "DE", "GB", "US", "IN"), with the line numbers that say so. Give the country only when you are sure which country the place is in; otherwise country is null. A place of study or of a past job is not where the person is based. null if no line says where the person is based.
- availability: what the CV says about when and how much the person can work, one item for each fact, with its lines: hoursMin and hoursMax (hours a week), start ("YYYY-MM-DD" or "YYYY-MM"; "asap" if the CV says available at once), durationWeeks (how long the person can stay, in weeks), contract (permanent, fixed_term, internship, working_student, freelance or other: the kind the person looks for), or otherKind (driving_licence, travel, relocation, shifts or other) with holds true if the CV says the person has it or is willing, false if it says the opposite. Fields the item is not about are null (holds is true). Only what the CV states in words as availability or wish. Never work out availability from dates of past jobs, from being a student, or from a degree.
- permits: each work permit, visa, right to work or clearance the CV states, with the country as an ISO code (null if none is named), holds true if the CV says the person has it and false if it says the person lacks it or needs one, and its lines. A nationality, a name, a birthplace, a language or a place of study is not a permit: never list a permit because of them. An empty list if the CV states none.`;
const CV_EXAMPLE_OLD = `skills [{Excel, tool, [L3]}].`;
const CV_EXAMPLE_NEW = `skills [{Excel, tool, [L3]}]; place {"Exampletown", null, null, [L1]}; availability []; permits [].`;

export const CV_INSTRUCTIONS_E = swap(swap(CV_INSTRUCTIONS, SKILLS_LINE, `${SKILLS_LINE}\n${CV_EXTRA}`), CV_EXAMPLE_OLD, CV_EXAMPLE_NEW);

const AD_ANCHOR = "- Write every summary in at most 12 words.";
const AD_EXTRA = `- Every item has a field logistics. It is null unless the type is logistics. For an item of type logistics it says what the requirement is about, so that plain code can compare it with the CV. Fill only what the ad states; a field the requirement is not about is null (kinds and places: empty).
  - kinds: one or more of place, hours, duration, start, contract, permit, other. One requirement may have several kinds (for example a start date, a duration, hours and a place in one sentence).
  - mode: on_site, hybrid or remote; null if the ad does not say.
  - places: each place the ad names, as city, region and country. country is the ISO 3166 two-letter code (such as "DE", "GB", "US", "IN"), only when you are sure which country the place is in; otherwise null. region is a state, province or area, only when the ad names one. nearby is true when the ad says "or nearby", "in the area" or "Umgebung" for that place. For work from home within an area of several countries, write one place for each country.
  - hoursMin and hoursMax: the hours a week the ad states ("20 hours": both 20; "at least 20": hoursMin 20 and hoursMax null). A word such as "full-time" without a number gives null.
  - durationWeeks: the least time the ad asks for, in weeks (12 weeks: 12; 6 months: 26; 12 months: 52).
  - start: the start the ad asks for: "YYYY-MM-DD" or "YYYY-MM" when it gives a year, "MM" (two digits) when it gives a month and no year, "asap" for at once ("immediately", "ab sofort").
  - contract: permanent, fixed_term, internship, working_student, freelance or other.
  - permitCountry: for a work permit, visa or right to work, the country's ISO code; null if none is named.
  - otherKind: for kind other: driving_licence, travel, relocation, shifts or other.`;
const AD_EXAMPLE_OLD = `{must, logistics, "20 hours a week", "20 hours a week"}].`;
const AD_EXAMPLE_NEW = `{must, logistics, "20 hours a week", "20 hours a week", logistics {kinds [hours], hoursMin 20, hoursMax 20, everything else null or empty}}]; every other item has logistics null.`;

export const AD_INSTRUCTIONS_E = swap(swap(AD_INSTRUCTIONS_B, AD_ANCHOR, `${AD_ANCHOR}\n${AD_EXTRA}`), AD_EXAMPLE_OLD, AD_EXAMPLE_NEW);

const MATCH_OLD = `- A requirement of the kind "work in a place" or "available for hours a week" is met only if a CV line says so; otherwise it is cant_tell.`;
const MATCH_NEW = `- A requirement of type logistics (a place, hours a week, duration, start date, contract type, work permit, or another fact of that kind) is decided by plain code from the readings, not by you. Such requirements are not shown to you: give no result for them.`;

export const MATCH_INSTRUCTIONS_E = swap(MATCH_INSTRUCTIONS_B, MATCH_OLD, MATCH_NEW);

export const instructionsHashE = (): string => createHash("sha256").update(CV_INSTRUCTIONS_E + "\n---\n" + AD_INSTRUCTIONS_E + "\n---\n" + MATCH_INSTRUCTIONS_E).digest("hex").slice(0, 10);

// the matching prompt of Day 0B, without the requirements of type logistics
export type MatchRequirementE = { id: string; group: string; type: string; quote: string };
export const matchPromptE = (reqs: MatchRequirementE[], lines: LogicalLine[]) =>
  `Judge this CV against these requirements.\n\n<requirements>\n${reqs.filter((r) => r.type !== "logistics").map((r) => `${r.id}: [${r.group}, ${r.type}] ${r.quote}`).join("\n")}\n</requirements>\n\n<cv>\n${formatLogical(lines)}\n</cv>`;
