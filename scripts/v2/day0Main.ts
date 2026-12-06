import type { z } from "zod";
import { waitForTokens } from "../../lib/engine/evalCvRun";
import { Budget, estimateInput, MODEL_CAP, TOTAL_CAP } from "../../lib/v2/budget";
import type { Answered, ModelCallError } from "../../lib/v2/callModel";
import { checkAdRead, checkMatch, type CheckedRequirement, type CheckedResult } from "../../lib/v2/check";
import { V2_MODELS, type V2Model } from "../../lib/v2/models";
import { AD_INSTRUCTIONS, adPrompt, CV_INSTRUCTIONS, cvPrompt, instructionsHash, MATCH_INSTRUCTIONS, matchPrompt } from "../../lib/v2/prompts";
import { adReadSchema, cvReadSchema, matchSchema, type AdRead, type MatchAnswer } from "../../lib/v2/schemas";
import { bars, mapKeyToRead, scoreAd, scorePair, type AdScore, type PairScore } from "../../lib/v2/score";
import { prepare, type Prepared } from "./day0Prepare";
import { buildResults, tidy, type CallCost, type ModelResult, type WorstError } from "./day0Report";

// CR-44 part E and F: the logic of `npm run v2:day0`. Everything touched from outside is PASSED IN (as in scripts/evalPackMain.ts); the real wiring is in
// scripts/v2/day0.ts and no test imports that.
//
//   npm run v2:day0 -- --dry     checks the set and the keys, prints the plan, the budget and the command; makes the blind mapping file if it is not there.
//                                No AI call, no settings file read, no network.
//   the real run                 typed by the OWNER: needs V2_DAY0_GO=yes and EXPECT_INSTRUCTIONS_HASH (printed by --dry) which must match the texts.
//
// One run: A and B in turn, 27 calls each (3 CV readings, 12 ad readings, 12 matchings). Before every call it asks the budget (320,000 in all, 170,000 for each
// model, at the call's worst case) and stops if the call could pass either. Paced by Groq's rate-limit headers; after a 429 that names a wait, that wait and one
// more try (CLAUDE.md, CR-44); no other retry except the one repair of an invalid answer inside lib/v2/callModel.ts. Raw answers go to local-data/v2-day0/
// (ignored by git) under the labels A and B, so a call that was already answered is not asked again if the run is typed again after a stop.

export const DIR = "local-data/v2-day0";
export const RESULTS = "docs/v2/DAY0-RESULTS.md";
export const OUT = { cv: 2500, ad: 3500, match: 3000 } as const;
const MIN_GAP_MS = 1500;
const FREE_TOKENS_A_MINUTE = 8000;

export type Day0Deps = {
  args: string[];
  env: Record<string, string | undefined>;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  listModels: () => Promise<string[]>;
  call: <T>(a: { model: V2Model; system: string; prompt: string; schema: z.ZodType<T>; maxOutputTokens: number }) => Promise<Answered<T>>;
  coin: () => boolean;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  out: (t: string) => void;
  err: (t: string) => void;
};

type Saved = { usage: { inputTokens: number; outputTokens: number }; seconds: number; repaired: boolean; limits: Record<string, string>; data?: unknown; failed?: { status: number | undefined } };
class StopRun extends Error {}

export const COMMAND = "V2_DAY0_GO=yes EXPECT_INSTRUCTIONS_HASH=<the hash above> npm run v2:day0";

function describe(p: Prepared): string {
  const lines = ["The set: " + p.ads.length + " ads, " + p.cvs.length + " CVs, " + p.pairs.length + " pairs.", "", "| Ad | Language | Kind | Must | Nice | Task |", "|---|---|---|---|---|---|"];
  for (const a of p.ads) {
    const c = (g: string) => a.key.requirements.filter((r) => r.group === g).length;
    lines.push(`| ${a.id} | ${a.key.lang} | ${a.key.kind} | ${c("must")} | ${c("nice")} | ${c("task")} |`);
  }
  lines.push("", "| Pair | CV x ad |", "|---|---|", ...p.pairs.map((x) => `| ${x.pair.id} | ${x.pair.cv} x ${x.pair.ad} |`));
  return lines.join("\n");
}

export async function day0Main(d: Day0Deps): Promise<number> {
  const dry = d.args.includes("--dry");
  const { prepared, problems } = prepare(d.read);
  if (!prepared) {
    d.err(`The set or its keys are not ready:\n- ${problems.join("\n- ")}\n`);
    return 1;
  }
  const hash = instructionsHash();
  d.out(`${describe(prepared)}\n\nInstructions hash (the three prompt texts): ${hash}\nBudget: at most ${TOTAL_CAP} tokens in all and ${MODEL_CAP} for each model; each call is asked of the budget at its worst case first.\nModels: two, shown only as A and B.\n`);
  let blind = parseBlind(d.read(`${DIR}/blind.json`));
  if (!blind) {
    const [first, second] = V2_MODELS;
    blind = d.coin() ? { A: first.id, B: second.id } : { A: second.id, B: first.id };
    d.write(`${DIR}/blind.json`, `${JSON.stringify(blind)}\n`);
  }
  d.out(`The blind mapping is in ${DIR}/blind.json (not printed here).\n`);
  if (dry) {
    d.out(`\nDry run: no AI call, no settings file read, no network. The command for the owner:\n  ${COMMAND.replace("<the hash above>", hash)}\n`);
    return 0;
  }
  if (d.env.V2_DAY0_GO !== "yes") {
    d.err("A real run needs V2_DAY0_GO=yes, typed by the owner.\n");
    return 1;
  }
  if (d.env.EXPECT_INSTRUCTIONS_HASH !== hash) {
    d.err("EXPECT_INSTRUCTIONS_HASH does not match the prompt texts. Nothing was sent.\n");
    return 1;
  }
  d.loadEnv();
  if (!d.env.GROQ_API_KEY) {
    d.err("GROQ_API_KEY is not set. Nothing was sent.\n");
    return 1;
  }
  const listed = await d.listModels();
  const unlisted = (["A", "B"] as const).filter((l) => !listed.includes(blind[l]));
  if (unlisted.length > 0) {
    d.err(`Model ${unlisted.join(" and ")} is not listed for this account. Nothing was sent.\n`);
    return 1;
  }

  const budget = new Budget();
  const runs: Record<"A" | "B", ModelRun> = { A: emptyRun(), B: emptyRun() };
  let stoppedBy: string | null = null;
  for (const label of ["A", "B"] as const) {
    const model = V2_MODELS.find((m) => m.id === blind[label])!;
    try {
      await runModel(label, model, prepared, d, budget, runs[label]);
    } catch (e) {
      if (!(e instanceof StopRun)) throw e;
      stoppedBy = stoppedBy ? `${stoppedBy}; ${e.message}` : e.message;
      d.err(`Stopped: ${e.message}\n`);
    }
  }
  const results = (["A", "B"] as const).map((label) => score(label, prepared, runs[label], budget.usedBy(blind[label])));
  d.write(RESULTS, buildResults(results, { stoppedBy }));
  d.out(`\nResults written to ${RESULTS}. Tokens: A ${results[0].tokens}, B ${results[1].tokens}. Every bar met: A ${results[0].bars.every((b) => b.met)}, B ${results[1].bars.every((b) => b.met)}.\n`);
  return 0;
}

// ---- one model ----------------------------------------------------------------------------------------------------------------------------------------

type ModelRun = { ads: Record<string, Saved | null>; matches: Record<string, Saved | null>; cvs: Record<string, Saved | null>; costs: CallCost[] };
const emptyRun = (): ModelRun => ({ ads: {}, matches: {}, cvs: {}, costs: [] });

function parseBlind(text: string | null): { A: string; B: string } | null {
  try {
    const v = JSON.parse(text ?? "") as { A?: string; B?: string };
    return v.A && v.B ? { A: v.A, B: v.B } : null;
  } catch {
    return null;
  }
}

async function runModel(label: "A" | "B", model: V2Model, p: Prepared, d: Day0Deps, budget: Budget, run: ModelRun): Promise<void> {
  let lastEnd = 0;
  let lastLimits: Record<string, string> = {};
  let lastUsed = 0;
  const pace = async (worst: number) => {
    if (lastEnd === 0) return;
    const need = lastLimits["x-ratelimit-remaining-tokens"] !== undefined ? waitForTokens(lastLimits, worst, 0) : Math.ceil((lastUsed * 60_000) / FREE_TOKENS_A_MINUTE);
    const wait = Math.max(MIN_GAP_MS, need) - (d.now() - lastEnd);
    if (wait > 0) await d.sleep(wait);
  };

  async function step<T>(kind: "cv" | "ad" | "match", id: string, system: string, prompt: string, schema: z.ZodType<T>): Promise<Saved | null> {
    const file = `${DIR}/${label}/${kind}-${id}.json`;
    const kept = d.read(file);
    if (kept !== null) {
      const saved = JSON.parse(kept) as Saved;
      budget.add(model.id, saved.usage.inputTokens + saved.usage.outputTokens);
      record(saved);
      return saved;
    }
    const worst = estimateInput(system.length + prompt.length) + OUT[kind];
    if (!budget.allows(model.id, worst)) throw new StopRun(`the token cap would be passed before ${kind} ${id} (model ${label})`);
    await pace(worst);
    let saved: Saved;
    for (let attempt = 0; ; attempt++) {
      try {
        const r = await d.call({ model, system, prompt, schema, maxOutputTokens: OUT[kind] });
        saved = { usage: r.usage, seconds: r.seconds, repaired: r.repaired, limits: r.limits, data: r.data };
        break;
      } catch (error) {
        const e = error as ModelCallError & { usage?: { inputTokens: number; outputTokens: number } };
        if (e.status === 429 && e.retryAfterMs !== undefined && attempt === 0) {
          await d.sleep(e.retryAfterMs);
          continue;
        }
        saved = { usage: e.usage ?? { inputTokens: 0, outputTokens: 0 }, seconds: 0, repaired: false, limits: {}, failed: { status: e.status } };
        break;
      }
    }
    d.write(file, `${JSON.stringify(saved)}\n`);
    budget.add(model.id, saved.usage.inputTokens + saved.usage.outputTokens);
    lastEnd = d.now();
    lastLimits = saved.limits;
    lastUsed = saved.usage.inputTokens + saved.usage.outputTokens;
    record(saved);
    return saved;

    function record(s: Saved) {
      run.costs.push({ kind, id, tokens: s.usage.inputTokens + s.usage.outputTokens, seconds: s.seconds, repaired: s.repaired, failed: s.failed !== undefined });
    }
  }

  for (const cv of p.cvs) run.cvs[cv.id] = await step("cv", cv.id, CV_INSTRUCTIONS, cvPrompt(cv.lines.lines), cvReadSchema);
  for (const ad of p.ads) run.ads[ad.id] = await step("ad", ad.id, AD_INSTRUCTIONS, adPrompt(ad.text), adReadSchema);
  for (const { pair, ad, cv } of p.pairs) {
    const read = run.ads[ad.id];
    if (!read?.data) {
      run.matches[pair.id] = null; // no reading of the ad: nothing to match
      continue;
    }
    const reqs = checkAdRead(read.data as AdRead, ad.text).filter((r) => r.inAd);
    run.matches[pair.id] = await step("match", pair.id, MATCH_INSTRUCTIONS, matchPrompt(reqs, cv.lines.lines), matchSchema);
  }
}

// ---- scoring -----------------------------------------------------------------------------------------------------------------------------------------

function score(label: "A" | "B", p: Prepared, run: ModelRun, tokens: number): ModelResult {
  const adScores: AdScore[] = [];
  const pairScores: PairScore[] = [];
  const cost: { adId: string; tokens: number; seconds: number }[] = [];
  const worst: (WorstError & { rank: number })[] = [];
  const checkedOf = (adId: string, text: string): CheckedRequirement[] => {
    const s = run.ads[adId];
    return s?.data ? checkAdRead(s.data as AdRead, text) : [];
  };
  for (const ad of p.ads) {
    const checked = checkedOf(ad.id, ad.text);
    adScores.push(scoreAd(ad.key, checked));
    for (const c of checked.filter((x) => !x.inAd)) worst.push({ rank: 1, kind: "an invented requirement (its quote is not in the ad)", pair: ad.id, text: `«${tidy(c.quote)}»` });
  }
  const pairCosts: { tokens: number; seconds: number }[] = [];
  for (const { pair, ad, cv, key } of p.pairs) {
    const checked = checkedOf(ad.id, ad.text);
    const ids = checked.filter((c) => c.inAd).map((c) => c.id);
    const answer = run.matches[pair.id]?.data as MatchAnswer | undefined;
    const results: CheckedResult[] = answer ? checkMatch(answer, ids, cv.lines.lines) : ids.map((id) => ({ requirement: id, asked: "none", status: "cant_tell", refused: null, lines: [] }));
    pairScores.push(scorePair(key, ad.key, checked, results));
    const a = run.ads[ad.id];
    const m = run.matches[pair.id];
    pairCosts.push({ tokens: (a ? a.usage.inputTokens + a.usage.outputTokens : 0) + (m ? m.usage.inputTokens + m.usage.outputTokens : 0), seconds: (a?.seconds ?? 0) + (m?.seconds ?? 0) });
    cost.push({ adId: ad.id, ...pairCosts[pairCosts.length - 1] });
    // the worst errors: a citation the check refused, then evidence the key does not have, then evidence the AI missed
    const byLine = new Map(cv.lines.lines.map((l) => [l.id, l.text]));
    for (const r of results) {
      const req = checked.find((c) => c.id === r.requirement)!;
      const given = answer?.results.find((x) => x.requirement === r.requirement);
      if (r.refused) worst.push({ rank: 2, kind: `a citation the check refused (${r.refused})`, pair: pair.id, text: `requirement «${tidy(req.quote, 100)}»; the AI's quote «${tidy(given?.quote ?? "", 120)}»; the line it cited: «${tidy(byLine.get(r.lines[0]) ?? "(no such line)", 160)}»` });
    }
    const map = mapKeyToRead(ad.key, checked);
    key.rows.forEach((k, i) => {
      const keyReq = ad.key.requirements[i];
      const found = map[i] >= 0 ? checked[map[i]] : null;
      const res = found ? results.find((r) => r.requirement === found.id) : undefined;
      if (res && res.status === "met" && k.status === "missing") worst.push({ rank: 3, kind: "a met where the key says missing", pair: pair.id, text: `requirement «${tidy(keyReq.quote, 120)}»; the AI cited ${res.lines.join(", ")}` });
      if (res && res.status === "missing" && k.status === "met") worst.push({ rank: 4, kind: "a missing where the key says met", pair: pair.id, text: `requirement «${tidy(keyReq.quote, 120)}»; the key cites ${k.lines.join(", ")}` });
    });
  }
  const failedCalls = run.costs.filter((c) => c.failed).length;
  const group = (name: string, f: (x: { lang: string; kind: string }) => boolean) => ({ name, bars: bars(adScores.filter(f), pairScores.filter(f), pairCosts) });
  const splits = [
    ...[...new Set(p.ads.map((a) => a.key.kind))].map((k) => group(`ad kind ${k}`, (x) => x.kind === k)),
    group("English ads", (x) => x.lang === "en"),
    group("German ads", (x) => x.lang === "de"),
  ];
  return {
    label,
    bars: bars(adScores, pairScores, pairCosts),
    ads: adScores,
    pairs: pairScores,
    splits,
    costs: run.costs,
    tokens,
    worst: worst.sort((a, b) => a.rank - b.rank).slice(0, 3).map(({ kind, pair, text }) => ({ kind, pair, text })),
    failedCalls,
  };
}
