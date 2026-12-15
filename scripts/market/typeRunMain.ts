import { createHash } from "node:crypto";
import type { Generate } from "../../lib/v2/callModel";
import { costMicro, STEP_CONFIG } from "../../lib/v2/ai/steps";
import { estimateInput } from "../../lib/v2/budget";
import { LIVE_DEFAULT_MODEL, liveModelId, type Env } from "../../lib/v2/live/config";
import { checkTypeGroups, TYPE_INSTRUCTIONS, typeGroupPrompt, typeGroupSchema } from "../../lib/v2/market/typeGroup";
import { askableAds, type Label, type ReadAd, type SetItem } from "./typeSetMain";
import { BAR_PAIRS_PERCENT, BAR_STRAY, BAR_TYPE, scoreTypes } from "./typeScore";

// CR-102 Phase B (docs/rounds/CR-102.md): ONE request over the ad readings of the new test set, through OpenRouter as the app sends it (Zero Data Retention), scored against the owner's labels. Everything
// touched from outside is PASSED IN; the wiring is typeRun.ts and no test imports that. NO AI CALL is made by anyone but the owner, who types the command.
//   npm run market:type-run -- --dry          what would be sent, the instruction's hash and the most it can cost. No call, no settings file read, no network.
//   CR102_TYPE_GO=yes npm run market:type-run   the real run, typed by the owner, after he has labelled (private/cr102-labels.json). Cap $0.50. One request: no repair and no retry.
// What is printed holds counts and line keys, never a line's words. The page with the words is written under private/ (git ignores it).

export type TypeRunDeps = {
  args: string[];
  env: Env;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  generate: () => Generate;
  out: (t: string) => void;
  err: (t: string) => void;
  capUsd?: number; // tests only
};

export const TYPE_CAP_USD = 0.5;
export const APPROVED_TYPE_HASH = "5735346098"; // of TYPE_INSTRUCTIONS, as written in docs/market/WORDS-TO-APPROVE.md (CR-102); the round says it is not changed before the run is scored
export const READINGS_DIR = "local-data/v2-day0c/D";
export const SET_ITEMS = "private/cr102-items.json";
export const SET_LABELS = "private/cr102-labels.json";
export const TYPE_DIR = "local-data/cr102";
export const TYPE_ANSWER = `${TYPE_DIR}/answer.json`;
export const TYPE_PAGE = "private/cr102-result.md";
const SCHEMA_ALLOWANCE = 1_500; // input tokens the estimate does not see: the answer's shape
const OUT = STEP_CONFIG.skillGroup.maxTokens;

const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(3)}`;
const hashOf = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 10);

// the readings of the ads the set was picked from, as the app would send them: every must-have and nice-to-have line of each
export function setAds(read: (path: string) => string | null, items: SetItem[]) {
  const ids = [...new Set(items.map((i) => i.ad))].sort();
  const readings: ReadAd[] = ids.flatMap((id) => {
    const text = read(`${READINGS_DIR}/ad-${id}.json`);
    const data = text === null ? undefined : (JSON.parse(text) as { data?: { requirements: ReadAd["requirements"] } }).data;
    return data ? [{ id, requirements: data.requirements }] : [];
  });
  return askableAds(readings);
}

const spentSoFar = (d: TypeRunDeps): number => (JSON.parse(d.read(`${TYPE_DIR}/state.json`) ?? '{"spentMicro":0}') as { spentMicro: number }).spentMicro;

export async function typeRunMain(d: TypeRunDeps): Promise<number> {
  const itemText = d.read(SET_ITEMS);
  if (itemText === null) {
    d.err("The list of lines is not on this computer. Run `npm run market:type-sheet` first. Nothing was sent.\n");
    return 1;
  }
  const items = JSON.parse(itemText) as SetItem[];
  const ads = setAds(d.read, items);
  const requirements = ads.reduce((n, a) => n + a.requirements.length, 0);
  if (requirements === 0) {
    d.err("The ad readings are not on this computer, so there is nothing to send.\n");
    return 1;
  }
  if (hashOf(TYPE_INSTRUCTIONS) !== APPROVED_TYPE_HASH) {
    d.err("The instruction is not the one written down for approval. Nothing was sent.\n");
    return 1;
  }
  const prompt = typeGroupPrompt(ads);
  const cap = (d.capUsd ?? TYPE_CAP_USD) * 1_000_000;
  const capText = `$${(d.capUsd ?? TYPE_CAP_USD).toFixed(2)}`;
  const inputTokens = estimateInput(TYPE_INSTRUCTIONS.length + prompt.length) + SCHEMA_ALLOWANCE;
  const worst = costMicro(LIVE_DEFAULT_MODEL, inputTokens, OUT)!;

  if (d.args.includes("--dry")) {
    d.out(
      [
        `CR-102 typing and grouping: 1 request, ${LIVE_DEFAULT_MODEL} through OpenRouter, instruction hash ${APPROVED_TYPE_HASH}.`,
        `${ads.length} ads, ${requirements} lines sent (every must-have and nice-to-have), ${items.length} of them on your sheet.`,
        `About ${inputTokens} tokens in. If the answer used its whole limit (${OUT} tokens): ${usd(worst)}. The run stops before ${capText} would be passed. Likely about ${usd(costMicro(LIVE_DEFAULT_MODEL, inputTokens, Math.ceil(requirements * 12 + 600))!)}.`,
        `Bars (docs/rounds/CR-102.md): type right on at least ${BAR_TYPE} of 40; skill pairs agreement at least ${BAR_PAIRS_PERCENT}%; at most ${BAR_STRAY} lines given a skill when you said "not a skill".`,
        `Your labels: ${d.read(SET_LABELS) === null ? "not on this computer yet (private/cr102-labels.json); a real run needs them" : "found"}.`,
        "",
        "Dry run: no AI call, no settings file read, no network.",
        "",
      ].join("\n"),
    );
    return 0;
  }

  if (d.env.CR102_TYPE_GO !== "yes") {
    d.err("A real run needs CR102_TYPE_GO=yes, typed by the owner.\n");
    return 1;
  }
  const labelText = d.read(SET_LABELS);
  if (labelText === null) {
    d.err(`Your labels are not on this computer (${SET_LABELS}), so the result could not be scored. Nothing was sent.\n`);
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
  if (d.read(TYPE_ANSWER) !== null) {
    d.err(`There is already an answer saved (${TYPE_ANSWER}). The run is not made twice; it is scored again below.\n`);
  } else {
    const spent = spentSoFar(d);
    if (spent + worst > cap) {
      d.err(`Stopped before the request: ${usd(spent)} spent, and it could cost ${usd(worst)}; the cap is ${capText}.\n`);
      return 2;
    }
    // counted as its most before it is sent, so that a run that dies cannot pass the cap unseen
    d.write(`${TYPE_DIR}/state.json`, `${JSON.stringify({ spentMicro: spent + worst })}\n`);
    try {
      const got = await d.generate()({ model: { id: model }, system: TYPE_INSTRUCTIONS, prompt, schema: typeGroupSchema, maxOutputTokens: OUT, step: "skillGroup" });
      const used = { inputTokens: got.usage.inputTokens ?? 0, outputTokens: got.usage.outputTokens ?? 0 };
      d.write(`${TYPE_DIR}/state.json`, `${JSON.stringify({ spentMicro: spent + (used.inputTokens + used.outputTokens > 0 ? costMicro(model, used.inputTokens, used.outputTokens)! : worst) })}\n`);
      const checked = typeGroupSchema.safeParse(got.output);
      if (!checked.success) throw new Error("shape");
      d.write(TYPE_ANSWER, `${JSON.stringify({ usage: used, data: checked.data })}\n`);
    } catch {
      // never the service's words: they could repeat the text that was sent
      d.err("Stopped: the service did not give a usable answer. Nothing was asked again.\n");
      return 2;
    }
  }

  const saved = JSON.parse(d.read(TYPE_ANSWER)!) as { usage: { inputTokens: number; outputTokens: number }; data: unknown };
  const result = checkTypeGroups(typeGroupSchema.parse(saved.data), ads);
  const labels = JSON.parse(labelText) as Record<string, Label>;
  const score = scoreTypes(items, labels, result.named);
  const byKey = new Map(items.map((i) => [i.key, i]));
  const said = new Map(result.named.map((n) => [`${n.ad}:${n.id}`, n]));
  d.write(
    TYPE_PAGE,
    `${[
      "# Typing and grouping, one pass (CR-102)",
      "",
      "Every line where the AI's type differs from yours, and every pair of skill lines it grouped differently from you.",
      "",
      ...score.typeMisses.flatMap((m) => [`## ${m.key}: you said ${m.mine}, the AI said ${m.said ?? "nothing"}`, "", `${byKey.get(m.key)?.summary ?? ""}`, `> ${byKey.get(m.key)?.quote ?? ""}`, ""]),
      ...score.pairMisses.map((m) => `- ${m.a} and ${m.b}: you put them ${m.owner}; the AI's groups: “${said.get(m.a)?.skill ?? "none"}” and “${said.get(m.b)?.skill ?? "none"}”.`),
    ].join("\n")}\n`,
  );
  const p = result.problems;
  const yes = (b: boolean) => (b ? "met" : "NOT met");
  d.out(
    [
      `Spent: ${usd(spentSoFar(d))} of the ${capText} cap. Tokens: ${saved.usage.inputTokens} in, ${saved.usage.outputTokens} out.`,
      `The AI made ${result.groups} groups for ${requirements} lines. Code checks: ${p.unknown} unknown numbers, ${p.twice} twice, ${p.left} left with no type or group, ${p.unnamed} with a name that cannot be shown, ${p.stray} strays.`,
      `T1 type right: ${score.typeRight} of ${score.labelled} (bar ${score.typeBar}): ${yes(score.passes.t1)}.`,
      `T2 pairs agreement: ${score.pairsAgree} of ${score.pairsTotal} pairs (bar ${BAR_PAIRS_PERCENT}%): ${yes(score.passes.t2)}.`,
      `T3 lines given a skill that you called not a skill: ${score.stray.length} (bar at most ${BAR_STRAY}): ${yes(score.passes.t3)}${score.stray.length ? ` (${score.stray.join(", ")})` : ""}.`,
      `Type misses (yours / the AI's):\n${score.typeMisses.map((m) => `  ${m.key}: ${m.mine} / ${m.said ?? "nothing"}`).join("\n") || "  none"}`,
      `Details with the lines' words: ${TYPE_PAGE}`,
      "",
    ].join("\n"),
  );
  return 0;
}
