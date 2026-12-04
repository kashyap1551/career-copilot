import { match } from "./match";
import { foldText } from "./text";
import type { Job, Profile, SkillId } from "./types";

// Step 8.3 (docs/PLAN-8.3.md v2, sections 4 and 10): which CV lines are sent to the AI, and for which requirement. Pure code: no AI, no network, no
// clock, nothing from app/ or lib/ai. The engine decides (rule 1): a pair exists only for a requirement the engine says is MET, with the evidence line the
// engine itself found (a hand-added skill with no CV line, a skill in progress and an unmet requirement never give a pair). The AI only words it.
// CR-17 (owner's decision of 2026-12-05): a requirement the AI check judged MET also gives a pair, with the CV line the check cited (`checked`; the caller
// passes only those, from answers the proof of lib/engine/evidenceProof.ts accepted). The same line rules apply, and the line must be the profile's own.

export const MAX_PAIRS = 5;

// D3: a line that shows something the person is only learning or planning is never used (folded whole words; "learned" is not a marker).
export const LEARNING_MARKERS: ReadonlySet<string> = new Set(["learning", "studying", "planning", "currently", "lerne", "lernen", "lernend", "studiere", "geplant"]);

export type BulletPair = {
  id: number; // 1, 2, 3 ... in the order of the pairs
  requirement: string; // the ad's own quote of the requirement
  skillId: SkillId; // the skill that meets it
  line: number; // the CV line that shows it (1-based, as the page numbers the CV)
  text: string; // that line, as the profile holds it
};

// CR-17: a requirement the AI check judged met, with the CV line the check cited.
export type CheckedMet = { requirement: string; importance: "must" | "nice"; line: number; text: string };

export function hasLearningMarker(text: string): boolean {
  return foldText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .some((w) => LEARNING_MARKERS.has(w));
}

// `profile` and `job` are the ENGINE's (the page's `engineProfile` and `engineJobs[i]` of roadmapInputs). The engine's pairs first: musts, then nice-to-haves,
// each in the ad's order. Then the check's met rows (`checked`, given in the ad's order): musts, then nice-to-haves. One pair per distinct CV line (the first
// requirement that uses the line); at most `max` pairs. A pair of the check names no skill of our list (`skillId` is empty).
export function chooseBulletPairs(profile: Profile, job: Job, max: number = MAX_PAIRS, checked: CheckedMet[] = []): BulletPair[] {
  const result = match(profile, job);
  const pairs: BulletPair[] = [];
  const usedLines = new Set<number>();
  const add = (requirement: string, skillId: SkillId, line: number, text: string) => {
    if (pairs.length >= max || usedLines.has(line) || text.trim() === "" || hasLearningMarker(text)) return;
    usedLines.add(line);
    pairs.push({ id: pairs.length + 1, requirement, skillId, line, text });
  };
  for (const r of [...result.musts, ...result.nices]) {
    if (r.met && r.metBy !== null) add(r.requirement.quote, r.metBy.skillId, r.metBy.evidence.line, r.metBy.evidence.text);
  }
  for (const c of [...checked.filter((x) => x.importance === "must"), ...checked.filter((x) => x.importance === "nice")]) {
    if (profile.cvLines[c.line - 1] === c.text) add(c.requirement, "", c.line, c.text); // "no evidence, never met": the cited line is the profile's own
  }
  return pairs;
}
