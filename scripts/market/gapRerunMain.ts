import { createHash } from "node:crypto";
import type { Generate } from "../../lib/v2/callModel";
import { costMicro } from "../../lib/v2/ai/steps";
import { STEP_CONFIG } from "../../lib/v2/ai/steps";
import { estimateInput } from "../../lib/v2/budget";
import { LIVE_DEFAULT_MODEL, liveModelId, type Env } from "../../lib/v2/live/config";
import { asksForTime, GAP_INSTRUCTIONS, gapPrompt, gapSchema } from "../../lib/v2/market/gap";
import { checkGapPlan } from "../../lib/v2/market/gapCheck";
import * as W from "../../lib/v2/market/wording";
import type { Set2Manifest } from "../../lib/v2/set2";
import type { Prepared } from "../v2/day0Prepare";
import { gapCases, PHASE_B_DIR, type GapCase } from "./phaseBMain";

// CR-88 Phase B (docs/rounds/CR-88.md): the gap plans of the pairs CR-87 asked about, asked again with the changed instructions, through OpenRouter as the app does (Zero Data Retention). Everything
// touched from outside is PASSED IN; the wiring is gapRerun.ts and no test imports that. NO AI CALL is made by anyone but the owner, who types the command.
//   npm run market:gap-rerun -- --dry              which pairs, what is asked and the most it can cost. No call, no settings file read, no network.
//   CR88_GAP_GO=yes npm run market:gap-rerun       the real run, typed by the owner.
// One request for each pair: no repair and no retry. A failed request stops the run; the same command goes on with the pairs that have no answer.

export type GapRerunDeps = {
  args: string[];
  env: Env;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  set: () => { prepared: Prepared | null; manifest: Set2Manifest | null; problems: string[] };
  generate: () => Generate;
  out: (t: string) => void;
  err: (t: string) => void;
  capUsd?: number; // tests only
};

export const RERUN_DIR = "local-data/cr88-b";
export const RERUN_CAP_USD = 0.1;
export const APPROVED_GAP_HASH = "773bc0cd3a"; // of GAP_INSTRUCTIONS, as written in docs/market/WORDS-TO-APPROVE.md
const PAGE = "private/cr88-gap-plans.md";
const STATE = `${RERUN_DIR}/state.json`;
const SCHEMA_ALLOWANCE = 1_500; // input tokens the estimate does not see: the answer's shape
const OUT = STEP_CONFIG.gapPlan.maxTokens;

const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(3)}`;
const worstOf = (model: string, prompt: string) => costMicro(model, estimateInput(GAP_INSTRUCTIONS.length + prompt.length) + SCHEMA_ALLOWANCE, OUT)!;
const answerFile = (pair: string) => `${RERUN_DIR}/gap-${pair}.json`;
const spentSoFar = (d: GapRerunDeps): number => (JSON.parse(d.read(STATE) ?? '{"spentMicro":0}') as { spentMicro: number }).spentMicro;

// the page the owner and the reviewer read. It holds the requirements' words, so it goes under private/
function page(d: GapRerunDeps, cases: GapCase[]): { text: string; read: number; rejected: number } {
  const parts: string[] = ["# Gap plans to read again (CR-88)", "", "Check: does each plan speak to its own requirement, is every heading in English, and does any sentence claim something the CV does not show?", ""];
  let read = 0;
  let rejected = 0;
  for (const c of cases) {
    parts.push(`## ${c.pair}: ${c.title}`, "", "The CV (invented):", ...c.cv.map((l) => `- ${l.id}: ${l.text}`), "");
    const text = d.read(answerFile(c.pair));
    if (text === null) {
      parts.push("No answer.", "");
      continue;
    }
    read += 1;
    const plan = checkGapPlan(gapSchema.parse((JSON.parse(text) as { data: unknown }).data), c.targets, c.cv);
    rejected += plan.rejected;
    for (const item of plan.items) {
      parts.push(`### ${item.summary}`, "", ...(item.years ? [item.years === "only" ? W.MARKET_YEARS_ONLY : W.MARKET_YEARS_SOME, ""] : []), ...item.say.map((s) => `- ${s}`));
      parts.push(...(item.project ? [`- Project (${item.project.weeks} week): ${item.project.title}`, ...item.project.steps.map((s) => `  - ${s}`)] : ["- No project."]), "");
    }
  }
  return { text: `${parts.join("\n")}\n`, read, rejected };
}

export async function gapRerunMain(d: GapRerunDeps): Promise<number> {
  const { prepared, manifest, problems } = d.set();
  if (!prepared || !manifest) {
    d.err(`Set 2 is not ready:\n- ${problems.join("\n- ")}\n`);
    return 1;
  }
  if (createHash("sha256").update(GAP_INSTRUCTIONS).digest("hex").slice(0, 10) !== APPROVED_GAP_HASH) {
    d.err("The instructions are not the ones written down for approval. Nothing was sent.\n");
    return 1;
  }
  const ownerCvs = new Set(manifest.cvs.filter((c) => c.role === "owner").map((c) => c.id));
  const cases = (await gapCases(d, prepared, ownerCvs)).filter((c) => d.read(`${PHASE_B_DIR}/extra/gap-${c.pair}.json`) !== null);
  if (cases.length === 0) {
    d.err("The answers CR-87 saved are not on this computer, so there is nothing to ask again.\n");
    return 1;
  }
  const cap = (d.capUsd ?? RERUN_CAP_USD) * 1_000_000;
  const capText = `$${(d.capUsd ?? RERUN_CAP_USD).toFixed(2)}`;

  if (d.args.includes("--dry")) {
    const worst = cases.reduce((n, c) => n + worstOf(LIVE_DEFAULT_MODEL, gapPrompt(c.targets, c.cv)), 0);
    d.out(
      [
        `CR-88 gap plans again: ${cases.length} requests, ${LIVE_DEFAULT_MODEL} through OpenRouter, instructions hash ${APPROVED_GAP_HASH}.`,
        ...cases.map((c) => `${c.pair}: ${c.targets.map((t) => `${t.id} (${t.status === "partly" ? "partly met" : "missing"}${asksForTime(t) === "only" ? "; a length of time only" : ""})`).join(", ")}`),
        `If every answer used its whole limit: ${usd(worst)}. The run stops before ${capText} would be passed. Likely about $0.03.`,
        "",
        "Dry run: no AI call, no settings file read, no network.",
        "",
      ].join("\n"),
    );
    return 0;
  }

  if (d.env.CR88_GAP_GO !== "yes") {
    d.err("A real run needs CR88_GAP_GO=yes, typed by the owner.\n");
    return 1;
  }
  d.loadEnv();
  if (!d.env.OPENROUTER_API_KEY) {
    d.err("OPENROUTER_API_KEY is not set. Nothing was sent.\n");
    return 1;
  }
  const model = liveModelId(d.env);
  if (model !== LIVE_DEFAULT_MODEL) {
    d.err(`V2_MODEL names another model than ${LIVE_DEFAULT_MODEL}. Nothing was sent.\n`);
    return 1;
  }

  const generate = d.generate();
  let code = 0;
  for (const c of cases) {
    if (d.read(answerFile(c.pair)) !== null) continue;
    const prompt = gapPrompt(c.targets, c.cv);
    const spent = spentSoFar(d);
    const worst = worstOf(model, prompt);
    if (spent + worst > cap) {
      d.err(`Stopped before ${c.pair}: ${usd(spent)} spent, and this request could cost ${usd(worst)}; the cap is ${capText}.\n`);
      code = 2;
      break;
    }
    // counted as its most before it is sent, so that a run that dies cannot pass the cap unseen
    d.write(STATE, `${JSON.stringify({ spentMicro: spent + worst })}\n`);
    try {
      const got = await generate({ model: { id: model }, system: GAP_INSTRUCTIONS, prompt, schema: gapSchema, maxOutputTokens: OUT, step: "gapPlan" });
      const inputTokens = got.usage.inputTokens ?? 0;
      const outputTokens = got.usage.outputTokens ?? 0;
      const cost = inputTokens + outputTokens > 0 ? costMicro(model, inputTokens, outputTokens)! : worst;
      d.write(STATE, `${JSON.stringify({ spentMicro: spent + cost })}\n`);
      const checked = gapSchema.safeParse(got.output);
      if (!checked.success) throw new Error("shape");
      d.write(answerFile(c.pair), `${JSON.stringify({ usage: { inputTokens, outputTokens }, data: checked.data })}\n`);
    } catch {
      // never the service's words: they could repeat the text that was sent
      d.err(`Stopped at ${c.pair}: the service did not give a usable answer. Nothing was asked again.\n`);
      code = 2;
      break;
    }
  }

  const written = page(d, cases);
  d.write(PAGE, written.text);
  d.out(`\nSpent: ${usd(spentSoFar(d))} of the ${capText} cap. ${written.read} of ${cases.length} plans in ${PAGE}; the checker left out ${written.rejected} parts.\n`);
  return code;
}
