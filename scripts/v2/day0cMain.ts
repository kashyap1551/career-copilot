import type { z } from "zod";
import { estimateInput } from "../../lib/v2/budget";
import type { Answered, ModelCallError } from "../../lib/v2/callModel";
import { checkAdRead } from "../../lib/v2/check";
import {
  CostCap,
  COST_CAP_USD,
  DAY0C_HASH,
  DAY0C_MODELS,
  decide,
  dollars,
  LABELS,
  microDollars,
  OPENROUTER_FALLBACK_TOKENS_A_MINUTE,
  type Candidate,
  type Day0cModel,
  type Label,
} from "../../lib/v2/day0c";
import { DailyLimitStop, fitOutput, lastLimitSeen, Pacer, pacedCall } from "../../lib/v2/pacer";
import { adPrompt, CV_INSTRUCTIONS, cvPrompt, matchPrompt } from "../../lib/v2/prompts";
import { AD_INSTRUCTIONS_B, instructionsHashB, MATCH_INSTRUCTIONS_B } from "../../lib/v2/promptsB";
import { adReadSchema, cvReadSchema, matchSchema, type AdRead } from "../../lib/v2/schemas";
import { loadRun, savedOf, score, type ModelRun, type Saved } from "./day0Main";
import { buildResults, type ModelResult } from "./day0Report";
import { failedLine } from "./failureWords";
import { prepare, type Prepared } from "./day0Prepare";

// CR-50 part D: the logic of `npm run v2:day0c`, the last model test (docs/v2/DAY0C-PLAN.md). Everything touched from outside is PASSED IN (as in scripts/v2/day0Main.ts); the wiring is
// scripts/v2/day0c.ts and no test imports that. NO AI CALL is made by anyone but the owner, who types the real command.
//
//   npm run v2:day0c -- --dry    checks the set and the keys, prints the plan (models, prices, the cost estimate in dollars, the hash and the command). No AI call, no settings file read, no network.
//   the real run                 typed by the OWNER: V2_DAY0C_GO=yes EXPECT_INSTRUCTIONS_HASH=<the hash above>. Four models, Day 0B's prompts unchanged, 27 calls each, one run.
//   npm run v2:day0c -- --decide scores the SAVED answers again and writes docs/v2/DAY0C-DECISION.md: the letters named, the dollars of each, and the decision rule applied. No call, no network.
//
// Money: a hard cap of $3 across all models, asked at each call's worst case (twice its input and output at the model's prices, for the repair) before the call. A 402 from OpenRouter stops the
// run cleanly: "Stopped: OpenRouter credits", every answer so far saved, nothing scored from a half run. Pacing: lib/v2/pacer.ts, with OpenRouter at 60,000 tokens a minute unless its answer headers
// name another limit. A call that no ZDR endpoint can serve fails; it is not asked again without the option (scripts/v2/openrouter.ts).

// CR-59 part D: the answer shapes this script sends (the gate: tests/v2/answerShapes.test.ts)
export const DAY0C_SHAPES = { cv: { name: "cvReadSchema", schema: cvReadSchema }, ad: { name: "adReadSchema", schema: adReadSchema }, match: { name: "matchSchema", schema: matchSchema } } as const;

export const DAY0C_DIR = "local-data/v2-day0c";
export const DAY0C_RESULTS = "docs/v2/DAY0C-RESULTS.md";
export const DAY0C_DECISION = "docs/v2/DAY0C-DECISION.md";
export const GO_ENV = "V2_DAY0C_GO";
export const COMMAND = `${GO_ENV}=yes EXPECT_INSTRUCTIONS_HASH=<the hash above> npm run v2:day0c`;
export const OUT = { cv: 2500, ad: 5000, match: 3500 } as const; // Day 0B's output limits
const MIN_GAP_MS = 1500;
export const STOPPED_CREDITS = "Stopped: OpenRouter credits";
const RULE = { cantTell: true, readIds: true, languageRule: true } as const;

export type Day0cDeps = {
  args: string[];
  env: Record<string, string | undefined>;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  call: <T>(a: { model: Day0cModel["model"]; system: string; prompt: string; schema: z.ZodType<T>; maxOutputTokens: number }) => Promise<Answered<T>>;
  shuffle: <T>(items: T[]) => T[];
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  out: (t: string) => void;
  err: (t: string) => void;
};

class StopRun extends Error {}

// ---- the plan and its cost -------------------------------------------------------------------------------------------------------------------------

type Calls = { kind: "cv" | "ad" | "match"; inputTokens: number }[];
// every call of one model, with the input size estimated from the instructions and the prompt. The matching prompts use the KEY's requirements (no reading exists before the run).
export function plannedCalls(p: Prepared): Calls {
  const calls: Calls = [];
  for (const cv of p.cvs) calls.push({ kind: "cv", inputTokens: estimateInput(CV_INSTRUCTIONS.length + cvPrompt(cv.lines.lines).length) });
  for (const ad of p.ads) calls.push({ kind: "ad", inputTokens: estimateInput(AD_INSTRUCTIONS_B.length + adPrompt(ad.text).length) });
  for (const { ad, cv } of p.pairs) {
    const reqs = ad.key.requirements.map((r) => ({ id: r.id.replace("r", "R"), group: r.group, type: r.type, quote: r.quote, summary: "" }));
    calls.push({ kind: "match", inputTokens: estimateInput(MATCH_INSTRUCTIONS_B.length + matchPrompt(reqs as never, cv.lines.lines).length) });
  }
  return calls;
}

export type Estimate = { name: string; calls: number; atMostMicro: number; likelyMicro: number };
// atMost: every call writes its limit, no repair. likely: every call writes `likelyOut` (what earlier saved answers of its kind wrote on average; half the limit when none is known).
export function estimateCost(p: Prepared, models: readonly Day0cModel[], likelyOut: Partial<Record<"cv" | "ad" | "match", number>> = {}): Estimate[] {
  const calls = plannedCalls(p);
  return models.map((m) => ({
    name: m.name,
    calls: calls.length,
    atMostMicro: calls.reduce((n, c) => n + microDollars(m, c.inputTokens, OUT[c.kind]), 0),
    likelyMicro: calls.reduce((n, c) => n + microDollars(m, c.inputTokens, likelyOut[c.kind] ?? Math.round(OUT[c.kind] / 2)), 0),
  }));
}

function parseBlind(text: string | null): Record<Label, string> | null {
  try {
    const v = JSON.parse(text ?? "") as Record<string, string>;
    return LABELS.every((l) => typeof v[l] === "string") ? (v as Record<Label, string>) : null;
  } catch {
    return null;
  }
}

function describePlan(p: Prepared): string {
  const lines = [`The set: ${p.ads.length} ads, ${p.cvs.length} CVs, ${p.pairs.length} pairs (the same as Day 0 and Day 0B).`, "", "| Ad | Language | Kind | Must | Nice | Task |", "|---|---|---|---|---|---|"];
  for (const a of p.ads) {
    const c = (g: string) => a.key.requirements.filter((r) => r.group === g).length;
    lines.push(`| ${a.id} | ${a.key.lang} | ${a.key.kind} | ${c("must")} | ${c("nice")} | ${c("task")} |`);
  }
  return lines.join("\n");
}

const usd = (micro: number) => dollars(micro);

export async function day0cMain(d: Day0cDeps): Promise<number> {
  const { prepared, problems } = prepare(d.read);
  if (!prepared) {
    d.err(`The set or its keys are not ready:\n- ${problems.join("\n- ")}\n`);
    return 1;
  }
  const hash = instructionsHashB();
  if (hash !== DAY0C_HASH) {
    d.err(`The prompt texts are not Day 0B's any more (hash ${hash}, the plan says ${DAY0C_HASH}). Nothing was sent.\n`);
    return 1;
  }
  if (d.args.includes("--decide")) return decideFromSaved(prepared, d);

  let blind = parseBlind(d.read(`${DAY0C_DIR}/blind.json`));
  if (!blind) {
    const order = d.shuffle([...DAY0C_MODELS]);
    blind = Object.fromEntries(LABELS.map((l, i) => [l, order[i].model.id])) as Record<Label, string>;
    d.write(`${DAY0C_DIR}/blind.json`, `${JSON.stringify(blind)}\n`);
  }
  const labelOf = new Map(LABELS.map((l) => [blind![l], l]));

  const estimates = estimateCost(prepared, DAY0C_MODELS);
  const total = (f: (e: Estimate) => number) => estimates.reduce((n, e) => n + f(e), 0);
  d.out(`${describePlan(prepared)}\n\nDay 0C: the last model test (docs/v2/DAY0C-PLAN.md). Four models, shown only as the letters A to D (the mapping is in ${DAY0C_DIR}/blind.json and is not printed), Day 0B's prompts unchanged.\nInstructions hash (the three prompt texts, Day 0B's): ${hash}\n\n`);
  d.out("| Model | Through | Dollars per million tokens, in / out (prices may change) | Calls | Estimate, likely | Estimate, at most |\n|---|---|---|---|---|---|\n");
  DAY0C_MODELS.forEach((m, i) => d.out(`| ${m.name} | ${m.via === "openrouter" ? "OpenRouter (zero data retention, no data collection)" : "Groq (free tier)"} | ${m.inPerM} / ${m.outPerM} | ${estimates[i].calls} | ${usd(estimates[i].likelyMicro)} | ${usd(estimates[i].atMostMicro)} |\n`));
  d.out(`\nCost estimate in dollars, before any call: **likely ${usd(total((e) => e.likelyMicro))}, at most ${usd(total((e) => e.atMostMicro))}** (every call writes its whole limit, no repair); prices as read by the reviewer on 2026-12-07 and they may change. Hard cap for the whole run: $${COST_CAP_USD}, asked at each call's worst case before the call. A 402 from OpenRouter stops the run cleanly.\n`);
  if (d.args.includes("--dry")) {
    d.out(`\nDry run: no AI call, no settings file read, no network. The command for the owner:\n  ${COMMAND.replace("<the hash above>", hash)}\n`);
    return 0;
  }
  if (d.env[GO_ENV] !== "yes") {
    d.err(`A real run needs ${GO_ENV}=yes, typed by the owner.\n`);
    return 1;
  }
  if (d.env.EXPECT_INSTRUCTIONS_HASH !== hash) {
    d.err("EXPECT_INSTRUCTIONS_HASH does not match the prompt texts. Nothing was sent.\n");
    return 1;
  }
  d.loadEnv();
  for (const [via, key] of [["openrouter", "OPENROUTER_API_KEY"], ["groq", "GROQ_API_KEY"]] as const) {
    if (DAY0C_MODELS.some((m) => m.via === via) && !d.env[key]) {
      d.err(`${key} is not set. Nothing was sent.\n`);
      return 1;
    }
  }

  const cap = new CostCap();
  const runs = new Map<Label, ModelRun>();
  let stoppedBy: string | null = null;
  let credits = false;
  for (const m of DAY0C_MODELS) {
    const label = labelOf.get(m.model.id)!;
    const run: ModelRun = { ads: {}, matches: {}, cvs: {}, costs: [] };
    runs.set(label, run);
    try {
      await runModel(label, m, prepared, d, cap, run);
    } catch (e) {
      if (e instanceof DailyLimitStop) {
        d.err(`Stopped: the daily allowance of ${e.model} is used up. Type the same command again when it is back. Every saved answer is kept; no results file was written.\n`);
        return 2;
      }
      if (!(e instanceof StopRun)) throw e;
      stoppedBy = e.message;
      credits = e.message === STOPPED_CREDITS;
      d.err(`${credits ? `${STOPPED_CREDITS}.` : `Stopped: ${e.message}`}\n`);
      break; // the money is the shared limit: no later model is started
    }
  }
  // the models after a stop are read from what is saved (nothing, or an earlier run's answers), so that the file shows where each stands
  const results: ModelResult[] = LABELS.map((label) => {
    const run = runs.get(label) ?? loadRun(label, prepared, DAY0C_DIR, d.read);
    const tokens = run.costs.reduce((n, c) => n + c.tokens, 0);
    return score(label, prepared, run, tokens, RULE);
  });
  const intro = `Written by \`scripts/v2/day0c.ts\` (CR-50, plan: docs/v2/DAY0C-PLAN.md): the same set, keys (as amended in CR-50) and bars as Day 0B, Day 0B's prompts unchanged (hash ${hash}), four models shown only as A to D, and after the model the id read, the can't-tell rule and the language rule (lib/v2/cantTellRule.ts, lib/v2/languageRule.ts). The mapping is in a local file and is named in docs/v2/DAY0C-DECISION.md only after this file is committed. Money spent in all: ${usd(cap.spentMicro())} of the $${COST_CAP_USD} cap. A run with a failed or never-asked call is Incomplete and is not scored.`;
  const text = `${credits ? `${STOPPED_CREDITS}.\n\n` : ""}${buildResults(results, { stoppedBy, title: "Day 0C results (CR-50)", intro })}`;
  d.write(DAY0C_RESULTS, `${text.replace(/\n*$/, "")}\n`);
  d.out(`\nResults written to ${DAY0C_RESULTS}. Spent ${usd(cap.spentMicro())}. ${results.map((r) => (r.incomplete ? `${r.label}: incomplete (${r.failedCalls} failed, ${r.incomplete.notAsked} never asked), not scored.` : `${r.label}: every bar met: ${r.bars.every((b) => b.met)}.`)).join(" ")}\n`);
  return stoppedBy ? 2 : 0;
}

// ---- one model -------------------------------------------------------------------------------------------------------------------------------------

async function runModel(label: Label, m: Day0cModel, p: Prepared, d: Day0cDeps, cap: CostCap, run: ModelRun): Promise<void> {
  const dir = `${DAY0C_DIR}/${label}`;
  const earlier = savedOf(loadRun(label, p, DAY0C_DIR, d.read));
  const pacer = new Pacer({ now: d.now, sleep: d.sleep }, m.via === "openrouter" ? (lastLimitSeen(earlier) ?? OPENROUTER_FALLBACK_TOKENS_A_MINUTE) : lastLimitSeen(earlier));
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
      d.write(`${dir}/failed/${kind}-${id}-${n}.json`, kept); // a failed call is asked again; its record is kept
    }
    const inputEstimate = estimateInput(system.length + prompt.length);
    const fit = fitOutput({ what: `${kind} ${id}`, inputEstimate, configured: OUT[kind], limit: pacer.limit(), floor: wrote[kind] ?? null });
    if ("stop" in fit) throw new StopRun(fit.stop);
    if (fit.note) d.out(`${fit.note}\n`);
    const maxOut = fit.max;
    if (!cap.allows(m, inputEstimate, maxOut)) throw new StopRun(`the $${COST_CAP_USD} cap would be passed before ${kind} ${id} (worst case ${usd(cap.worstMicro(m, inputEstimate, maxOut))}, ${usd(cap.spentMicro())} spent)`);
    if (lastEnd !== 0 && d.now() - lastEnd < MIN_GAP_MS) await d.sleep(MIN_GAP_MS - (d.now() - lastEnd));
    const outcome = await pacedCall({ pacer, model: m.model.id, worst: inputEstimate + maxOut, call: () => d.call({ model: m.model, system, prompt, schema, maxOutputTokens: maxOut }), now: d.now, sleep: d.sleep, log: (line) => d.out(`${line}\n`), count: "requested", maxOut });
    lastEnd = d.now();
    let saved: Saved;
    if (outcome.ok) saved = { usage: outcome.result.usage, seconds: outcome.result.seconds, repaired: outcome.result.repaired, limits: outcome.result.limits, data: outcome.result.data };
    else {
      const e = outcome.error as ModelCallError & { usage?: { inputTokens: number; outputTokens: number } };
      if (e.status === 402) throw new StopRun(STOPPED_CREDITS); // credits or the key's limit: nothing of this call is saved, so the same command asks it again
      saved = { usage: e.usage ?? { inputTokens: 0, outputTokens: 0 }, seconds: 0, repaired: false, limits: {}, failed: { status: e.status, ...(e.type ? { type: e.type } : {}), ...(e.code ? { code: e.code } : {}), ...(e.rejected !== undefined ? { rejected: e.rejected } : {}), ...(e.limitNamed ? { limitNamed: true } : {}), ...(e.retryAfterMs !== undefined ? { retryAfterMs: e.retryAfterMs } : {}), ...(e.serviceMessage ? { message: e.serviceMessage } : {}), ...(e.failureWords ? { words: e.failureWords } : {}) } };
    }
    d.write(file, `${JSON.stringify(saved)}\n`);
    if (saved.failed) d.err(failedLine(`${kind} ${id}`, saved.failed.status, saved.failed.words)); // CR-59
    cap.add(m, saved.usage.inputTokens, saved.usage.outputTokens);
    learn(kind, saved);
    record(kind, id, saved);
    return saved;
  }

  for (const cv of p.cvs) run.cvs[cv.id] = await step("cv", cv.id, CV_INSTRUCTIONS, cvPrompt(cv.lines.lines), DAY0C_SHAPES.cv.schema);
  for (const ad of p.ads) run.ads[ad.id] = await step("ad", ad.id, AD_INSTRUCTIONS_B, adPrompt(ad.text), DAY0C_SHAPES.ad.schema);
  for (const { pair, ad, cv } of p.pairs) {
    const read = run.ads[ad.id];
    if (!read?.data) {
      run.matches[pair.id] = null;
      continue;
    }
    const reqs = checkAdRead(read.data as AdRead, ad.text).filter((r) => r.inAd);
    run.matches[pair.id] = await step("match", pair.id, MATCH_INSTRUCTIONS_B, matchPrompt(reqs, cv.lines.lines), DAY0C_SHAPES.match.schema);
  }
}

// ---- the decision, from the saved answers only -----------------------------------------------------------------------------------------------------

function decideFromSaved(p: Prepared, d: Day0cDeps): number {
  const blind = parseBlind(d.read(`${DAY0C_DIR}/blind.json`));
  if (!blind) {
    d.err(`There is no letter mapping in ${DAY0C_DIR}/blind.json: Day 0C has not been run. Nothing was written.\n`);
    return 1;
  }
  const rows: { m: Day0cModel; label: Label; result: ModelResult; micro: number }[] = [];
  for (const label of LABELS) {
    const m = DAY0C_MODELS.find((x) => x.model.id === blind[label])!;
    const run = loadRun(label, p, DAY0C_DIR, d.read);
    const saved = savedOf(run);
    rows.push({ m, label, result: score(label, p, run, run.costs.reduce((n, c) => n + c.tokens, 0), RULE), micro: saved.reduce((n, s) => n + microDollars(m, s.usage.inputTokens, s.usage.outputTokens), 0) });
  }
  const candidates: Candidate[] = rows.map((r) => ({ name: r.m.name, label: r.label, bars: r.result.bars, costMicro: r.micro, incomplete: r.result.incomplete !== null }));
  const decision = decide(candidates);
  const out: string[] = ["# Day 0C: the letters named and the decision (CR-50)", "", "Written by `npm run v2:day0c -- --decide` from the saved answers only (no AI call, no network), after docs/v2/DAY0C-RESULTS.md was committed. The rule is the one fixed in docs/v2/DAY0C-PLAN.md before any call.", ""];
  out.push("| Letter | Model | Through | Dollars spent in the run | Status agrees | Verdict same level | Within one level | Every bar met |", "|---|---|---|---|---|---|---|---|");
  for (const r of rows) {
    if (r.result.incomplete) {
      out.push(`| ${r.label} | ${r.m.name} | ${r.m.via} | ${usd(r.micro)} | incomplete, not scored | - | - | - |`);
      continue;
    }
    const b = (name: string) => r.result.bars.find((x) => x.name === name)!;
    out.push(`| ${r.label} | ${r.m.name} | ${r.m.via} | ${usd(r.micro)} | ${b("Matching: status agrees with the key").shown} | ${b("Verdict: same level as the key").shown} | ${b("Verdict: within one level in every pair").shown} | ${r.result.bars.every((x) => x.met) ? "yes" : "no"} |`);
  }
  out.push("", "## The decision", "", decision.name ? `**${decision.name}.** ${decision.why}` : `**No model is named.** ${decision.why}`, "", `Total spent: ${usd(rows.reduce((n, r) => n + r.micro, 0))}. Prices as read by the reviewer on 2026-12-07; they may change.`, "");
  d.write(DAY0C_DECISION, out.join("\n"));
  d.out(`${decision.name ? `Named: ${decision.name}.` : "No model is named."} ${decision.why}\nWritten to ${DAY0C_DECISION}.\n`);
  return 0;
}
