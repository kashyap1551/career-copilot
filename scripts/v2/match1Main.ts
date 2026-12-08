import type { z } from "zod";
import { Budget, estimateInput } from "../../lib/v2/budget";
import type { Answered, ModelCallError } from "../../lib/v2/callModel";
import { candidateCall, MATCH_STEP_ENV, matchStepFrom } from "../../lib/v2/matchStep";
import { checkAdRead } from "../../lib/v2/check";
import { V2_MODELS, type V2Model } from "../../lib/v2/models";
import { DailyLimitStop, fitOutput, lastLimitSeen, Pacer, pacedCall } from "../../lib/v2/pacer";
import { instructionsHashD } from "../../lib/v2/promptsD";
import { matchPrompt } from "../../lib/v2/prompts";
import { instructionsHashB, MATCH_INSTRUCTIONS_B } from "../../lib/v2/promptsB";
import { withRescoredSection } from "../../lib/v2/rescoreReport";
import { readRequirementId, type RuleOptions } from "../../lib/v2/cantTellRule";
import { matchSchema, type AdRead, type MatchAnswer } from "../../lib/v2/schemas";
import { costOf, loadRun, savedOf, score, type ModelRun, type Saved } from "./day0Main";
import { buildResults, type ModelResult } from "./day0Report";
import { prepare, type Prepared } from "./day0Prepare";
import { failedLine } from "./failureWords";
import { rescoreSection } from "./rescoreSection";
import { typeSplit, typeSplitTable } from "./typeSplit";

// CR-48 part A: `npm run v2:match1` has TWO modes. The DEFAULT (no flag) asks the 12 matchings with the Day 0B matching prompt, unchanged (lib/v2/promptsB.ts, hash = the Day 0B hash), on the
// saved ad and CV readings of the chosen model, applies the id read and the can't-tell rule after the model (lib/v2/cantTellRule.ts), writes its answers to local-data/v2-match1/<model>/ (never
// over Day 0B's files) and its results to docs/v2/MATCH-1-RESULTS.md. It is paced and waits as Day 0B is (lib/v2/pacer.ts: up to 3 waits after a 429 that names one; a daily limit stops it cleanly).
// The PARKED mode, V2_MATCH_STEP=candidates (the evidence step of CR-47), is kept as it was, with its own folders and results files; do not run it (docs/v2/MATCH-1-PLAN.md).
//
// CR-47 part C.5: the logic of `npm run v2:match1`. Everything touched from outside is PASSED IN (as in scripts/v2/day0Main.ts); the wiring is scripts/v2/match1.ts and no test imports that.
//
// What it measures: the evidence step (lib/v2/candidates.ts, prompt lib/v2/promptsD.ts) on the 12 pairs, MATCHING ONLY. The ad readings (and the CV lines) are the saved ones of Day 0B
// (local-data/v2-day0b/<A for qwen, B for gpt-oss-120b>/): no ad and no CV is read again by the model. Qwen and gpt-oss-120b each; at most 60,000 tokens a model.
//
//   npm run v2:match1 -- --dry     checks the set and the keys, shows which pairs can run, the lines the step would show, the budget and the command, and the hash. No AI call, no
//                                  settings file read, no network.
//   the real run                   typed by the OWNER, with V2_MATCH_STEP=candidates, V2_MATCH1_GO=yes and EXPECT_INSTRUCTIONS_HASH (printed by --dry).
//   --model <id>                   one model only.
//
// A model whose ad readings are not all saved and answered (gpt-oss-120b until Day 0B is finished: the reading of ad v2-03) is left out with a plain message, and nothing is sent for it.
// Pacing: the last 60 seconds' tokens (lib/v2/pacer.ts). Parked mode: NO automatic retry; default mode: up to 3 waits after a 429 that names a wait, nothing else. In both: a call that fails is saved as failed and the same command asks again only what failed or is missing (a daily
// limit stops the run cleanly). CLAUDE.md lists the scripts that may wait after a 429: since CR-48 the default mode of this one is on the list; the parked evidence-step mode has no retry.

export const MATCH1_DIR = "local-data/v2-match1";
export const READINGS_DIR = "local-data/v2-day0b";
export const MATCH1_OUT = 3500;
export const MODEL_CAP = 60_000;
const MIN_GAP_MS = 1500;
export const GO_ENV = "V2_MATCH1_GO";
export const COMMAND = `${MATCH_STEP_ENV}=candidates ${GO_ENV}=yes EXPECT_INSTRUCTIONS_HASH=<the hash above> npm run v2:match1`; // the parked mode
export const DEFAULT_COMMAND = `${GO_ENV}=yes EXPECT_INSTRUCTIONS_HASH=<the hash above> npm run v2:match1`;
export const MATCH1_RESULTS = "docs/v2/MATCH-1-RESULTS.md";
export const DEFAULT_RULE: RuleOptions = { cantTell: true, readIds: true };
const folderOf = (modelId: string) => modelId.replace(/[^A-Za-z0-9.-]+/g, "-");

type Target = { label: "A" | "B"; model: V2Model; results: string };
const TARGETS: Target[] = [
  { label: "A", model: V2_MODELS[0], results: "docs/v2/MATCH1-QWEN-RESULTS.md" },
  { label: "B", model: V2_MODELS[1], results: "docs/v2/MATCH1-GPT-OSS-RESULTS.md" },
];

// what differs between the two modes
type Mode = {
  candidates: boolean;
  hash: () => string;
  command: string;
  folder: (t: Target) => string;
  maxWaits: number | undefined; // undefined: the pacer's rule (3)
  rule: RuleOptions | undefined;
};
const MODES: { default: Mode; candidates: Mode } = {
  default: { candidates: false, hash: instructionsHashB, command: DEFAULT_COMMAND, folder: (t) => `${MATCH1_DIR}/${folderOf(t.model.id)}`, maxWaits: undefined, rule: DEFAULT_RULE },
  candidates: { candidates: true, hash: instructionsHashD, command: COMMAND, folder: (t) => `${MATCH1_DIR}/${t.label}`, maxWaits: 0, rule: undefined },
};

export type Match1Deps = {
  args: string[];
  env: Record<string, string | undefined>;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  listModels: () => Promise<string[]>;
  call: <T>(a: { model: V2Model; system: string; prompt: string; schema: z.ZodType<T>; maxOutputTokens: number }) => Promise<Answered<T>>;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  out: (t: string) => void;
  err: (t: string) => void;
};

type PairCall = { pairId: string; system: string; prompt: string; shown: Record<string, string[]> };
type Plan = { target: Target; calls: PairCall[]; missing: { pairId: string; why: string }[] };

// the calls of one model: for each pair whose ad reading is saved and answered, the evidence step's prompt
function plan(target: Target, p: Prepared, read: (path: string) => string | null, mode: Mode): Plan {
  const readings = loadRun(target.label, p, READINGS_DIR, read);
  const calls: PairCall[] = [];
  const missing: Plan["missing"] = [];
  for (const { pair, ad, cv } of p.pairs) {
    const reading = readings.ads[ad.id]?.data as AdRead | undefined;
    if (!reading) {
      missing.push({ pairId: pair.id, why: `the saved reading of ad ${ad.id} is missing or did not answer` });
      continue;
    }
    const reqs = checkAdRead(reading, ad.text).filter((r) => r.inAd);
    calls.push({ pairId: pair.id, ...(mode.candidates ? candidateCall(reqs, cv.lines.lines) : { system: MATCH_INSTRUCTIONS_B, prompt: matchPrompt(reqs, cv.lines.lines), shown: {} }) });
  }
  return { target, calls, missing };
}

const valueOf = (args: string[], flag: string): string | null => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : null;
};

export async function match1Main(d: Match1Deps): Promise<number> {
  const wanted = valueOf(d.args, "--model");
  const targets = wanted === null ? TARGETS : TARGETS.filter((t) => t.model.id === wanted);
  if (targets.length === 0) {
    d.err(`The model "${wanted}" is not one this run knows. Nothing was sent.\n`);
    return 1;
  }
  const dry = d.args.includes("--dry");
  const { prepared, problems } = prepare(d.read);
  if (!prepared) {
    d.err(`The set or its keys are not ready:\n- ${problems.join("\n- ")}\n`);
    return 1;
  }
  const mode = matchStepFrom(d.env) === "candidates" ? MODES.candidates : MODES.default;
  const hash = mode.hash();
  const plans = targets.map((t) => plan(t, prepared, d.read, mode));
  d.out(mode.candidates
    ? `Match 1 (CR-47): the evidence step, matching only, on ${prepared.pairs.length} pairs. The ad readings are the saved ones of Day 0B; no ad and no CV is read again.\nMatching instructions hash (lib/v2/promptsD.ts): ${hash}\nBudget: at most ${MODEL_CAP} tokens for each model; each call is asked of the budget at its worst case first.\n`
    : `Match 1 (CR-48): the Day 0B matching prompt, unchanged, matching only, on ${prepared.pairs.length} pairs. The ad and CV readings are the saved ones of Day 0B; no ad and no CV is read again. The id read and the can't-tell rule are applied after the model.\nInstructions hash (lib/v2/promptsB.ts, the Day 0B hash): ${hash}\nBudget: at most ${MODEL_CAP} tokens for each model; each call is asked of the budget at its worst case first. Paced as Day 0B is: up to 3 waits after a 429 that names a wait; a daily limit stops the run cleanly.\n`);
  for (const pl of plans) {
    const shown = pl.calls.flatMap((c) => Object.values(c.shown).map((l) => l.length));
    const input = pl.calls.reduce((n, c) => n + estimateInput(c.system.length + c.prompt.length), 0);
    const requirements = pl.calls.reduce((n, c) => n + [...c.prompt.matchAll(/^R\d+:/gm)].length, 0);
    const tail = mode.candidates ? `${shown.length} requirements, ${shown.length === 0 ? 0 : (shown.reduce((a, b) => a + b, 0) / shown.length).toFixed(1)} lines shown for each on average, ${shown.filter((n) => n === 0).length} with none.` : `${requirements} requirements in all, the whole CV shown for each.`;
    d.out(`\nModel ${pl.target.label} (${pl.target.model.id}): ${pl.calls.length} of ${prepared.pairs.length} pairs can run. About ${input} input tokens in all (an estimate); the most it may write is ${pl.calls.length} x ${MATCH1_OUT}. ${tail}\n`);
    if (!mode.candidates) {
      const saved = pl.calls.filter((c) => d.read(savedFile(mode, pl.target, c.pairId)) !== null).length;
      d.out(`  Answers already saved in ${mode.folder(pl.target)}/: ${saved}; a real run asks only the other ${pl.calls.length - saved}.\n`);
    }
    for (const m of pl.missing) d.out(`  ${m.pairId}: not ready (${m.why})\n`);
    if (pl.missing.length > 0) d.out(`  A model with a pair that is not ready is left out of a real run. For gpt-oss-120b: finish Day 0B first (npm run v2:day0b -- --dry, then the real command), then type this again.\n`);
  }
  if (dry) {
    d.out(`\nDry run: no AI call, no settings file read, no network. The command for the owner (both models; add \`-- --model <id>\` for one, such as \`-- --model qwen/qwen3.8-27b\`):\n  ${mode.command.replace("<the hash above>", hash)}\n`);
    return 0;
  }
  if (d.env[GO_ENV] !== "yes") {
    d.err(`A real run needs ${GO_ENV}=yes, typed by the owner.\n`);
    return 1;
  }
  if (d.env.EXPECT_INSTRUCTIONS_HASH !== hash) {
    d.err(`EXPECT_INSTRUCTIONS_HASH does not match the matching instructions (${hash}). Nothing was sent.\n`);
    return 1;
  }
  const ready = plans.filter((pl) => pl.missing.length === 0);
  for (const pl of plans.filter((x) => x.missing.length > 0)) d.err(`Model ${pl.target.label} (${pl.target.model.id}) is left out: ${pl.missing.length} pair(s) are not ready (${pl.missing.map((m) => m.pairId).join(", ")}). Nothing is sent for it.\n`);
  if (ready.length === 0) return 1;
  d.loadEnv();
  if (!d.env.GROQ_API_KEY) {
    d.err("GROQ_API_KEY is not set. Nothing was sent.\n");
    return 1;
  }
  const listed = await d.listModels();
  const unlisted = ready.filter((pl) => !listed.includes(pl.target.model.id));
  if (unlisted.length > 0) {
    d.err(`Model ${unlisted.map((u) => u.target.label).join(" and ")} is not listed for this account. Nothing was sent.\n`);
    return 1;
  }

  const budget = new Budget(MODEL_CAP * ready.length, MODEL_CAP);
  let exit = 0;
  for (const pl of ready) {
    try {
      const stoppedBy = await runModel(pl, prepared, d, budget, mode);
      if (mode.candidates) writeResults(pl, prepared, d, budget.usedBy(pl.target.model.id), stoppedBy);
      else writeDefaultResults(prepared, d, mode, stoppedBy);
    } catch (e) {
      if (e instanceof DailyLimitStop) {
        d.err(`Stopped: the daily allowance of ${e.model} is used up. Type the same command again when it is back. Every saved answer is kept; no results file was written for it.\n`);
        exit = 2;
        continue;
      }
      throw e;
    }
  }
  return exit;
}

const savedFile = (mode: Mode, target: Target, pairId: string) => `${mode.folder(target)}/match-${pairId}.json`;

async function runModel(pl: Plan, p: Prepared, d: Match1Deps, budget: Budget, mode: Mode): Promise<string | null> {
  const { target } = pl;
  const model = target.model;
  // CR-49 part D: start with the last limit saved with this model's answers: its Day 0B readings, then the matchings of this run that are already saved; 6,000 only when none names one
  const ownSaved = pl.calls.map((c) => d.read(savedFile(mode, target, c.pairId))).filter((t): t is string => t !== null).map((t) => JSON.parse(t) as Saved);
  const pacer = new Pacer({ now: d.now, sleep: d.sleep }, lastLimitSeen([...savedOf(loadRun(target.label, p, READINGS_DIR, d.read)), ...ownSaved]));
  let lastEnd = 0;
  let wrote: number | null = null;
  const learn = (s: Saved) => {
    if (s.data !== undefined && !s.failed) wrote = Math.max(wrote ?? 0, s.usage.outputTokens);
    pacer.observe(s.limits);
  };
  for (const call of pl.calls) {
    const file = savedFile(mode, target, call.pairId);
    const kept = d.read(file);
    if (kept !== null) {
      const saved = JSON.parse(kept) as Saved;
      if (!saved.failed) {
        budget.add(model.id, saved.usage.inputTokens + saved.usage.outputTokens);
        learn(saved);
        continue;
      }
      // a failed call is asked again, and its record is kept
      let n = 1;
      while (d.read(`${mode.folder(target)}/failed/match-${call.pairId}-${n}.json`) !== null) n++;
      d.write(`${mode.folder(target)}/failed/match-${call.pairId}-${n}.json`, kept);
    }
    const inputEstimate = estimateInput(call.system.length + call.prompt.length);
    const fit = fitOutput({ what: `match ${call.pairId}`, inputEstimate, configured: MATCH1_OUT, limit: pacer.limit(), floor: wrote });
    if ("stop" in fit) return fit.stop;
    if (fit.note) d.out(`${fit.note}\n`);
    const worst = inputEstimate + fit.max;
    if (!budget.allows(model.id, worst)) return `the token cap of ${MODEL_CAP} would be passed before match ${call.pairId} (model ${target.label})`;
    if (lastEnd !== 0 && d.now() - lastEnd < MIN_GAP_MS) await d.sleep(MIN_GAP_MS - (d.now() - lastEnd));
    const outcome = await pacedCall({
      pacer,
      model: model.id,
      worst,
      call: () => d.call({ model, system: call.system, prompt: call.prompt, schema: matchSchema, maxOutputTokens: fit.max }),
      now: d.now,
      sleep: d.sleep,
      log: (line) => d.out(`${line}\n`),
      count: "requested",
      maxOut: fit.max,
      ...(mode.maxWaits === undefined ? {} : { maxWaits: mode.maxWaits }), // the parked mode: no automatic retry; the default mode: the pacer's rule, as Day 0B
    });
    const failedAs = (e: ModelCallError & { usage?: { inputTokens: number; outputTokens: number } }): Saved => ({
      usage: e.usage ?? { inputTokens: 0, outputTokens: 0 },
      seconds: 0,
      repaired: false,
      limits: {},
      failed: { status: e.status, ...(e.type ? { type: e.type } : {}), ...(e.code ? { code: e.code } : {}), ...(e.rejected !== undefined ? { rejected: e.rejected } : {}), ...(e.limitNamed ? { limitNamed: true } : {}), ...(e.retryAfterMs !== undefined ? { retryAfterMs: e.retryAfterMs } : {}), ...(e.serviceMessage ? { message: e.serviceMessage } : {}), ...(e.failureWords ? { words: e.failureWords } : {}) },
    });
    const saved: Saved & { shown?: Record<string, string[]> } = outcome.ok ? { usage: outcome.result.usage, seconds: outcome.result.seconds, repaired: outcome.result.repaired, limits: outcome.result.limits, data: outcome.result.data, shown: call.shown } : failedAs(outcome.error);
    d.write(file, `${JSON.stringify(saved)}\n`);
    if (saved.failed) d.err(failedLine(`match ${call.pairId}`, saved.failed.status, saved.failed.words)); // CR-59
    budget.add(model.id, saved.usage.inputTokens + saved.usage.outputTokens);
    lastEnd = d.now();
    learn(saved);
  }
  return null;
}

// the run as the scoring wants it: the saved readings (not asked again), and this run's matchings
export function match1Run(target: Target, p: Prepared, read: (path: string) => string | null, mode: Mode = MODES.candidates): ModelRun {
  const base = loadRun(target.label, p, READINGS_DIR, read);
  const run: ModelRun = { cvs: base.cvs, ads: base.ads, matches: {}, costs: base.costs.filter((c) => c.kind !== "match") };
  for (const { pair, ad } of p.pairs) {
    const text = base.ads[ad.id]?.data ? read(savedFile(mode, target, pair.id)) : null;
    const saved = text === null ? null : (JSON.parse(text) as Saved);
    run.matches[pair.id] = saved;
    if (saved) run.costs.push(costOf("match", pair.id, saved));
  }
  return run;
}

// how many of the lines the model cited (for a met or partly) are not among the candidates shown for that requirement
export function outsideCitations(run: ModelRun): { cited: number; outside: number } {
  let cited = 0;
  let outside = 0;
  for (const saved of Object.values(run.matches) as (((Saved & { shown?: Record<string, string[]> }) | null))[]) {
    const answer = saved?.data as MatchAnswer | undefined;
    if (!answer || !saved?.shown) continue;
    for (const r of answer.results) {
      if (r.status !== "met" && r.status !== "partly") continue;
      const allowed = saved.shown[readRequirementId(r.requirement)] ?? [];
      for (const l of new Set(r.lines)) {
        cited++;
        if (!allowed.includes(l)) outside++;
      }
    }
  }
  return { cited, outside };
}

function writeResults(pl: Plan, p: Prepared, d: Match1Deps, tokens: number, stoppedBy: string | null): void {
  const { target } = pl;
  const run = match1Run(target, p, d.read, MODES.candidates);
  const result = score(target.label, p, run, tokens);
  const intro = `Written by \`scripts/v2/match1.ts\` (CR-47 part C): the evidence step (lib/v2/candidates.ts, prompt lib/v2/promptsD.ts, hash ${instructionsHashD()}) on the 12 pairs, matching only, for ${target.model.id}. The ad readings and the CV lines are the saved ones of Day 0B and were not asked again: the CV and ad rows of the table at the end are THEIR calls and tokens, shown so that the run is complete; this run's tokens are the matchings only. The bars are scored as Day 0B was (the code of Day 0 and Day 0B, no CR-47 step); the section at the end scores the same answers with the CR-47 code steps. A fresh claim needs this run's numbers against Day 0B's for the same model.`;
  const cites = outsideCitations(run);
  const text = `${buildResults([result], { stoppedBy, title: `Match 1 results (CR-47), ${target.model.id}`, intro, models: { [target.label]: target.model.id } })}\nLines cited for a met or partly that were not among the candidates shown for that requirement: ${cites.outside} of ${cites.cited}.\n`;
  d.write(target.results, withRescoredSection(text, rescoreSection(p, run, { label: target.label, model: target.model.id }, "The same matching answers of this run, scored four ways. Written with the CR-47 steps in hand, so no step here was fitted to these answers.")));
  d.out(`\nResults written to ${target.results}. Tokens ${target.label}: ${tokens}. ${result.incomplete ? `Incomplete: ${result.failedCalls} calls failed, ${result.incomplete.notAsked} never asked; not scored. Type the same command again to finish.` : `Every bar met: ${result.bars.every((b) => b.met)}.`}${stoppedBy ? ` Stopped: ${stoppedBy}.` : ""}\n`);
}

// CR-48 part A.4: the results file of the default mode, docs/v2/MATCH-1-RESULTS.md. It is written again from the saved answers of EVERY model that has any, so a later run for the other model
// adds its section and never removes the first. A run with a failed or never-asked call is "Incomplete" and not scored (CR-46). The bars are Day 0B's (docs/v2/MATCH-1-PLAN.md); the id read
// and the can't-tell rule are applied after the model, and one line says what the same answers score without them.
function writeDefaultResults(p: Prepared, d: Match1Deps, mode: Mode, stoppedBy: string | null): void {
  const results: ModelResult[] = [];
  const models: Record<string, string> = {};
  const without: string[] = [];
  const types: string[] = [];
  for (const target of TARGETS) {
    if (!p.pairs.some(({ pair }) => d.read(savedFile(mode, target, pair.id)) !== null)) continue; // nothing of this model has been asked
    const run = match1Run(target, p, d.read, mode);
    const tokens = run.costs.filter((c) => c.kind === "match").reduce((n, c) => n + c.tokens, 0);
    const result = score(target.label, p, run, tokens, mode.rule);
    results.push(result);
    models[target.label] = target.model.id;
    if (!result.incomplete) {
      const plain = score(target.label, p, run, tokens);
      const status = (r: ModelResult) => r.bars.find((b) => b.name === "Matching: status agrees with the key")!.shown;
      const level = (r: ModelResult) => r.bars.find((b) => b.name === "Verdict: same level as the key")!.shown;
      without.push(`- ${target.model.id}: status agrees ${status(plain)}, verdict same level ${level(plain)} without the id read and the rule; with them ${status(result)} and ${level(result)}.`);
      types.push(`### ${target.model.id}`, "", ...typeSplitTable(typeSplit(p, run, mode.rule ?? DEFAULT_RULE)), "");
    }
  }
  if (results.length === 0) return;
  const intro = `Written by \`scripts/v2/match1.ts\` (CR-48, plan: docs/v2/MATCH-1-PLAN.md): the 12 matchings asked again with the Day 0B matching prompt, unchanged (hash ${instructionsHashB()}), on the saved ad and CV readings of Day 0B, which were not asked again: the CV and ad rows of the call table are THEIR calls and tokens, shown so that the run is complete; "Tokens used" is the matchings only. Scored with the Day 0B bars and keys, and with the two code steps after the model (lib/v2/cantTellRule.ts: the id read, and the can't-tell rule); both steps were written after the Day 0B answers were seen, and this is the first fresh run with them in place. A run with a failed or never-asked call is Incomplete and is not scored.`;
  let text = buildResults(results, { stoppedBy, title: "Match 1 results (CR-48)", intro, models });
  if (without.length > 0) text += `\n## The same answers without the two steps\n\n${without.join("\n")}\n`;
  if (types.length > 0) text += `\n## Split by requirement type\n\nThe key's own type of each requirement; the model's status against the key's, after the two steps. Counts, never words from an ad or a CV. A requirement the model did not find is not compared.\n\n${types.join("\n")}`;
  d.write(MATCH1_RESULTS, `${text.replace(/\n*$/, "")}\n`);
  for (const r of results) d.out(`\nResults written to ${MATCH1_RESULTS}. Tokens ${r.label} (matchings only): ${r.tokens}. ${r.incomplete ? `Incomplete: ${r.failedCalls} calls failed, ${r.incomplete.notAsked} never asked; not scored. Type the same command again to finish.` : `Every bar met: ${r.bars.every((b) => b.met)}.`}${stoppedBy ? ` Stopped: ${stoppedBy}.` : ""}\n`);
}
