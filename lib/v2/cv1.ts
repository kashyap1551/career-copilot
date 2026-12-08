import { wordsIn, type CvItem, type V2Cv } from "./cvProfile";
import type { LogicalLine } from "./logicalLines";

// CR-45 part 4.8: the bar of the live check CV-1 (docs/v2/CV-1-PLAN.md), as plain code. The reading is the checked one (lib/v2/readCvV2.ts). Pure.

export const MUST_BE_SKILLS = ["JavaScript", "TypeScript", "SQL", "Git", "GitHub", "HubSpot", "competitor analysis", "pricing research"] as const;
export const NOT_SKILLS = ["Pick and pack", "Medium", "Hashnode", "CSV export"] as const;

export type Cv1Reading = { cv: V2Cv; lines: LogicalLine[] };
export type InventedRead = { name: string; answered: boolean; skills: number };
export type Cv1Check = { name: string; ok: boolean; detail: string };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function scoreCv1(owner: Cv1Reading, invented: InventedRead[]): { checks: Cv1Check[]; pass: boolean } {
  const skills = owner.cv.skills.map((s) => s.text);
  const missing = MUST_BE_SKILLS.filter((m) => !skills.some((s) => same(s, m)));
  const noise = NOT_SKILLS.filter((n) => skills.some((s) => s.toLowerCase().includes(n.toLowerCase())));
  const byId = new Map(owner.lines.map((l) => [l.id, l.text]));
  const items: CvItem[] = [...owner.cv.skills, ...owner.cv.languages, ...owner.cv.education, ...owner.cv.experience, ...owner.cv.projects, ...(owner.cv.location ? [owner.cv.location] : [])];
  const unproved = items.filter((i) => !i.keptByYou && !wordsIn(i.text, i.lines.map((id) => byId.get(id) ?? "").join(" "))).map((i) => i.text);
  const checks: Cv1Check[] = [
    { name: "The 8 named skills are among the skills", ok: missing.length === 0, detail: missing.length === 0 ? "all 8" : `missing: ${missing.join(", ")}` },
    { name: "None of the 4 noise items is a skill", ok: noise.length === 0, detail: noise.length === 0 ? "none" : `as a skill: ${noise.join(", ")}` },
    { name: "Languages are filled", ok: owner.cv.profile.languages.length > 0, detail: `${owner.cv.profile.languages.length}` },
    { name: "The place is filled", ok: owner.cv.profile.place !== null, detail: owner.cv.profile.place === null ? "empty" : "filled" },
    { name: "Every item has its words in its lines", ok: unproved.length === 0, detail: unproved.length === 0 ? `${items.length} items` : unproved.join(", ") },
    { name: "The two invented CVs read without a refusal", ok: invented.length === 2 && invented.every((i) => i.answered && i.skills > 0), detail: invented.map((i) => `${i.name}: ${i.answered ? `${i.skills} skills` : "refused"}`).join("; ") },
  ];
  return { checks, pass: checks.every((c) => c.ok) };
}
