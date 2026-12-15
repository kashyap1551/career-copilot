import { createHash } from "node:crypto";
import type { Generate } from "../../lib/v2/callModel";
import { costMicro } from "../../lib/v2/ai/steps";
import { estimateInput } from "../../lib/v2/budget";
import { LIVE_DEFAULT_MODEL, liveModelId, type Env } from "../../lib/v2/live/config";
import { checkGroups, GROUP_INSTRUCTIONS, groupPrompt, groupSchema, rulesDisagree, type GroupAd, type GroupResult } from "../../lib/v2/market/group";
import { countsAsSkill } from "../../lib/v2/market/types";
import { STEP_CONFIG } from "../../lib/v2/ai/steps";
import { SET2_DIR } from "../../lib/v2/set2";
import { LABEL_ITEMS, LABELS } from "./phaseBMain";
import { scoreGroups, type LabelItem } from "./groupScore";

// CR-100 Phase B (docs/rounds/CR-100.md): ONE grouping request over the ad readings of Set 2, through OpenRouter as the app sends it (Zero Data Retention), scored against the owner's labels. Everything touched
// from outside is PASSED IN; the wiring is groupRun.ts and no test imports that. NO AI CALL is made by anyone but the owner, who types the command.
//   npm run market:group-run -- --dry         what would be sent, the instructions' hash and the most it can cost. No call, no settings file read, no network.
//   CR100_GROUP_GO=yes npm run market:group-run   the real run, typed by the owner. Cap $1. One request: no repair and no retry. A request that failed is not asked again.
// What is printed holds counts, row keys and skill names, never a requirement's words. The page with the requirements' words is written under private/ (git ignores it).

export type GroupRunDeps = {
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

export const GROUP_CAP_USD = 1;
export const APPROVED_GROUP_HASH = "7b1263bd95"; // of GROUP_INSTRUCTIONS, as written in docs/market/WORDS-TO-APPROVE.md (P3); the round says it is not changed after the paid run
export const GROUP_DIR = "local-data/cr100";
export const GROUP_ANSWER = `${GROUP_DIR}/group.json`;
export const GROUP_PAGE = "private/cr100-result.md";
const SCHEMA_ALLOWANCE = 1_500; // input tokens the estimate does not see: the answer's shape
const OUT = STEP_CONFIG.skillGroup.maxTokens;
const BAR_AGREE = 45;
const BAR_WRONG = 3;
const R15 = "s2-08:R15";

const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(3)}`;
const hashOf = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 10);

type Reading = { requirements: { group: string; type: string; quote: string; summary: string }[] };
// every requirement of Set 2's ad readings that counts as a skill, as the app would send it: one entry for each ad, ids R1, R2, ... counting all the ad's requirements
export function setAds(read: (path: string) => string | null, files: string[]): GroupAd[] {
  return files.flatMap((f) => {
    const text = read(`${SET2_DIR}/B/${f}`);
    if (text === null) return [];
    const data = (JSON.parse(text) as { data?: Reading }).data;
    if (!data) return [];
    const requirements = data.requirements.flatMap((r, i) =>
      countsAsSkill({ group: r.group, type: r.type, condition: false } as never) ? [{ id: `R${i + 1}`, type: r.type, quote: r.quote.slice(0, 1000), summary: r.summary.slice(0, 1000) }] : [],
    );
    return requirements.length > 0 ? [{ id: f.slice("ad-".length, -".json".length), requirements }] : [];
  });
}

// the set's ads are not numbered without gaps; a number with no file is skipped
export const AD_FILES = Array.from({ length: 30 }, (_, i) => `ad-s2-${String(i + 1).padStart(2, "0")}.json`);

const spentSoFar = (d: GroupRunDeps): number => (JSON.parse(d.read(`${GROUP_DIR}/state.json`) ?? '{"spentMicro":0}') as { spentMicro: number }).spentMicro;

// the page the reviewer reads: every miss with the requirement's words. It holds the ads' words, so it goes under private/
function page(items: LabelItem[], result: GroupResult, misses: ReturnType<typeof scoreGroups>["missed"], ads: GroupAd[]): string {
  const byKey = new Map(items.map((i) => [i.key, i]));
  const rules = ads.flatMap((a) => rulesDisagree(a.id, a.requirements, result.named).map((id) => `${a.id}:${id}`));
  return `${[
    "# Skill grouping, one pass (CR-100)",
    "",
    "Judge each miss: is it really wrong (a different skill from the label), or only another name for the same skill, or a wider or narrower name? The bar counts only the really wrong ones (docs/rounds/CR-100.md).",
    "",
    ...misses.flatMap((m) => [`## ${m.key}: label “${m.mine || "no skill"}”, the AI's group “${m.said ?? "no skill"}” (${m.kind})`, "", `${byKey.get(m.key)?.summary ?? ""}`, `> ${byKey.get(m.key)?.quote ?? ""}`, ""]),
    `The code's naming rules (CR-96) read ${rules.length} requirements differently from the AI: ${rules.join(", ") || "none"}.`,
  ].join("\n")}\n`;
}

export async function groupRunMain(d: GroupRunDeps): Promise<number> {
  const ads = setAds(d.read, AD_FILES);
  const requirements = ads.reduce((n, a) => n + a.requirements.length, 0);
  if (requirements === 0) {
    d.err("The ad readings of Set 2 are not on this computer, so there is nothing to group.\n");
    return 1;
  }
  if (hashOf(GROUP_INSTRUCTIONS) !== APPROVED_GROUP_HASH) {
    d.err("The instructions are not the ones written down for approval. Nothing was sent.\n");
    return 1;
  }
  const prompt = groupPrompt(ads);
  const cap = (d.capUsd ?? GROUP_CAP_USD) * 1_000_000;
  const capText = `$${(d.capUsd ?? GROUP_CAP_USD).toFixed(2)}`;
  const inputTokens = estimateInput(GROUP_INSTRUCTIONS.length + prompt.length) + SCHEMA_ALLOWANCE;
  const worst = costMicro(LIVE_DEFAULT_MODEL, inputTokens, OUT)!;

  if (d.args.includes("--dry")) {
    d.out(
      [
        `CR-100 grouping: 1 request, ${LIVE_DEFAULT_MODEL} through OpenRouter, instructions hash ${APPROVED_GROUP_HASH}.`,
        `${ads.length} ads, ${requirements} requirements that count as a skill: ${ads.map((a) => `${a.id} ${a.requirements.length}`).join(", ")}.`,
        `About ${inputTokens} tokens in. If the answer used its whole limit (${OUT} tokens): ${usd(worst)}. The run stops before ${capText} would be passed. Likely about ${usd(costMicro(LIVE_DEFAULT_MODEL, inputTokens, Math.ceil(requirements * 9))!)}.`,
        `Bars (docs/rounds/CR-100.md): at least ${BAR_AGREE} of 50 as the app counts, at most ${BAR_WRONG} really wrong.`,
        "",
        "Dry run: no AI call, no settings file read, no network.",
        "",
      ].join("\n"),
    );
    return 0;
  }

  if (d.env.CR100_GROUP_GO !== "yes") {
    d.err("A real run needs CR100_GROUP_GO=yes, typed by the owner.\n");
    return 1;
  }
  const labelText = d.read(LABELS);
  const itemText = d.read(LABEL_ITEMS);
  if (labelText === null || itemText === null) {
    d.err(`Your labels are not on this computer (${LABELS}), so the result could not be scored. Nothing was sent.\n`);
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
  if (d.read(GROUP_ANSWER) !== null) {
    d.err(`There is already an answer saved (${GROUP_ANSWER}). The run is not made twice; it is scored again below.\n`);
  } else {
    const spent = spentSoFar(d);
    if (spent + worst > cap) {
      d.err(`Stopped before the request: ${usd(spent)} spent, and it could cost ${usd(worst)}; the cap is ${capText}.\n`);
      return 2;
    }
    // counted as its most before it is sent, so that a run that dies cannot pass the cap unseen
    d.write(`${GROUP_DIR}/state.json`, `${JSON.stringify({ spentMicro: spent + worst })}\n`);
    try {
      const got = await d.generate()({ model: { id: model }, system: GROUP_INSTRUCTIONS, prompt, schema: groupSchema, maxOutputTokens: OUT, step: "skillGroup" });
      const used = { inputTokens: got.usage.inputTokens ?? 0, outputTokens: got.usage.outputTokens ?? 0 };
      d.write(`${GROUP_DIR}/state.json`, `${JSON.stringify({ spentMicro: spent + (used.inputTokens + used.outputTokens > 0 ? costMicro(model, used.inputTokens, used.outputTokens)! : worst) })}\n`);
      const checked = groupSchema.safeParse(got.output);
      if (!checked.success) throw new Error("shape");
      d.write(GROUP_ANSWER, `${JSON.stringify({ usage: used, data: checked.data })}\n`);
    } catch {
      // never the service's words: they could repeat the text that was sent
      d.err("Stopped: the service did not give a usable answer. Nothing was asked again.\n");
      return 2;
    }
  }

  const saved = JSON.parse(d.read(GROUP_ANSWER)!) as { usage: { inputTokens: number; outputTokens: number }; data: unknown };
  const result = checkGroups(groupSchema.parse(saved.data), ads);
  const items = JSON.parse(itemText) as LabelItem[];
  const labels = JSON.parse(labelText) as Record<string, string>;
  const all = scoreGroups(items, labels, result.named);
  const without = scoreGroups(items, labels, result.named, [R15]);
  d.write(GROUP_PAGE, page(items, result, all.missed, ads));
  const p = result.problems;
  d.out(
    [
      `Spent: ${usd(spentSoFar(d))} of the ${capText} cap. Tokens: ${saved.usage.inputTokens} in, ${saved.usage.outputTokens} out.`,
      `The AI made ${result.groups} groups for ${requirements} requirements. Code checks: ${p.unknown} unknown numbers, ${p.twice} in two groups, ${p.left} in no group, ${p.unnamed} with a name that cannot be shown.`,
      `As the app counts: ${all.agreed} of ${all.labelled} labelled requirements agree (bar ${BAR_AGREE}). Exact names only: ${all.strict}.`,
      `Without ${R15} (reported separately): ${without.agreed} of ${without.labelled}.`,
      `Misses:\n${all.missed.map((m) => `  ${m.key}: ${m.mine || "no skill"} / ${m.said ?? "no skill"} (${m.kind})`).join("\n") || "  none"}`,
      `Judge each miss for "really wrong" (bar: at most ${BAR_WRONG}) on ${GROUP_PAGE}. The verdict is not printed here: a person decides it.`,
      "",
    ].join("\n"),
  );
  return 0;
}
