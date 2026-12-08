import { checkAdRead } from "../../lib/v2/check";
import { checkMatchWithRule } from "../../lib/v2/cantTellRule";
import type { AdRead, MatchAnswer } from "../../lib/v2/schemas";
import { RESCORED_HEADING } from "../../lib/v2/rescoreReport";
import { REQ_TYPES } from "../../lib/v2/schemas";
import type { Bar } from "../../lib/v2/score";
import { score, type ModelRun } from "./day0Main";
import type { Prepared } from "./day0Prepare";

// CR-47 part B: the section "Rescored with the CR-47 rule (no new call)" of a results file: the same saved answers scored four ways (as scored; the can't-tell rule only; the id read only;
// both). Counts only: no ad or CV words. Used by scripts/v2/rescoreCr47.ts (old runs) and scripts/v2/match1Main.ts (the evidence step's run).

const SHOWN = [
  "Matching: status agrees with the key",
  "Matching: has evidence or none agrees",
  "Matching: after the check every met or partly cites a valid line",
  "Verdict: same level as the key",
  "Verdict: beats always answering the most common key level",
  "Verdict: within one level in every pair",
  "Verdict: never one with fewer than 3 judged",
];
const VARIANTS = [
  { name: "As scored (original)", rule: undefined },
  { name: "Can't-tell rule only", rule: { cantTell: true, readIds: false } },
  { name: "Id read only", rule: { cantTell: false, readIds: true } },
  { name: "Both (the CR-47 steps)", rule: { cantTell: true, readIds: true } },
] as const;

export function rescoreSection(prepared: Prepared, run: ModelRun, job: { label: "A" | "B"; model: string }, lead: string): string {
  const tokens = run.costs.reduce((n, c) => n + c.tokens, 0);
  const scored = VARIANTS.map((v) => score(job.label, prepared, run, tokens, v.rule));
  const bar = (r: (typeof scored)[number], name: string): Bar => r.bars.find((b) => b.name === name)!;
  const out = [RESCORED_HEADING, "", `Model ${job.label} (${job.model}). ${lead}`, ""];
  out.push("What the two steps are: **the can't-tell rule** (lib/v2/cantTellRule.ts): a \"can't tell\" for a tool, experience, education or language with no cited line becomes \"missing\" (reason: \"Not found on your CV.\", DRAFT); a \"can't tell\" that cites a line is kept and counted; qualities and logistics are untouched. **Id read** (the same file): the id is read from the start of the field `requirement`, because a model may answer with the whole line (\"R3: [must, tool] ...\") instead of \"R3\". The first step is the reviewer's; the second was found by the error analysis (docs/v2/MATCH-ERRORS.md).", "");
  out.push("The ad-reading bars do not change: only the matching is checked again.", "", `| Bar | ${VARIANTS.map((v) => v.name).join(" | ")} |`, `|---|${VARIANTS.map(() => "---").join("|")}|`);
  for (const name of SHOWN) out.push(`| ${name} | ${scored.map((r) => `${bar(r, name).shown}${bar(r, name).met ? "" : " (not met)"}`).join(" | ")} |`);
  const everyMet = scored.map((r) => r.bars.every((b) => b.met));
  out.push(`| Every bar met | ${everyMet.map((m) => (m ? "yes" : "no")).join(" | ")} |`, "");
  out.push("| Pair | Key level | " + VARIANTS.map((v) => v.name).join(" | ") + " |", `|---|---|${VARIANTS.map(() => "---").join("|")}|`);
  scored[0].pairs.forEach((p, i) => out.push(`| ${p.pairId} | ${p.keyLevel} | ${scored.map((r) => r.pairs[i].aiLevel).join(" | ")} |`));
  out.push("");
  // what the steps did: counts by type, for the answers that exist
  const notFound: Record<string, number> = {};
  const kept: Record<string, number> = {};
  let noResult = 0;
  let noResultAfterRead = 0;
  for (const { pair, ad, cv } of prepared.pairs) {
    const answer = run.matches[pair.id]?.data as MatchAnswer | undefined;
    const reading = run.ads[ad.id]?.data as AdRead | undefined;
    if (!answer || !reading) continue;
    const checked = checkAdRead(reading, ad.text).filter((c) => c.inAd);
    const reqs = checked.map((c) => ({ id: c.id, type: c.type }));
    noResult += checkMatchWithRule(answer, reqs, cv.lines.lines, { cantTell: false, readIds: false }).filter((r) => r.asked === "none").length;
    for (const [i, r] of checkMatchWithRule(answer, reqs, cv.lines.lines, { cantTell: true, readIds: true }).entries()) {
      if (r.asked === "none") noResultAfterRead++;
      if (r.rule === "not-found") notFound[reqs[i].type] = (notFound[reqs[i].type] ?? 0) + 1;
      if (r.rule === "cited-kept") kept[reqs[i].type] = (kept[reqs[i].type] ?? 0) + 1;
    }
  }
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
  const by = (o: Record<string, number>) => (sum(o) === 0 ? "none" : REQ_TYPES.filter((t) => o[t]).map((t) => `${t} ${o[t]}`).join(", "));
  out.push(`What the steps did to the ${prepared.pairs.length} pairs' answers: requirements with no result under their id: ${noResult} before, ${noResultAfterRead} after the id is read. Changed to "missing" by the rule: ${sum(notFound)} (${by(notFound)}). A "can't tell" that cited a line, kept and counted for the reviewer: ${sum(kept)} (${by(kept)}).`, "");
  return out.join("\n");
}

