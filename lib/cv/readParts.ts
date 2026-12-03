import { MAX_SKILLS, type CvBuildResult, type CvRemoval, type CvSkill } from "../engine/fromCv";
import { readNameId } from "../engine/readName";
import type { Skill } from "../engine/types";
import { MAX_PARTS, PART_GAP_MS, splitIntoParts, type CvPart } from "./parts";

// EC-7: reads a CV part by part and merges the readings. The ONE path for the page (app/CvBox.tsx) and the baseline script, so the eval reads a CV
// exactly as the page does. The reader, the sleeper and the "may I go on" question are passed in: no AI and no network in this file.
//
// - A CV of one part is one call with all lines, and its answer comes back untouched.
// - Parts are read one after another with a wait between them: PART_GAP_MS, unless the caller gives its own `gap` (the baseline waits by tokens).
// - Skills are merged in part order; a repeat (the same id from readNameId) keeps the first. MAX_SKILLS applies after the merge, and what it leaves
//   out is listed as "too-many", so the page names it (lib/cv/capMessage.ts).
// - A CV that would need more than MAX_PARTS parts is not read at all: nothing is sent.
// - A part that fails ends the reading. What was read is kept, the lines from that part on are reported as not read. Nothing is tried again.

// The body of a request to /api/cv: for line 1 it is exactly the one a short CV has always sent.
export const cvBody = (lines: string[], firstLine: number) => (firstLine === 1 ? { lines } : { lines, firstLine });

export type PartsDeps<T extends CvBuildResult> = {
  read: (lines: string[], firstLine: number) => Promise<T>;
  sleep: (ms: number) => Promise<void>;
  gap?: (soFar: T[], next: CvPart) => number; // the wait before the next part, in ms; PART_GAP_MS when not given (the page)
  skills: Skill[];
  onPart?: (part: number, total: number) => void; // before a part (and before the wait for it)
  mayContinue?: () => boolean; // asked after each wait: false stops the reading before the part is sent
};

// from, to: the page's line numbers that were not read. part: the part (from 1) the reading ended at.
export type PartsFailure = { part: number; from: number; to: number } & ({ kind: "failed"; error: unknown } | { kind: "stopped" } | { kind: "too-many-parts" });

export type PartsOutcome<T> = { parts: number; answers: T[]; result: CvBuildResult | null; failure: PartsFailure | null };

function merge(answers: CvBuildResult[], skills: Skill[]): CvBuildResult {
  const kept: CvSkill[] = [];
  const removed: CvRemoval[] = [];
  const seen = new Set<string>();
  const cut = new Map<string, CvRemoval>(); // left out by a cap, once for each skill
  let duplicates = 0;
  const idOf = (name: string, otherwise: string) => readNameId(name, skills)?.id ?? otherwise;

  for (const a of answers) {
    duplicates += a.duplicates;
    for (const r of a.removed) {
      if (r.why !== "too-many") removed.push(r);
      else if (!cut.has(idOf(r.name, r.name))) cut.set(idOf(r.name, r.name), r);
    }
    for (const s of a.skills) {
      const id = idOf(s.name, s.skillId);
      if (seen.has(id)) duplicates++;
      else if (kept.length < MAX_SKILLS) {
        seen.add(id);
        kept.push(s);
      } else if (!cut.has(id)) cut.set(id, { name: s.name, line: s.line, quote: s.quote, why: "too-many" });
    }
  }
  for (const [id, r] of cut) if (!seen.has(id)) removed.push(r);

  const unlisted: Skill[] = kept.filter((s) => !s.listed).map((s) => ({ id: s.skillId, name: s.name }));
  return { skills: kept, removed, duplicates, unlisted };
}

export async function readCvInParts<T extends CvBuildResult>(lines: string[], deps: PartsDeps<T>): Promise<PartsOutcome<T>> {
  const parts = splitIntoParts(lines);
  if (parts.length > MAX_PARTS) return { parts: parts.length, answers: [], result: null, failure: { kind: "too-many-parts", part: 1, from: 1, to: lines.length } };
  const answers: T[] = [];
  let failure: PartsFailure | null = null;

  for (const [i, p] of parts.entries()) {
    const where = { part: i + 1, from: p.firstLine, to: lines.length };
    deps.onPart?.(i + 1, parts.length);
    if (i > 0) {
      await deps.sleep(deps.gap ? deps.gap(answers, p) : PART_GAP_MS);
      if (deps.mayContinue && !deps.mayContinue()) {
        failure = { ...where, kind: "stopped" };
        break;
      }
    }
    try {
      answers.push(await deps.read(p.lines, p.firstLine));
    } catch (error) {
      failure = { ...where, kind: "failed", error };
      break;
    }
  }

  const result = answers.length === 0 ? null : parts.length === 1 ? answers[0] : merge(answers, deps.skills);
  return { parts: parts.length, answers, result, failure };
}
