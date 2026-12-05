import type { Skill } from "./types";

// CR-34 (reviewer's decision, 2026-12-05): the interview pack's check P3 guards only against invented HARD skills: tools, products, programming languages,
// certificates and licences, and named methods. The first run showed that guarding every name of our skill list drops ordinary words ("training",
// "documentation", "reporting"). The list (lib/vocab) says nothing about the kind of a skill, so the hard ones are named here, by their ids: every other
// skill of the list is a general activity and may be said. A skill added to the list is sorted here too (tests/packHardSkills.test.ts HS8 fails until
// it is). This is the pack's rule only: the bullets' check R5 still guards every skill, and the vocabulary itself is unchanged.

export const PACK_HARD_SKILL_IDS: string[] = [
  // tools and products
  "excel", "canva", "git", "power-bi", "tableau", "vitest", "jest", "looker", "dbt", "salesforce", "pardot", "hubspot", "marketo", "pipedrive",
  "google-sheets", "ms-office", "pivot-tables", "docker", "kubernetes", "aws", "azure", "gcp", "linux", "pandas", "power-query", "google-analytics",
  "github", "jira", "confluence", "figma", "amplitude", "mixpanel", "linkedin", "linkedin-sales-navigator", "google-ads", "mailchimp", "instagram",
  // programming languages, frameworks and technologies
  "sql", "python", "typescript", "react", "r-language", "javascript", "java", "nodejs", "html", "css", "nosql", "mysql", "postgresql", "sql-server",
  "mongodb", "c-sharp", "c-plus-plus", "c-language", "go-language", "rust", "swift", "kotlin", "php", "rest-apis", "ci-cd", "vba", "angular", "vuejs",
  "machine-learning", "llms", "prompt-engineering", "ai-agents",
  // standards (certificates)
  "iso-9001", "iso-14001", "iso-45001", "iso-50001", "iso-27001",
  // named methods
  "seo", "ab-testing", "okrs", "scrum", "agile", "kanban", "cohort-analysis", "funnel-analysis", "root-cause-analysis",
];

// Hard ones that are not on our skill list: the reviewer's examples (SAP, Zendesk, a forklift licence) and the two licences and certificates the first run
// wrote about. Only for this check; they are not skills of the page.
export const PACK_HARD_EXTRA: Skill[] = [
  { id: "pack:sap", name: "SAP", exactOnly: true },
  { id: "pack:zendesk", name: "Zendesk" },
  { id: "pack:forklift-licence", name: "forklift licence", aliases: ["forklift license", "Staplerschein", "Gabelstaplerschein", "Staplerlizenz", "Gabelstapler-Lizenz"] },
  { id: "pack:driving-licence", name: "driving licence", aliases: ["driving license", "driver's licence", "driver's license", "Führerschein"] },
  { id: "pack:first-aid", name: "first aid certificate", aliases: ["first aid certification", "Erste-Hilfe-Zertifikat", "Erste-Hilfe-Schein"] },
];

const HARD = new Set(PACK_HARD_SKILL_IDS);

export const packGuardedSkills = (vocabulary: Skill[]): Skill[] => [...vocabulary.filter((s) => HARD.has(s.id)), ...PACK_HARD_EXTRA];
