import { createHash } from "node:crypto";
import { CV_INSTRUCTIONS } from "./prompts";

// CR-45c part C: the CV prompt of CV-2 (docs/v2/CV-2-PLAN.md). The text of lib/v2/prompts.ts (hash fddb66ae19 with the other two) is NOT edited: this is that text with
// one rule changed, answering the fault CV-1 measured (docs/v2/CV-1-RESULTS.md): the reading gave "JavaScript and TypeScript basics", "Git and GitHub", "CRM (HubSpot)"
// as one item each. Each skill or tool is its own item, and a level goes in its own field. The app's route keeps the first text until CV-2 is read.

const swap = (text: string, from: string, to: string): string => {
  if (!text.includes(from)) throw new Error("the first CV prompt changed: the anchor text is gone");
  return text.replace(from, to);
};

const SKILLS_OLD = `- skills: each tool, method or domain the CV names, one item each, with its group (tool, method or domain) and the line it is named in. A line that lists many skills gives many items.`;
const SKILLS_NEW = `- skills: each tool, method or domain the CV names, one item each, with its group (tool, method or domain), its level and the line it is named in. A line that lists many skills gives many items.
  - Each skill or tool is its own item. Never join two in one item: "Git and GitHub" is the two items Git and GitHub; "CRM (HubSpot)" is the two items CRM and HubSpot.
  - A level goes in the level field, not in the name: "SQL basics" is the item SQL with the level "basics". level is the word the CV uses ("basics", "fluent", "advanced"), or null if the CV gives none.`;
const EXAMPLE_OLD = `skills [{Excel, tool, [L3]}].`;
const EXAMPLE_NEW = `skills [{Excel, tool, null, [L3]}].`;

export const CV_INSTRUCTIONS_C = swap(swap(CV_INSTRUCTIONS, SKILLS_OLD, SKILLS_NEW), EXAMPLE_OLD, EXAMPLE_NEW);

export const cvInstructionsHashC = (): string => createHash("sha256").update(CV_INSTRUCTIONS_C).digest("hex").slice(0, 10);
