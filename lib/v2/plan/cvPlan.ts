// CR-141: "Plan my CV for this ad": what to do with the CV for this one job, from a finished result. Plain code, no AI, no network, nothing kept. It writes no claim for the person: every line it lists is a
// line of the CV, every requirement is the ad's own words. The sentences around them are the page's (wording.ts).

import { cvJobs, datedBlocks, isPause, partsOf } from "../cvJobs";
import { isHeading } from "../logicalLines";
import { sectionsOf } from "../cvProfile";
import { languagesIn } from "../languageRule";
import { bare, rowNote } from "../live/rowNote";
import { NOTE_LEVEL } from "../live/rowNoteWording";
import type { LiveRow } from "../live/pipeline";
import { subjectWords, sharesWord } from "../live/words";
import { nextStep } from "../live/nextStep";
import { NEXT_STEP } from "../live/nextStepWording";
import { askedDuration } from "../live/yearsRule";
import type { ReqType } from "../verdict";
import { taskWords } from "./closeLines";
import { EDUCATION_DONE, CLOSE_NOTE } from "./closeWording";
import * as W from "./wording";

export type PlanLine = { id: string; text: string };
export type CvPlan = {
  total: number; // the CV's lines
  first: string | null; // what the result says to do before any work on the CV, in the result's own words
  moveUp: { line: PlanLine; asks: string[] }[];
  newest: PlanLine | null; // CR-147: the title of a job that is newer than one standing above it
  close: PlanLine[]; // CR-150: nothing to move as proof: job lines that use words of the ad's tasks
  clearer: { id: string; asks: string; lines: PlanLine[]; advice: "years" | "language" | null }[];
  level: { id: string; asks: string; lines: PlanLine[] }[]; // CR-150: proved, but the ad asks how well and the line does not say
  leaveOut: PlanLine[];
  dontClaim: { id: string; asks: string; type: ReqType; years: boolean; speak: boolean; lines: PlanLine[] }[];
};

const LEAVE_AT_MOST = 5;
const CLOSE_AT_MOST = 3;
const KEPT_SECTIONS = new Set(["education", "ausbildung", "languages", "sprachen"]);
const KEPT_LINE = /^(?:languages?|sprachen|sprachkenntnisse|education|ausbildung|studium)\s*:/iu;
const CONTACT = /\[(?:email|phone|link) removed\]/u;
const YEAR = /(?:19|20)\d{2}/u;

const LABEL = /^[\p{Lu}][\p{L}\p{N} &/-]{1,28}:\s/u;

const jobsOf = (lines: PlanLine[], now: Date) => cvJobs(lines, now) ?? datedBlocks(lines, now);

// CR-147: a task first under its job, or second under the top job, is seen as soon as it can be: it is not to be moved up
const seenEarly = (jobs: ReturnType<typeof jobsOf>) => new Set(jobs.flatMap((j, i) => j.duties.slice(0, i === 0 ? 2 : 1).map((l) => l.id)));

// CR-147: the newest job of a part about work, when an older one stands above it
function belowAnOlderOne(lines: PlanLine[], now: Date): PlanLine | null {
  const part = partsOf(lines);
  const jobs = (cvJobs(lines, now) ?? []).filter((j) => !isPause(j));
  for (const name of new Set(jobs.map((j) => part.get(j.dated.id)))) {
    const same = jobs.filter((j) => part.get(j.dated.id) === name);
    const newest = same.reduce((a, b) => (b.end > a.end ? b : a)); // the first of those that end last: every job above it ends earlier
    if (newest !== same[0]) return newest.lines[0];
  }
  return null;
}

// CR-146: of the lines that could be left out, longest first, only so many that every job keeps a line under it and the newest job two. A job's own title is never one of them.
function keepingJobs(free: PlanLine[], jobs: ReturnType<typeof jobsOf>): PlanLine[] {
  const titles = new Set(jobs.flatMap((j) => j.lines.filter((l) => !j.duties.includes(l)).map((l) => l.id)));
  const newest = Math.max(...jobs.map((j) => j.end));
  const duties = jobs.map((j) => j.duties.filter((l) => !LABEL.test(l.text) && !CONTACT.test(l.text) && !isHeading(l.text)).map((l) => l.id));
  const left = duties.map((ids) => ids.length);
  const out: PlanLine[] = [];
  for (const line of free) {
    if (out.length === LEAVE_AT_MOST) break;
    if (titles.has(line.id)) continue;
    const job = duties.findIndex((ids) => ids.includes(line.id));
    if (job >= 0) {
      if (left[job] <= (jobs[job].end === newest ? 2 : 1)) continue;
      left[job]--;
    }
    out.push(line);
  }
  return out;
}

// CR-147: lines about leading or teaching people, records, ordering and planning: most jobs value them, so they are not offered to leave out, whatever this ad's words are
const WIDELY_VALUED = /(?<![\p{L}])(led|trained|coached|mentored|supervised|managed|planned|showed (?:[\p{L}]+ ){0,3}(?:colleagues?|starters?|staff|trainees?|apprentices?)|taught|inducted|onboarded|eingelernt|angelernt|rota|schedules?|records?|ordered|ordering|supplies|budgets?|auszubildende\w*|azubis|eingearbeitet|geschult|schulte|leitete|geleitet|geplant|plante|bestellt|bestellte)(?![\p{L}])/iu;

const at = (line: PlanLine) => Number(line.id.slice(1));
const MUST_FIRST = { must: 0, nice: 1, task: 2 } as const;

export function cvPlan(all: LiveRow[], lines: PlanLine[], ad = "", now: Date = new Date()): CvPlan {
  const rows = all.filter((r) => r.rule !== "condition").sort((a, b) => MUST_FIRST[a.group] - MUST_FIRST[b.group]);

  const jobs = jobsOf(lines, now);
  const early = seenEarly(jobs);
  // Move up: the proof of a Met must-have that stands in the second half of the CV
  const moveUp = new Map<string, { line: PlanLine; asks: string[] }>();
  for (const r of rows) {
    if (r.group !== "must" || r.status !== "met" || r.type === "quality") continue;
    // CR-150: a bare list of names that says no level, where the ad asks how well, is listed under "Say it clearer" only
    if (rowNote(r) === NOTE_LEVEL && r.lines.every((l) => bare(l.text))) continue;
    if (r.lines.some((l) => at(l) <= lines.length / 2 || early.has(l.id))) continue; // part of the proof already stands high
    for (const line of r.lines) {
      const found = moveUp.get(line.id) ?? { line, asks: [] };
      found.asks.push(r.quote);
      moveUp.set(line.id, found);
    }
  }

  // CR-150: with no proof to move, the lines of a job that use words of what this job does (never one the ad's requirements call missing proof)
  const tasks = taskWords(ad, all.filter((r) => r.group === "task").map((r) => r.quote));
  const close = moveUp.size > 0 ? [] : jobs.flatMap((j) => j.duties).filter((l) => !isHeading(l.text) && !CONTACT.test(l.text) && sharesWord(tasks, l.text)).slice(0, CLOSE_AT_MOST);

  // a number of years and a language level are not made by rewording: the plan says so under them
  const clearer = rows
    .filter((r) => r.status === "partly" && r.type !== "quality")
    .map((r) => ({ id: r.id, asks: r.quote, lines: r.lines, advice: r.type === "language" ? ("language" as const) : r.years || askedDuration(r.quote) ? ("years" as const) : null }));
  // CR-150: and a Met whose line does not say how well, where the ad asks how well
  const level = rows.filter((r) => r.type !== "quality" && rowNote(r) === NOTE_LEVEL).map((r) => ({ id: r.id, asks: r.quote, lines: r.lines }));

  // Leave out or shorten: what no requirement of this ad needs, and what the ad's other lines do not speak of either (CR-142: "from the idea to the report")
  const yearLines = (r: LiveRow) => (r.years ? [r.years.line, ...(r.years.more ?? [])] : []);
  const needed = new Set(all.flatMap((r) => [...r.lines, ...r.hints, ...yearLines(r)].map((l) => l.id)));
  const words = [...new Set([...all.map((r) => r.quote), ad].flatMap(subjectWords))];
  const sections = sectionsOf(lines.map((l) => ({ ...l, from: [] })));
  const free = lines.filter(
    (l, i) =>
      i > 0 &&
      !needed.has(l.id) &&
      !isHeading(l.text) &&
      !YEAR.test(l.text) &&
      !CONTACT.test(l.text) &&
      !KEPT_LINE.test(l.text) &&
      !WIDELY_VALUED.test(l.text) &&
      !KEPT_SECTIONS.has(sections.get(l.id) ?? "") &&
      l.text.trim().split(/\s+/).length >= 4 &&
      !sharesWord(words, l.text),
  );
  const leaveOut = keepingJobs([...free].sort((a, b) => b.text.length - a.text.length), jobs).sort((a, b) => at(a) - at(b));

  // what is Missing, with the CV's own line beside it where there is one: the counted years, or the line that names the language
  // CR-150: a language is found by its name in either language ("Deutschkenntnisse" is "German")
  const named = (quote: string) => {
    const asked = languagesIn(quote);
    const byName = lines.filter((l) => languagesIn(l.text).some((k) => asked.includes(k)));
    return (byName.length > 0 ? byName : lines.filter((l) => sharesWord(subjectWords(quote), l.text))).slice(0, 2);
  };
  const dontClaim = rows
    .filter((r) => r.status === "missing" && r.type !== "quality")
    .map((r) => {
      const shown = r.years ? yearLines(r) : r.lines.length > 0 ? r.lines : r.type === "language" ? named(r.quote) : [];
      // a language the CV never names has no level to keep true
      return { id: r.id, asks: r.quote, type: r.type, years: r.years !== undefined, speak: r.type === "language" && shown.length === 0, lines: shown };
    });

  const step = nextStep(all);
  const first = step && (step.kind === "ask" || step.kind === "none") ? NEXT_STEP[step.kind](step.row?.quote ?? "", ...(step.more ?? []).map((r) => r.quote)) : null;

  return { total: lines.length, first, moveUp: [...moveUp.values()].sort((a, b) => at(a.line) - at(b.line)), newest: belowAnOlderOne(lines, now), close, clearer, level, leaveOut, dontClaim };
}

// the plan as plain text, for "Copy": the same words as the page
export function planText(plan: CvPlan, job: string | null): string {
  const part = (title: string, note: string | null, none: string, items: string[]) => ["", title, ...(items.length > 0 ? [...(note ? [note] : []), ...items] : [none])];
  return [
    W.PLAN_TITLE,
    ...(job ? [job] : []),
    ...(plan.first ? [plan.first] : []),
    ...part(W.MOVE_TITLE, plan.moveUp.length > 0 ? W.MOVE_NOTE : null, W.MOVE_NONE, [
      ...plan.moveUp.flatMap((m) => [`- ${W.PLAN_CV}: ${m.line.text}`, ...m.asks.map((q) => `${W.PLAN_ASKS}: ${q}`)]),
      ...(plan.newest ? [`- ${W.PLAN_CV}: ${plan.newest.text}`, W.NEWEST_NOTE] : []),
      ...(plan.close.length > 0 ? [CLOSE_NOTE, ...plan.close.map((l) => `- ${W.PLAN_CV}: ${l.text}`)] : []),
    ]),
    ...part(W.CLEARER_TITLE, W.CLEARER_NOTE, W.CLEARER_NONE, [
      ...plan.clearer.flatMap((c) => [`- ${W.PLAN_ASKS}: ${c.asks}`, ...c.lines.map((l) => `${W.PLAN_CV}: ${l.text}`), ...(c.advice ? [W.CLAIM_ADVICE[c.advice]] : [])]),
      ...plan.level.flatMap((c) => [`- ${W.PLAN_ASKS}: ${c.asks}`, ...c.lines.map((l) => `${W.PLAN_CV}: ${l.text}`)]),
    ]),
    ...part(W.LEAVE_TITLE, W.LEAVE_NOTE, W.LEAVE_NONE, plan.leaveOut.map((l) => `- ${l.text}`)),
    ...part(W.CLAIM_TITLE, W.CLAIM_NOTE, W.CLAIM_NONE, plan.dontClaim.flatMap((d) => [`- ${d.asks}`, ...d.lines.map((l) => `${W.PLAN_CV}: ${l.text}`), ...(!d.years && !d.speak && d.type === "education" ? [EDUCATION_DONE] : []), W.CLAIM_ADVICE[d.years ? "years" : d.speak ? "speak" : d.type]])),
  ].join("\n");
}
