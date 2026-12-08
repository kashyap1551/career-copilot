import type { Label } from "../../lib/v2/day0c";
import { baseline, levelTable, type Bar, type PairScore, type AdScore } from "../../lib/v2/score";
import { LEVELS } from "../../lib/v2/verdict";

// CR-44 part F: the results file. Models appear ONLY as "A" and "B". Pure: the run hands in the numbers. The worst errors quote our own outputs, short: the
// AI's own quote and, for a refused citation, the one cited CV line; never a full ad and never more of a CV than the line in question.

export type WorstError = { kind: string; pair: string; text: string };
export type CallCost = { kind: "cv" | "cvfacts" | "ad" | "match"; id: string; tokens: number; seconds: number; repaired: boolean; failed: boolean; why?: string; message?: string };
// CR-46 part A: a run in which any call failed (or was never asked) is not scored. A pair whose CV reading, ad reading or matching did not answer is "not run": never a verdict.
export type Incomplete = { failed: number; asked: number; notAsked: number; calls: { call: string; why: string; message?: string }[]; notRun: { pair: string; why: string }[] };
export type ModelResult = {
  label: Label; // "A" and "B" in Day 0 and Day 0B; "A" to "D" in Day 0C (CR-50)
  bars: Bar[];
  ads: AdScore[];
  pairs: PairScore[];
  splits: { name: string; bars: Bar[] }[];
  costs: CallCost[];
  tokens: number;
  worst: WorstError[];
  failedCalls: number;
  incomplete: Incomplete | null;
};

const short = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n - 1)}…` : s).replace(/\s+/g, " ");

export function buildResults(models: ModelResult[], context: { stoppedBy: string | null; title?: string; intro?: string; models?: Record<string, string> }): string {
  const out: string[] = [`# ${context.title ?? "Day 0 results (CR-44)"}`, "", context.intro ?? "Written by `scripts/v2/day0.ts`. The two models are shown only as A and B (docs/v2/DAY0-PLAN.md); the mapping is in a local file and is named below only after this file is committed.", ""];
  if (context.stoppedBy) out.push(`**The run stopped early: ${context.stoppedBy}.** Scores below count what was not answered as not found.`, "");
  for (const m of models) {
    if (m.incomplete) {
      const i = m.incomplete;
      out.push(`## Model ${m.label}${context.models?.[m.label] ? ` (${context.models[m.label]})` : ""}`, "", `Tokens used: ${m.tokens}. Failed calls: ${m.failedCalls}.`, "");
      out.push(i.failed > 0 ? `**Incomplete: ${i.failed} of ${i.asked} calls failed. Not scored.**` : `**Incomplete: the run stopped before ${i.notAsked} calls were asked. Not scored.**`, "");
      if (i.failed > 0 && i.notAsked > 0) out.push(`${i.notAsked} more calls were never asked (a matching is asked only when its ad was read).`, "");
      out.push("No bars, no verdicts and no splits are shown: a run with calls missing says nothing about the model. The same command asks only what failed or is missing and keeps every answer.", "");
      if (i.calls.length > 0) {
        out.push("### Calls that failed", "", "| Call | What the service answered |", "|---|---|");
        for (const c of i.calls) out.push(`| ${c.call} | ${c.why}${c.message ? `; its words: «${c.message.replace(/\|/g, "/")}»` : ""} |`);
        out.push("");
      }
      out.push("### Pairs", "", "| Pair | Ran |", "|---|---|");
      for (const p of m.pairs) out.push(`| ${p.pairId} | ${i.notRun.some((n) => n.pair === p.pairId) ? `not run (${i.notRun.find((n) => n.pair === p.pairId)!.why})` : "yes"} |`);
      out.push("", "### Tokens and seconds, call by call", "", "| Call | Tokens | Seconds | Repaired | Failed |", "|---|---|---|---|---|");
      for (const c of m.costs) out.push(`| ${c.kind} ${c.id} | ${c.tokens} | ${c.seconds} | ${c.repaired ? "yes" : ""} | ${c.failed ? (c.why ?? "yes") : ""} |`);
      out.push("");
      continue;
    }
    out.push(`## Model ${m.label}${context.models?.[m.label] ? ` (${context.models[m.label]})` : ""}`, "", `Tokens used: ${m.tokens}. Failed calls: ${m.failedCalls}.`, "", "### The bars", "", "| Bar | Result | Target | Met |", "|---|---|---|---|");
    for (const b of m.bars) out.push(`| ${b.name} | ${b.shown} | ${b.target} | ${b.met ? "yes" : "NO"} |`);
    out.push("", `Every bar met: **${m.bars.every((b) => b.met) ? "yes" : "no"}**.`, "");
    for (const s of m.splits) {
      out.push(`### Split: ${s.name}`, "", "| Bar | Result |", "|---|---|");
      for (const b of s.bars.filter((x) => !x.name.startsWith("Budget"))) out.push(`| ${b.name} | ${b.shown} |`);
      out.push("");
    }
    out.push("### Verdicts, pair by pair", "", "| Pair | Ad | Key | Model | Distance |", "|---|---|---|---|---|");
    for (const p of m.pairs) out.push(`| ${p.pairId} | ${p.adId} | ${p.keyLevel} | ${p.aiLevel} | ${p.distance} |`);
    out.push("", "### Key level against model level", "", `| Key \\ model | ${LEVELS.join(" | ")} |`, `|---|${LEVELS.map(() => "---").join("|")}|`);
    for (const row of levelTable(m.pairs)) out.push(`| ${row.key} | ${LEVELS.map((l) => row.counts[l]).join(" | ")} |`);
    const base = baseline(m.pairs);
    if (base.level) out.push("", `Always answering ${base.level} would be right in ${base.same} of ${base.of} pairs (${((100 * base.same) / base.of).toFixed(1)}%).`);
    out.push("", "### Tokens and seconds, call by call", "", "| Call | Tokens | Seconds | Repaired | Failed |", "|---|---|---|---|---|");
    for (const c of m.costs) out.push(`| ${c.kind} ${c.id} | ${c.tokens} | ${c.seconds} | ${c.repaired ? "yes" : ""} | ${c.failed ? (c.why ?? "yes") : ""} |`);
    out.push("", "### The three worst errors", "");
    if (m.worst.length === 0) out.push("None found.");
    m.worst.forEach((w, i) => out.push(`${i + 1}. ${w.kind}, pair ${w.pair}: ${short(w.text, 400)}`));
    out.push("");
  }
  return out.join("\n");
}

export const tidy = short;
