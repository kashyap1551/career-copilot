// CR-96: skill names that match. The AI suggests a name; CODE writes two ways of saying one skill the same way, so that the counts add up. Every rule here is general: none is about one ad or one label.
// Three things are in this file: (1) other names of a skill, (2) how spelling, plural and punctuation are ignored, (3) two rules that read the requirement itself (a degree, a language).
// What is NOT here on purpose: a tool is not a kind of work (Tableau is not "Data visualisation"), and a part is not its whole (Excel is not "Microsoft Office"). Merging them would change what is counted.

import { languagesIn } from "../languageRule";
import { SKILL_NAMES } from "./skillNames";
import type { MarketRow } from "./types";

// ---- 1. other names: the name on the list -> other ways of writing it ------------------------------------------------------------------------------------------------------------------------------

export const SAME_SKILL: Readonly<Record<string, readonly string[]>> = {
  Excel: ["ms excel", "microsoft excel"],
  "Power BI": ["powerbi", "microsoft power bi"],
  PowerPoint: ["ms powerpoint", "microsoft powerpoint"],
  "Microsoft Office": ["ms office", "microsoft office suite", "microsoft 365", "office 365"],
  "Google Workspace": ["g suite"],
  "Google Analytics": ["ga4"],
  JavaScript: ["js"],
  TypeScript: ["ts"],
  Kubernetes: ["k8s"],
  React: ["reactjs", "react.js"],
  "Node.js": ["nodejs", "node js"],
  "Google Cloud": ["gcp", "google cloud platform"],
  AWS: ["amazon web services"],
  Azure: ["microsoft azure"],
  "HTML and CSS": ["html/css", "html css"],
  "Data analysis": ["data analytics"],
  Statistics: ["statistical analysis"],
  "A/B testing": ["ab testing", "ab test", "split testing"],
  "Machine learning": ["ml"],
  "Software development": ["software engineering", "programming", "coding"],
  "Product management": ["pm", "product mgmt"], // "PM" can also mean project management; in a job ad it is mostly the product one
  "Project management": ["project mgmt"],
  "Roadmap planning": ["roadmapping", "roadmap management", "product roadmapping"],
  "UX design": ["ux", "user experience", "user experience design"],
  Agile: ["agile methodology", "agile methods"],
  "Quality assurance": ["qa"],
  SEO: ["search engine optimisation"],
  "Customer service": ["customer support", "customer care"],
  "People management": ["team management", "team leadership", "people leadership"],
  Recruiting: ["recruitment"],
  "University degree": ["bachelor's degree", "bachelor degree", "bsc"],
  "Master's degree": ["masters degree", "msc"],
  "Vocational training": ["apprenticeship", "ausbildung"],
  English: ["englisch"],
  German: ["deutsch"],
  French: ["französisch"],
  Spanish: ["spanisch"],
  Italian: ["italienisch"],
  Dutch: ["niederländisch"],
  Polish: ["polnisch"],
  Portuguese: ["portugiesisch"],
};

// ---- 2. spelling, plural, punctuation --------------------------------------------------------------------------------------------------------------------------------------------------------------

function singular(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(ss|x|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !/(ss|is|us)$/.test(word) ? word.slice(0, -1) : word;
}

// What two names are compared by: never shown to anyone
export function skillKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/&/g, " and ")
    .replace(/[-–_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?<![\p{L}\p{N}])a ?\/? ?b(?![\p{L}\p{N}])/gu, "ab") // "A/B", "A-B", "AB"
    .replace(/ization/g, "isation") // British and American spelling
    .replace(/yze/g, "yse")
    .replace(/optimiz/g, "optimis")
    .replace(/modeling/g, "modelling")
    .replace(/programme/g, "program")
    .replace(/[^ ]+$/, singular); // the last word's plural
}

const listed = new Map<string, string>([
  ...SKILL_NAMES.map((name): [string, string] => [skillKey(name), name]),
  ...Object.entries(SAME_SKILL).flatMap(([name, others]) => others.map((other): [string, string] => [skillKey(other), name])),
]);

const MAX_NAME_CHARS = 40;
const MAX_NAME_WORDS = 5;

// the list's name for what was written; a short name that is not on the list is kept as written; anything that is no skill name is null
export function standardName(raw: string | null): string | null {
  if (raw === null || /[\r\n]/.test(raw)) return null;
  const name = raw.replace(/\s+/g, " ").trim();
  if (name === "" || name.length > MAX_NAME_CHARS || name.split(" ").length > MAX_NAME_WORDS || /:\/\/|www\.|@/.test(name)) return null;
  return listed.get(skillKey(name)) ?? name;
}

// ---- 3. what the requirement itself says -----------------------------------------------------------------------------------------------------------------------------------------------------------

const DEGREE = /\b(degree|bachelor('?s)?|master's|masters|master of|master degree|bsc|msc|mba|studium|hochschulabschluss)\b/i;
const MASTERS = /\b(master's|masters|master of|master degree|msc|mba)\b/i;
const BELOW_MASTERS = /\b(bachelor('?s)?|bsc|university)\b/i;

type Requirement = Pick<MarketRow, "type" | "summary" | "quote">;

// The name of one requirement: the AI's, tidied, with two rules of code.
//  - A degree the AI gave no name is "University degree", or "Master's degree" when only a master's is named.
//  - A language requirement is named after the one language its summary names, else the one the ad's words name.
export function nameFor(requirement: Requirement, said: string | null): string | null {
  const name = standardName(said);
  if (requirement.type === "language") {
    for (const text of [requirement.summary, requirement.quote]) {
      const found = languagesIn(text);
      if (found.length === 1) return found[0][0].toUpperCase() + found[0].slice(1);
    }
    return name;
  }
  if (requirement.type !== "education" || name !== null) return name;
  const text = `${requirement.summary}\n${requirement.quote}`.replace(/[’‘]/g, "'");
  if (!DEGREE.test(text)) return null;
  return MASTERS.test(text) && !BELOW_MASTERS.test(text) ? "Master's degree" : "University degree";
}
