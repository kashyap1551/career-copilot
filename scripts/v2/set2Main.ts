import type { z } from "zod";
import { estimateInput } from "../../lib/v2/budget";
import type { Answered, ModelCallError } from "../../lib/v2/callModel";
import { checkAdRead } from "../../lib/v2/check";
import { CostCap, DAY0C_MODELS, dollars, microDollars, OPENROUTER_FALLBACK_TOKENS_A_MINUTE, type Day0cModel } from "../../lib/v2/day0c";
import { DailyLimitStop, fitOutput, lastLimitSeen, Pacer, pacedCall } from "../../lib/v2/pacer";
import { adPrompt, cvPrompt } from "../../lib/v2/prompts";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F, instructionsHashF, MATCH_INSTRUCTIONS_F, matchPromptF } from "../../lib/v2/promptsF";
import { matchSchema } from "../../lib/v2/schemas";
import { adReadSchemaE, cvReadSchemaE, type AdReadE } from "../../lib/v2/schemasE";
import { SET2_CAP_USD, SET2_DIR, SET2_GO_ENV, SET2_HASH, SET2_MODEL_NAME, SET2_RESULTS } from "../../lib/v2/set2";
import { loadRun, savedOf, score, type ModelRun, type Saved } from "./day0Main";
import { buildResults, type ModelResult } from "./day0Report";
import type { Prepared } from "./day0Prepare";
import { prepareSet2 } from "./set2Prepare";

// CR-52 part E: the logic of `npm run v2:set2`, the next test set (docs/v2/SET-2-PLAN.md). Built like Day 0C's (scripts/v2/day0cMain.ts); everything touched from outside is PASSED IN, the wiring is
// scripts/v2/set2.ts and no test imports that. NO AI CALL is made by anyone but the owner, who types the real command.
//
//   npm run v2:set2 -- --dry     checks the set and the keys, prints the plan, the cost estimate in dollars, the prompts' hash and the command. No AI call, no settings file read, no network.
//   the real run                 typed by the OWNER: V2_SET2_GO=yes EXPECT_INSTRUCTIONS_HASH=<the hash above>. One model (B, Claude Sonnet 5.5 through OpenRouter, zero data retention), the prompts of
//                                lib/v2/promptsF.ts, one call for each CV, each ad and each pair; one run.
//   npm run v2:set2 -- --score   scores the SAVED answers again and writes the results file. No call, no network.
//
// Money: a hard cap of $3, asked at each call's worst case (twice its input and output at the model's prices, for the repair) before the call. A 402 from OpenRouter stops the run cleanly.
// Pacing: lib/v2/pacer.ts. This script NEVER asks a call again by itself: after a 429 it stops that call (saved as failed) and the owner types the same command again, which asks only what is missing
// or failed (CLAUDE.md: a stopped real AI call is never retried automatically; this script is not on the list of exceptions). A daily limit stops the run cleanly.
// After the model: the id read, the can't-tell rule, the language rule and the LOGISTICS rule (lib/v2/logisticsRule.ts), from the facts of the model's own two readings.

export const COMMAND = `${SET2_GO_ENV}=yes EXPECT_INSTRUCTIONS_HASH=<the hash above> npm run v2:set2`;
export const OUT = { cv: 2500, ad: 5000, match: 3500 } as const; // Day 0C's output limits
export const LIKELY_OUT = { cv: 1300, ad: 1900, match: 1700 } as const; // what B wrote in Day 0C (1,089; 1,632; 1,807) with a little added for the new fields: only an estimate
const MIN_GAP_MS = 1500;
export const STOPPED_CREDITS = "Stopped: OpenRouter credits";
const RULE = { cantTell: true, readIds: true, languageRule: true, logisticsRule: true, qualityRule: true } as const; // CR-53: qualities are decided by code too
const LABEL = "B" as const;

export type Set2Deps = {
  args: string[];
  env: Record<string, string | undefined>;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  call: <T>(a: { model: Day0cModel["model"]; system: string; prompt: string; schema: z.ZodType<T>; maxOutputTokens: number }) => Promise<Answered<T>>;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  out: (t: string) => void;
  err: (t: string) => void;
  capUsd?: number; // tests only
};

class StopRun extends Error {}
const usd = (micro: number) => dollars(micro);
export const model = (): Day0cModel => DAY0C_MODELS.find((m) => m.name === SET2_MODEL_NAME)!;

// ---- the plan and its cost -------------------------------------------------------------------------------------------------------------------------

type Calls = { kind: "cv" | "ad" | "match"; inputTokens: number }[];
// every call of the run, with the input size estimated from the instructions and the prompt. The matching prompts use the KEY's requirements (no reading exists before the run); logistics are not shown to the model.
export function plannedCalls(p: Prepared): Calls {
  const calls: Calls = [];
  for (const cv of p.cvs) calls.push({ kind: "cv", inputTokens: estimateInput(CV_INSTRUCTIONS_F.length + cvPrompt(cv.lines.lines).length) });
  for (const ad of p.ads) calls.push({ kind: "ad", inputTokens: estimateInput(AD_INSTRUCTIONS_F.length + adPrompt(ad.text).length) });
  for (const { ad, cv } of p.pairs) {
    const reqs = ad.key.requirements.map((r) => ({ id: r.id.replace("r", "R"), group: r.group, type: r.type, quote: r.quote }));
    calls.push({ kind: "match", inputTokens: estimateInput(MATCH_INSTRUCTIONS_F.length + matchPromptF(reqs, cv.lines.lines).length) });
  }
  return calls;
}

export function estimateCost(p: Prepared, m: Day0cModel = model()): { calls: number; atMostMicro: number; likelyMicro: number } {
  const calls = plannedCalls(p);
  return {
    calls: calls.length,
    atMostMicro: calls.reduce((n, c) => n + microDollars(m, c.inputTokens, OUT[c.kind]), 0),
    likelyMicro: calls.reduce((n, c) => n + microDollars(m, c.inputTokens, LIKELY_OUT[c.kind]), 0),
  };
}

function describePlan(p: Prepared, countries: Record<string, string>, roles: Record<string, string>): string {
  const byCountry = new Map<string, number>();
  for (const a of p.ads) byCountry.set(countries[a.id], (byCountry.get(countries[a.id]) ?? 0) + 1);
  const lines = [
    `The set: ${p.ads.length} ads, ${p.cvs.length} CVs, ${p.pairs.length} pairs. Ads by country: ${[...byCountry.entries()].sort().map(([c, n]) => `${c} ${n}`).join(", ")}. CVs: ${p.cvs.map((c) => `${c.id} (${roles[c.id]})`).join(", ")}.`,
    "",
    "| Ad | Country | Language | Kind | Must | Nice | Task | Logistics rows |",
    "|---|---|---|---|---|---|---|---|",
  ];
  for (const a of p.ads) {
    const c = (g: string) => a.key.requirements.filter((r) => r.group === g).length;
    lines.push(`| ${a.id} | ${countries[a.id]} | ${a.key.lang} | ${a.key.kind} | ${c("must")} | ${c("nice")} | ${c("task")} | ${a.key.requirements.filter((r) => r.type === "logistics").length} |`);
  }
  return lines.join("\n");
}

// ---- the run ---------------------------------------------------------------------------------------------------------------------------------------

export async function set2Main(d: Set2Deps): Promise<number> {
  const { prepared, problems, manifest } = prepareSet2(d.read);
  if (!prepared || !manifest) {
    if (d.args.includes("--dry")) d.out(`Instructions hash (the three prompt texts): ${instructionsHashF()}. Model: ${SET2_MODEL_NAME} through OpenRouter. Hard cap for the whole run: $${d.capUsd ?? SET2_CAP_USD}. The plan, the estimate and the command need the set first.\n`);
    d.err(`The set or its keys are not ready:\n- ${problems.join("\n- ")}\n`);
    return 1;
  }
  const hash = instructionsHashF();
  if (hash !== SET2_HASH) {
    d.err(`The prompt texts are not the plan's any more (hash ${hash}, the plan says ${SET2_HASH}). Nothing was sent.\n`);
    return 1;
  }
  const m = model();
  const countries = Object.fromEntries(manifest.ads.map((a) => [a.id, a.country]));
  const roles = Object.fromEntries(manifest.cvs.map((c) => [c.id, c.role]));
  if (d.args.includes("--score")) return writeResults(prepared, loadRun(LABEL, prepared, SET2_DIR, d.read), d, null, null);

  const est = estimateCost(prepared);
  const capUsd = d.capUsd ?? SET2_CAP_USD;
  d.out(`${describePlan(prepared, countries, roles)}\n\nSET-2 (docs/v2/SET-2-PLAN.md): one model, ${m.name} through OpenRouter (zero data retention, no data collection), the prompts of lib/v2/promptsF.ts, the bars of Day 0C unchanged.\nInstructions hash (the three prompt texts): ${hash}\n\n`);
  d.out(`Calls: ${est.calls} (${prepared.cvs.length} CV readings, ${prepared.ads.length} ad readings, ${prepared.pairs.length} matchings).\nCost estimate in dollars, before any call: **likely ${usd(est.likelyMicro)}, at most ${usd(est.atMostMicro)}** (at most: every call writes its whole limit, no repair); prices ${m.inPerM} / ${m.outPerM} dollars per million tokens, in / out, as read by the reviewer on 2026-12-07 (prices may change). Hard cap for the whole run: $${capUsd}, asked at each call's worst case before the call. A 402 from OpenRouter stops the run cleanly.\n`);
  if (d.args.includes("--dry")) {
    d.out(`\nDry run: no AI call, no settings file read, no network. The command for the owner:\n  ${COMMAND.replace("<the hash above>", hash)}\n`);
    return 0;
  }
  if (d.env[SET2_GO_ENV] !== "yes") {
    d.err(`A real run needs ${SET2_GO_ENV}=yes, typed by the owner.\n`);
    return 1;
  }
  if (d.env.EXPECT_INSTRUCTIONS_HASH !== hash) {
    d.err("EXPECT_INSTRUCTIONS_HASH does not match the prompt texts. Nothing was sent.\n");
    return 1;
  }
  d.loadEnv();
  if (!d.env.OPENROUTER_API_KEY) {
    d.err("OPENROUTER_API_KEY is not set. Nothing was sent.\n");
    return 1;
  }

  const cap = new CostCap(capUsd * 1_000_000);
  const run: ModelRun = { ads: {}, matches: {}, cvs: {}, costs: [] };
  let stoppedBy: string | null = null;
  try {
    await runModel(m, prepared, d, cap, run);
  } catch (e) {
    if (e instanceof DailyLimitStop) {
      d.err(`Stopped: the daily allowance of ${e.model} is used up. Type the same command again when it is back. Every saved answer is kept; no results file was written.\n`);
      return 2;
    }
    if (!(e instanceof StopRun)) throw e;
    stoppedBy = e.message;
    d.err(`${e.message === STOPPED_CREDITS ? `${STOPPED_CREDITS}.` : `Stopped: ${e.message}`}\n`);
  }
  return writeResults(prepared, run, d, stoppedBy, cap);
}

function writeResults(p: Prepared, run: ModelRun, d: Set2Deps, stoppedBy: string | null, cap: CostCap | null): number {
  const tokens = run.costs.reduce((n, c) => n + c.tokens, 0);
  const scored = score(LABEL, p, run, tokens, RULE);
  // no word of a real ad or CV goes into a committed file: the worst errors are named by kind and pair only (the saved answers are local)
  const result: ModelResult = { ...scored, worst: scored.worst.map((w) => ({ kind: w.kind, pair: w.pair, text: "(not copied here: the text is in the local answers)" })) };
  const spent = cap ? ` Money spent: ${usd(cap.spentMicro())} of the $${d.capUsd ?? SET2_CAP_USD} cap.` : "";
  const intro = `Written by \`scripts/v2/set2.ts\` (CR-52, plan: docs/v2/SET-2-PLAN.md): the set and keys of docs/v2/SET-2-PLAN.md, written by the reviewer before any model answer was seen, Day 0C's bars unchanged, the prompts of hash ${instructionsHashF()}, one model (shown as B). After the model: the id read, the can't-tell rule, the language rule and the logistics rule (lib/v2/logisticsRule.ts, from the facts of the model's own readings).${spent} A run with a failed or never-asked call is Incomplete and is not scored. Rows are named by pair and requirement id; no word of an ad or a CV is copied here.`;
  const text = `${stoppedBy === STOPPED_CREDITS ? `${STOPPED_CREDITS}.\n\n` : ""}${buildResults([result], { stoppedBy, title: "SET-2 results (CR-52)", intro })}`;
  d.write(SET2_RESULTS, `${text.replace(/\n*$/, "")}\n`);
  d.out(`\nResults written to ${SET2_RESULTS}.${spent} ${result.incomplete ? `Incomplete (${result.failedCalls} failed, ${result.incomplete.notAsked} never asked), not scored.` : `Every bar met: ${result.bars.every((b) => b.met)}.`}\n`);
  return stoppedBy || result.incomplete ? 2 : 0;
}

async function runModel(m: Day0cModel, p: Prepared, d: Set2Deps, cap: CostCap, run: ModelRun): Promise<void> {
  const dir = `${SET2_DIR}/${LABEL}`;
  const earlier = savedOf(loadRun(LABEL, p, SET2_DIR, d.read));
  const pacer = new Pacer({ now: d.now, sleep: d.sleep }, lastLimitSeen(earlier) ?? OPENROUTER_FALLBACK_TOKENS_A_MINUTE);
  let lastEnd = 0;
  const wrote: Partial<Record<"cv" | "ad" | "match", number>> = {};
  const learn = (kind: "cv" | "ad" | "match", s: Saved) => {
    if (s.data !== undefined && !s.failed) wrote[kind] = Math.max(wrote[kind] ?? 0, s.usage.outputTokens);
    pacer.observe(s.limits);
  };
  const record = (kind: "cv" | "ad" | "match", id: string, s: Saved) => {
    run.costs.push({ kind, id, tokens: s.usage.inputTokens + s.usage.outputTokens, seconds: s.seconds, repaired: s.repaired, failed: s.failed !== undefined, ...(s.failed ? { why: `status ${s.failed.status ?? "none"}${s.failed.type ? `, type ${s.failed.type}` : ""}${s.failed.code ? `, code ${s.failed.code}` : ""}` } : {}) });
  };
  async function step<T>(kind: "cv" | "ad" | "match", id: string, system: string, prompt: string, schema: z.ZodType<T>): Promise<Saved | null> {
    const file = `${dir}/${kind}-${id}.json`;
    const kept = d.read(file);
    if (kept !== null) {
      const saved = JSON.parse(kept) as Saved;
      if (!saved.failed) {
        cap.add(m, saved.usage.inputTokens, saved.usage.outputTokens);
        learn(kind, saved);
        record(kind, id, saved);
        return saved;
      }
      let n = 1;
      while (d.read(`${dir}/failed/${kind}-${id}-${n}.json`) !== null) n++;
      d.write(`${dir}/failed/${kind}-${id}-${n}.json`, kept); // a failed call is asked again by the next typed command; its record is kept
    }
    const inputEstimate = estimateInput(system.length + prompt.length);
    const fit = fitOutput({ what: `${kind} ${id}`, inputEstimate, configured: OUT[kind], limit: pacer.limit(), floor: wrote[kind] ?? null });
    if ("stop" in fit) throw new StopRun(fit.stop);
    if (fit.note) d.out(`${fit.note}\n`);
    const maxOut = fit.max;
    if (!cap.allows(m, inputEstimate, maxOut)) throw new StopRun(`the $${d.capUsd ?? SET2_CAP_USD} cap would be passed before ${kind} ${id} (worst case ${usd(cap.worstMicro(m, inputEstimate, maxOut))}, ${usd(cap.spentMicro())} spent)`);
    if (lastEnd !== 0 && d.now() - lastEnd < MIN_GAP_MS) await d.sleep(MIN_GAP_MS - (d.now() - lastEnd));
    // maxWaits 0: the pacing stays, but a refused call is NOT asked again by this script (CLAUDE.md); it is saved as failed and the owner types the command again
    const outcome = await pacedCall({ pacer, model: m.model.id, worst: inputEstimate + maxOut, call: () => d.call({ model: m.model, system, prompt, schema, maxOutputTokens: maxOut }), now: d.now, sleep: d.sleep, log: (line) => d.out(`${line}\n`), count: "requested", maxOut, maxWaits: 0 });
    lastEnd = d.now();
    let saved: Saved;
    if (outcome.ok) saved = { usage: outcome.result.usage, seconds: outcome.result.seconds, repaired: outcome.result.repaired, limits: outcome.result.limits, data: outcome.result.data };
    else {
      const e = outcome.error as ModelCallError & { usage?: { inputTokens: number; outputTokens: number } };
      if (e.status === 402) throw new StopRun(STOPPED_CREDITS); // credits or the key's limit: nothing of this call is saved, so the same command asks it again
      saved = { usage: e.usage ?? { inputTokens: 0, outputTokens: 0 }, seconds: 0, repaired: false, limits: {}, failed: { status: e.status, ...(e.type ? { type: e.type } : {}), ...(e.code ? { code: e.code } : {}), ...(e.rejected !== undefined ? { rejected: e.rejected } : {}), ...(e.limitNamed ? { limitNamed: true } : {}), ...(e.retryAfterMs !== undefined ? { retryAfterMs: e.retryAfterMs } : {}), ...(e.serviceMessage ? { message: e.serviceMessage } : {}) } };
    }
    d.write(file, `${JSON.stringify(saved)}\n`);
    cap.add(m, saved.usage.inputTokens, saved.usage.outputTokens);
    learn(kind, saved);
    record(kind, id, saved);
    return saved;
  }

  for (const cv of p.cvs) run.cvs[cv.id] = await step("cv", cv.id, CV_INSTRUCTIONS_F, cvPrompt(cv.lines.lines), cvReadSchemaE);
  for (const ad of p.ads) run.ads[ad.id] = await step("ad", ad.id, AD_INSTRUCTIONS_F, adPrompt(ad.text), adReadSchemaE);
  for (const { pair, ad, cv } of p.pairs) {
    const read = run.ads[ad.id];
    if (!read?.data) {
      run.matches[pair.id] = null;
      continue;
    }
    const reqs = checkAdRead(read.data as AdReadE, ad.text).filter((r) => r.inAd);
    run.matches[pair.id] = await step("match", pair.id, MATCH_INSTRUCTIONS_F, matchPromptF(reqs, cv.lines.lines), matchSchema);
  }
}
