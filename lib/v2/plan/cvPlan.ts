// CR-141: "Plan my CV for this ad": what to do with the CV for this one job, from a finished result. Plain code, no AI, no network, nothing kept. It writes no claim for the person: every line it lists is a
// line of the CV, every requirement is the ad's own words. The sentences around them are the page's (wording.ts).

import { isHeading } from "../logicalLines";
import { sectionsOf } from "../cvProfile";
import type { LiveRow } from "../live/pipeline";
import { subjectWords, sharesWord } from "../live/words";
import type { ReqType } from "../verdict";
import * as W from "./wording";

export type PlanLine = { id: string; text: string };
export type CvPlan = {
  total: number; // the CV's lines
  moveUp: { line: PlanLine; asks: string[] }[];
  clearer: { id: string; asks: string; lines: PlanLine[] }[];
  leaveOut: PlanLine[];
  dontClaim: { id: string; asks: string; type: ReqType; years: boolean }[];
};

const LEAVE_AT_MOST = 5;
const KEPT_SECTIONS = new Set(["education", "ausbildung", "languages", "sprachen"]);
const KEPT_LINE = /^(?:languages?|sprachen|sprachkenntnisse|education|ausbildung|studium)\s*:/iu;
const CONTACT = /\[(?:email|phone|link) removed\]/u;
const YEAR = /(?:19|20)\d{2}/u;

const at = (line: PlanLine) => Number(line.id.slice(1));
const MUST_FIRST = { must: 0, nice: 1, task: 2 } as const;

export function cvPlan(all: LiveRow[], lines: PlanLine[]): CvPlan {
  const rows = all.filter((r) => r.rule !== "condition").sort((a, b) => MUST_FIRST[a.group] - MUST_FIRST[b.group]);

  // Move up: the proof of a Met must-have that stands in the second half of the CV
  const moveUp = new Map<string, { line: PlanLine; asks: string[] }>();
  for (const r of rows) {
    if (r.group !== "must" || r.status !== "met" || r.type === "quality") continue;
    if (r.lines.some((l) => at(l) <= lines.length / 2)) continue; // part of the proof already stands high
    for (const line of r.lines) {
      const found = moveUp.get(line.id) ?? { line, asks: [] };
      found.asks.push(r.quote);
      moveUp.set(line.id, found);
    }
  }

  const clearer = rows.filter((r) => r.status === "partly" && r.type !== "quality").map((r) => ({ id: r.id, asks: r.quote, lines: r.lines }));

  // Leave out or shorten: what no requirement of this ad needs
  const needed = new Set(all.flatMap((r) => [...r.lines, ...r.hints, ...(r.years ? [r.years.line] : [])].map((l) => l.id)));
  const words = [...new Set(all.flatMap((r) => subjectWords(r.quote)))];
  const sections = sectionsOf(lines.map((l) => ({ ...l, from: [] })));
  const free = lines.filter(
    (l, i) =>
      i > 0 &&
      !needed.has(l.id) &&
      !isHeading(l.text) &&
      !YEAR.test(l.text) &&
      !CONTACT.test(l.text) &&
      !KEPT_LINE.test(l.text) &&
      !KEPT_SECTIONS.has(sections.get(l.id) ?? "") &&
      l.text.trim().split(/\s+/).length >= 4 &&
      !sharesWord(words, l.text),
  );
  const leaveOut = [...free].sort((a, b) => b.text.length - a.text.length).slice(0, LEAVE_AT_MOST).sort((a, b) => at(a) - at(b));

  const dontClaim = rows.filter((r) => r.status === "missing" && r.type !== "quality").map((r) => ({ id: r.id, asks: r.quote, type: r.type, years: r.years !== undefined }));

  return { total: lines.length, moveUp: [...moveUp.values()].sort((a, b) => at(a.line) - at(b.line)), clearer, leaveOut, dontClaim };
}

// the plan as plain text, for "Copy": the same words as the page
export function planText(plan: CvPlan, job: string | null): string {
  const part = (title: string, note: string, none: string, items: string[]) => ["", title, ...(items.length > 0 ? [note, ...items] : [none])];
  return [
    W.PLAN_TITLE,
    ...(job ? [job] : []),
    ...part(W.MOVE_TITLE, W.MOVE_NOTE, W.MOVE_NONE, plan.moveUp.flatMap((m) => [`- ${W.PLAN_CV}: ${m.line.text}`, ...m.asks.map((q) => `${W.PLAN_ASKS}: ${q}`)])),
    ...part(W.CLEARER_TITLE, W.CLEARER_NOTE, W.CLEARER_NONE, plan.clearer.flatMap((c) => [`- ${W.PLAN_ASKS}: ${c.asks}`, ...c.lines.map((l) => `${W.PLAN_CV}: ${l.text}`)])),
    ...part(W.LEAVE_TITLE, W.LEAVE_NOTE, W.LEAVE_NONE, plan.leaveOut.map((l) => `- ${l.text}`)),
    ...part(W.CLAIM_TITLE, W.CLAIM_NOTE, W.CLAIM_NONE, plan.dontClaim.flatMap((d) => [`- ${d.asks}`, W.CLAIM_ADVICE[d.years ? "years" : d.type]])),
  ].join("\n");
}
