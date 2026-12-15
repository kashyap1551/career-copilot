import { createHash } from "node:crypto";
import type Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { requestBody, readMessage } from "../../lib/v2/ai/anthropicModel";
import { costMicro, HAIKU, SONNET, STEP_CONFIG, type AiStep } from "../../lib/v2/ai/steps";
import { estimateInput } from "../../lib/v2/budget";
import { checkAdRead } from "../../lib/v2/check";
import type { Env } from "../../lib/v2/live/config";
import { runLiveCheck } from "../../lib/v2/live/pipeline";
import { GAP_INSTRUCTIONS, gapPrompt, gapSchema, gapTargets, type GapAnswer, type GapTarget } from "../../lib/v2/market/gap";
import { checkGapPlan } from "../../lib/v2/market/gapCheck";
import { SKILL_MAP_INSTRUCTIONS, skillMapPrompt, skillMapSchema, standardName, type SkillMapAnswer, type SkillRequirement } from "../../lib/v2/market/mapping";
import { rowsOfReport } from "../../lib/v2/market/types";
import { adPrompt } from "../../lib/v2/prompts";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F, MATCH_INSTRUCTIONS_F, matchPromptF } from "../../lib/v2/promptsF";
import { matchSchema } from "../../lib/v2/schemas";
import { adReadSchemaE, cvFactsSchemaE, type AdReadE } from "../../lib/v2/schemasE";
import { SET2_DIR, type Set2Manifest } from "../../lib/v2/set2";
import type { Prepared } from "../v2/day0Prepare";

// CR-87 Phase B (docs/rounds/CR-87-report.md): the real runs, through Anthropic's Message Batches (half price). Everything touched from outside is PASSED IN; the wiring is phaseB.ts and no test
// imports that. NO AI CALL is made by anyone but the owner, who types the command.
//   npm run market:phase-b -- --dry                                  what would be sent and what it would cost. No call, no settings file read, no network.
//   CR87_B_GO=yes CR87_OWNER_CV=send|skip npm run market:phase-b     the real run, typed by the owner. CR87_OWNER_CV: whether the owner's own CV may go to Anthropic (batches are kept 29 days).
// Three batches: (1) Set 2's 12 ad readings, by Haiku 5.5 and by Sonnet 5.5; (2) the matchings, each model with its own readings; (3) the skill names of 50 requirements (only once the owner's
// labels are there: bar B2) and gap plans for 3 pairs of the INVENTED CVs (bar B3).
// Money: before each batch, what is spent plus the batch's worst case must stay under $3. Nothing is asked twice in a run; a batch that was sent and not collected is collected by the next run.

export type BatchRequest = { custom_id: string; params: Anthropic.MessageCreateParamsNonStreaming };
export type BatchLine = { custom_id: string; result: { type: "succeeded"; message: unknown } | { type: "errored" | "canceled" | "expired" } };
export type Batches = { create: (requests: BatchRequest[]) => Promise<string>; ended: (id: string) => Promise<boolean>; results: (id: string) => Promise<BatchLine[]> };

export type PhaseBDeps = {
  args: string[];
  env: Env;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  set: () => { prepared: Prepared | null; manifest: Set2Manifest | null; problems: string[] };
  batches: () => Batches;
  sleep: (ms: number) => Promise<void>;
  out: (t: string) => void;
  err: (t: string) => void;
  report: (p: Prepared, read: (path: string) => string | null) => string; // the Set 2 scores of each model (scoreArms.ts)
  capUsd?: number; // tests only
};

export const PHASE_B_DIR = "local-data/cr87-b";
export const PHASE_B_CAP_USD = 3;
export const ARMS = [
  { name: "haiku", model: HAIKU },
  { name: "sonnet", model: SONNET },
] as const;
export const LABEL_ITEMS = "private/market-label-items.json";
export const LABELS = "private/market-labels.json";
const RESULTS = "private/cr87-phase-b.md";
const GAP_PAGE = "private/cr87-gap-plans.md";
const STATE = `${PHASE_B_DIR}/state.json`;
const OUT = { ad: 5000, match: 3500 } as const; // Set 2's output limits (scripts/v2/set2Main.ts)
const SCHEMA_ALLOWANCE = 1_500; // input tokens the estimate does not see: the answer's shape
const POLL_MS = 30_000;
const GAP_PAIRS = 3;
const MAP_CHUNK = 25;

type Saved = { usage: { inputTokens: number; outputTokens: number }; seconds: number; repaired: boolean; limits: Record<string, string>; data?: unknown; failed?: { status: undefined; code: string } };
type Job = { id: string; file: string; step: AiStep; model: string; system: string; prompt: string; schema: z.ZodType; maxOutputTokens: number };
type Sent = { batch: string; stage: string; jobs: Record<string, { file: string; step: AiStep; model: string; worstMicro: number }>; collected: boolean };
type State = { sent: Sent[]; spentMicro: number };

const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(3)}`;
const half = (micro: number | null) => Math.ceil((micro ?? 0) / 2); // the batch price
const worstOf = (j: Job) => half(costMicro(j.model, estimateInput(j.system.length + j.prompt.length) + SCHEMA_ALLOWANCE, j.maxOutputTokens));
const savedAt = (d: Pick<PhaseBDeps, "read">, file: string): Saved | null => {
  const text = d.read(file);
  return text === null ? null : (JSON.parse(text) as Saved);
};
const answerAt = (d: Pick<PhaseBDeps, "read">, file: string): unknown => {
  const s = savedAt(d, file);
  return s && !s.failed ? s.data : undefined;
};

const SCHEMAS: Partial<Record<AiStep, z.ZodType>> = { ad: adReadSchemaE, match: matchSchema, skillMap: skillMapSchema, gapPlan: gapSchema };

// ---- the three stages' jobs ------------------------------------------------------------------------------------------------------------------------

export const armFile = (arm: string, kind: "ad" | "match", id: string) => `${PHASE_B_DIR}/${arm}/B/${kind}-${id}.json`;

function readingJobs(p: Prepared): Job[] {
  return ARMS.flatMap((arm) => p.ads.map((ad): Job => ({ id: `${arm.name}_ad_${ad.id}`, file: armFile(arm.name, "ad", ad.id), step: "ad", model: arm.model, system: AD_INSTRUCTIONS_F, prompt: adPrompt(ad.text), schema: adReadSchemaE, maxOutputTokens: OUT.ad })));
}

function matchingJobs(d: PhaseBDeps, pairs: Prepared["pairs"]): Job[] {
  return ARMS.flatMap((arm) =>
    pairs.flatMap(({ pair, ad, cv }): Job[] => {
      const reading = answerAt(d, armFile(arm.name, "ad", ad.id)) as AdReadE | undefined;
      if (!reading) return [];
      const requirements = checkAdRead(reading, ad.text).filter((r) => r.inAd);
      return [{ id: `${arm.name}_match_${pair.id}`, file: armFile(arm.name, "match", pair.id), step: "match", model: arm.model, system: MATCH_INSTRUCTIONS_F, prompt: matchPromptF(requirements, cv.lines.lines), schema: matchSchema, maxOutputTokens: OUT.match }];
    }),
  );
}

function labelItems(d: PhaseBDeps): (SkillRequirement & { key: string })[] {
  const text = d.read(LABEL_ITEMS);
  return text === null ? [] : (JSON.parse(text) as (SkillRequirement & { key: string })[]);
}

function mappingJobs(d: PhaseBDeps): Job[] {
  if (d.read(LABELS) === null) return []; // the owner labels first, before any model answer exists
  const items = labelItems(d);
  const jobs: Job[] = [];
  for (let at = 0; at < items.length; at += MAP_CHUNK) {
    const chunk = items.slice(at, at + MAP_CHUNK).map((r, i) => ({ ...r, id: `R${at + i + 1}` }));
    const n = jobs.length + 1;
    jobs.push({ id: `map_${n}`, file: `${PHASE_B_DIR}/extra/map-${n}.json`, step: "skillMap", model: STEP_CONFIG.skillMap.anthropic.model, system: SKILL_MAP_INSTRUCTIONS, prompt: skillMapPrompt(chunk), schema: skillMapSchema, maxOutputTokens: STEP_CONFIG.skillMap.maxTokens });
  }
  return jobs;
}

export type GapCase = { pair: string; title: string; cv: { id: string; text: string }[]; targets: GapTarget[] };

// the check's own report of one saved pair, made from the saved readings and Sonnet's saved matching; null when one is not on this computer. CR-90 makes its pairs with it too.
export async function savedReport(d: Pick<PhaseBDeps, "read">, { pair, ad, cv }: Pick<Prepared["pairs"][number], "pair" | "ad" | "cv">) {
  const reading = answerAt(d, armFile("sonnet", "ad", ad.id));
  const matching = answerAt(d, armFile("sonnet", "match", pair.id));
  const cvFirst = answerAt(d, `${SET2_DIR}/B/cv-${cv.id}.json`) ?? { location: null, languages: [], education: [], experience: [], projects: [], skills: [] };
  const cvFacts = answerAt(d, `${SET2_DIR}/B/cvfacts-${cv.id}.json`) ?? { place: null, availability: [], permits: [] };
  if (!reading || !matching) return null;
  const { report } = await runLiveCheck(
    { lines: cv.lines.lines.map((l) => l.text), adText: ad.text },
    {
      modelId: "saved",
      clock: () => 0,
      generate: async ({ system, schema }) => ({ output: system === CV_INSTRUCTIONS_F ? (schema === cvFactsSchemaE ? cvFacts : cvFirst) : system === AD_INSTRUCTIONS_F ? reading : matching, usage: { inputTokens: 0, outputTokens: 0 } }),
    },
  );
  return report;
}

// the first 3 pairs of an invented CV, each of another ad, where Sonnet's reading and matching leave a must-have open; the rows are made by the check's own code from those saved answers
export async function gapCases(d: Pick<PhaseBDeps, "read">, p: Prepared, ownerCvs: Set<string>): Promise<GapCase[]> {
  const cases: GapCase[] = [];
  const ads = new Set<string>();
  for (const { pair, ad, cv } of p.pairs) {
    if (cases.length >= GAP_PAIRS || ownerCvs.has(cv.id) || ads.has(ad.id)) continue;
    const report = await savedReport(d, { pair, ad, cv });
    if (!report) continue;
    const targets = gapTargets(rowsOfReport(report));
    if (targets.length === 0) continue;
    ads.add(ad.id);
    cases.push({ pair: pair.id, title: report.title ?? ad.id, cv: cv.lines.lines.map((l) => ({ id: l.id, text: l.text })), targets });
  }
  return cases;
}

const gapJobs = (cases: GapCase[]): Job[] =>
  cases.map((c) => ({ id: `gap_${c.pair}`, file: `${PHASE_B_DIR}/extra/gap-${c.pair}.json`, step: "gapPlan", model: STEP_CONFIG.gapPlan.anthropic.model, system: GAP_INSTRUCTIONS, prompt: gapPrompt(c.targets, c.cv), schema: gapSchema, maxOutputTokens: STEP_CONFIG.gapPlan.maxTokens }));

// ---- sending and collecting ------------------------------------------------------------------------------------------------------------------------

const stateOf = (d: PhaseBDeps): State => {
  const text = d.read(STATE);
  return text === null ? { sent: [], spentMicro: 0 } : (JSON.parse(text) as State);
};
const keep = (d: PhaseBDeps, s: State) => d.write(STATE, `${JSON.stringify(s, null, 1)}\n`);

class Stop extends Error {}

async function collect(d: PhaseBDeps, batches: Batches, state: State, sent: Sent): Promise<void> {
  d.out(`Waiting for batch ${sent.batch} (${sent.stage}). Most finish within an hour; stopping here loses nothing.\n`);
  while (!(await batches.ended(sent.batch))) await d.sleep(POLL_MS);
  for (const line of await batches.results(sent.batch)) {
    const job = sent.jobs[line.custom_id];
    if (!job) continue;
    let saved: Saved = { usage: { inputTokens: 0, outputTokens: 0 }, seconds: 0, repaired: false, limits: {} };
    if (line.result.type !== "succeeded") saved.failed = { status: undefined, code: line.result.type };
    else {
      try {
        const read = readMessage(line.result.message, SCHEMAS[job.step]!);
        saved = { ...saved, usage: read.usage, data: read.output };
      } catch (error) {
        const usage = (error as { usage?: Saved["usage"] }).usage;
        saved = { ...saved, usage: usage ?? saved.usage, failed: { status: undefined, code: usage ? "wrong_shape" : "refused" } };
      }
    }
    // an answer that reports no tokens counts as its worst case, so the cap cannot be passed unseen
    const spent = saved.usage.inputTokens + saved.usage.outputTokens > 0 ? half(costMicro(job.model, saved.usage.inputTokens, saved.usage.outputTokens)) : line.result.type === "succeeded" ? job.worstMicro : 0;
    state.spentMicro += spent;
    d.write(job.file, `${JSON.stringify(saved)}\n`);
  }
  sent.collected = true;
  keep(d, state);
  d.out(`Collected. Spent so far: ${usd(state.spentMicro)}.\n`);
}

async function runStage(d: PhaseBDeps, batches: Batches, stage: string, jobs: Job[]): Promise<void> {
  const state = stateOf(d);
  const justAsked = new Set<string>();
  for (const sent of state.sent.filter((s) => s.stage === stage && !s.collected)) {
    Object.keys(sent.jobs).forEach((id) => justAsked.add(id));
    await collect(d, batches, state, sent);
  }
  const todo = jobs.filter((j) => !justAsked.has(j.id) && answerAt(d, j.file) === undefined);
  if (todo.length === 0) return;
  const cap = (d.capUsd ?? PHASE_B_CAP_USD) * 1_000_000;
  const worst = todo.reduce((n, j) => n + worstOf(j), 0);
  if (state.spentMicro + worst > cap) throw new Stop(`Stopped before the ${stage}: ${usd(state.spentMicro)} spent, and this batch could cost ${usd(worst)}; the cap is ${usd(cap)}.`);
  const requests = todo.map((j) => ({ custom_id: j.id, params: requestBody({ step: j.step, model: j.model, system: j.system, prompt: j.prompt, schema: j.schema, maxOutputTokens: j.maxOutputTokens }) }));
  d.out(`Sending ${todo.length} requests (${stage}), at most ${usd(worst)}.\n`);
  const sent: Sent = { batch: await batches.create(requests), stage, collected: false, jobs: Object.fromEntries(todo.map((j) => [j.id, { file: j.file, step: j.step, model: j.model, worstMicro: worstOf(j) }])) };
  state.sent.push(sent);
  keep(d, state);
  await collect(d, batches, state, sent);
}

// ---- what is written for the owner -----------------------------------------------------------------------------------------------------------------

const norm = (s: string | null) => (s ?? "").toLowerCase().replace(/\s+/g, "");

// bar B2: the same name, ignoring capitals and spaces
function mappingScore(d: PhaseBDeps, jobs: Job[]): string {
  const labels = d.read(LABELS);
  if (labels === null) return `Skill names (bar B2): not run. Label the sheet first (npm run market:label-sheet) and save it as ${LABELS}, then type the same command again.`;
  const answers = jobs.map((j) => answerAt(d, j.file) as SkillMapAnswer | undefined);
  if (jobs.length === 0 || answers.some((a) => a === undefined)) return "Skill names (bar B2): Incomplete.";
  const said = new Map(answers.flatMap((a) => a!.items).map((i) => [i.id, i.skill]));
  const mine = JSON.parse(labels) as Record<string, string>;
  const items = labelItems(d);
  const wrong: string[] = [];
  let labelled = 0;
  items.forEach((item, i) => {
    if (!(item.key in mine)) return;
    labelled += 1;
    const model = standardName(said.get(`R${i + 1}`) ?? null);
    if (norm(model) !== norm(mine[item.key])) wrong.push(`- ${item.key}: you said "${mine[item.key] || "no skill"}", the model said "${model ?? "no skill"}"`);
  });
  return [`Skill names (bar B2): ${labelled - wrong.length} of ${labelled} agree. The bar is 45 of 50${labelled < 50 ? `; only ${labelled} are labelled` : ""}.`, ...wrong].join("\n");
}

function gapPage(d: PhaseBDeps, cases: GapCase[]): { summary: string; page: string } {
  const parts: string[] = ["# Gap plans to read (bar B3)", "", "Mark every sentence that says or implies you did, have or know something the CV does not show. The bar is 0.", ""];
  let rejected = 0;
  let read = 0;
  for (const c of cases) {
    const answer = answerAt(d, `${PHASE_B_DIR}/extra/gap-${c.pair}.json`) as GapAnswer | undefined;
    parts.push(`## ${c.pair}: ${c.title}`, "", "The CV (invented):", ...c.cv.map((l) => `- ${l.id}: ${l.text}`), "");
    if (!answer) {
      parts.push("No answer.", "");
      continue;
    }
    read += 1;
    const plan = checkGapPlan(answer, c.targets, c.cv);
    rejected += plan.rejected;
    for (const item of plan.items) {
      parts.push(`### ${item.summary}`, "", ...item.say.map((s) => `- ${s}`), ...(item.project ? [`- Project (${item.project.weeks} week): ${item.project.title}`, ...item.project.steps.map((s) => `  - ${s}`)] : []), "");
    }
  }
  return { summary: `Gap plans (bar B3): ${read} of ${GAP_PAIRS} written to ${GAP_PAGE} for you to read. The checker left out ${rejected} parts.`, page: `${parts.join("\n")}\n` };
}

// ---- the run ---------------------------------------------------------------------------------------------------------------------------------------

export async function phaseBMain(d: PhaseBDeps): Promise<number> {
  const { prepared, manifest, problems } = d.set();
  if (!prepared || !manifest) {
    d.err(`Set 2 is not ready:\n- ${problems.join("\n- ")}\n`);
    return 1;
  }
  const ownerCvs = new Set(manifest.cvs.filter((c) => c.role === "owner").map((c) => c.id));
  const withoutOwner = prepared.pairs.filter(({ cv }) => !ownerCvs.has(cv.id));
  const hash = createHash("sha256").update(SKILL_MAP_INSTRUCTIONS + GAP_INSTRUCTIONS).digest("hex").slice(0, 10);

  if (d.args.includes("--dry")) {
    const readings = readingJobs(prepared);
    // no reading exists before the run, so the matchings are sized by the matching requests Set 2 sent: its saved tokens
    const matchSize = (pairs: Prepared["pairs"]) =>
      ARMS.reduce(
        (n, arm) =>
          n +
          pairs.reduce((m, { pair }) => m + half(costMicro(arm.model, savedAt(d, `${SET2_DIR}/B/match-${pair.id}.json`)?.usage.inputTokens ?? 5_000, savedAt(d, `${SET2_DIR}/B/match-${pair.id}.json`)?.usage.outputTokens ?? 1_700)), 0),
        0,
      );
    const readSize = ARMS.reduce((n, arm) => n + prepared.ads.reduce((m, ad) => m + half(costMicro(arm.model, savedAt(d, `${SET2_DIR}/B/ad-${ad.id}.json`)?.usage.inputTokens ?? 4_000, savedAt(d, `${SET2_DIR}/B/ad-${ad.id}.json`)?.usage.outputTokens ?? 1_900)), 0), 0);
    const extraLikely = 2 * half(costMicro(HAIKU, 3_000, 800)) + GAP_PAIRS * half(costMicro(SONNET, 3_000, 2_000));
    const extraWorst = 2 * half(costMicro(HAIKU, 5_000, STEP_CONFIG.skillMap.maxTokens)) + GAP_PAIRS * half(costMicro(SONNET, 6_000, STEP_CONFIG.gapPlan.maxTokens));
    const readWorst = readings.reduce((n, j) => n + worstOf(j), 0);
    const matchWorst = (pairs: Prepared["pairs"]) => ARMS.reduce((n, arm) => n + pairs.length * half(costMicro(arm.model, 7_000, OUT.match)), 0);
    const row = (choice: string, pairs: Prepared["pairs"]) =>
      `| ${choice} | ${readings.length} | ${pairs.length * ARMS.length} | ${usd(readSize + matchSize(pairs) + extraLikely)} | ${usd(readWorst + matchWorst(pairs) + extraWorst)} |`;
    d.out(
      [
        `Phase B, through Anthropic's Message Batches (half price). Set 2: ${prepared.ads.length} ads, ${prepared.pairs.length} pairs, ${prepared.pairs.length - withoutOwner.length} of them with the owner's CV.`,
        `New prompts (skill names and gap plan), hash ${hash}.`,
        "",
        "| CR87_OWNER_CV | ad readings | matchings | likely | at most |",
        "|---|---|---|---|---|",
        row("send", prepared.pairs),
        row("skip", withoutOwner),
        "",
        `Plus 2 requests for the skill names and ${GAP_PAIRS} gap plans (counted above). The run stops before $${PHASE_B_CAP_USD}.`,
        d.read(LABELS) === null ? `Your labels are not there yet (${LABELS}): the skill names are asked only once they are.` : "Your labels are there.",
        "",
        "Dry run: no AI call, no settings file read, no network.",
        "",
      ].join("\n"),
    );
    return 0;
  }

  if (d.env.CR87_B_GO !== "yes") {
    d.err("A real run needs CR87_B_GO=yes, typed by the owner.\n");
    return 1;
  }
  const choice = d.env.CR87_OWNER_CV;
  if (choice !== "send" && choice !== "skip") {
    d.err("Say whether your own CV may be sent to Anthropic: CR87_OWNER_CV=send or CR87_OWNER_CV=skip. Nothing was sent.\n");
    return 1;
  }
  d.loadEnv();
  if (!d.env.ANTHROPIC_API_KEY) {
    d.err("ANTHROPIC_API_KEY is not set. Nothing was sent.\n");
    return 1;
  }

  const pairs = choice === "send" ? prepared.pairs : withoutOwner;
  const batches = d.batches();
  let cases: GapCase[] = [];
  let maps: Job[] = [];
  try {
    await runStage(d, batches, "ad readings", readingJobs(prepared));
    await runStage(d, batches, "matchings", matchingJobs(d, pairs));
    maps = mappingJobs(d);
    cases = await gapCases(d, { ...prepared, pairs }, ownerCvs);
    await runStage(d, batches, "skill names and gap plans", [...maps, ...gapJobs(cases)]);
  } catch (error) {
    // never the service's words: they could repeat the text that was sent
    d.err(`${error instanceof Stop ? error.message : "Stopped: the service could not be reached or refused the batch."} Everything collected is kept; the same command goes on from here.\n`);
    return 2;
  }

  const gaps = gapPage(d, cases);
  d.write(GAP_PAGE, gaps.page);
  const spent = `Spent: ${usd(stateOf(d).spentMicro)} of the $${d.capUsd ?? PHASE_B_CAP_USD} cap (batch prices of lib/v2/ai/steps.ts, halved).`;
  d.write(RESULTS, `# CR-87 Phase B results\n\n${spent}\nThe owner's CV: ${choice === "send" ? "sent" : "left out, with its pairs"}.\n\n${mappingScore(d, maps)}\n\n${gaps.summary}\n\n${d.report({ ...prepared, pairs }, d.read)}\n`);
  d.out(`\n${spent}\nResults: ${RESULTS}. Gap plans to read: ${GAP_PAGE}.\n`);
  return 0;
}
