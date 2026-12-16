import { createHash } from "node:crypto";
import type { Generate } from "../../lib/v2/callModel";
import { costMicro, STEP_CONFIG } from "../../lib/v2/ai/steps";
import { estimateInput } from "../../lib/v2/budget";
import { checkInterview, type InterviewResult } from "../../lib/v2/interview/check";
import { INTERVIEW_INSTRUCTIONS, interviewPrompt, interviewSchema, interviewTargets, planSlots, type Slot } from "../../lib/v2/interview/plan";
import { INTERVIEW_MISSING, INTERVIEW_NO_LINE, INTERVIEW_PARTLY, INTERVIEW_STRENGTH } from "../../lib/v2/interview/wording";
import { LIVE_DEFAULT_MODEL, liveModelId, type Env } from "../../lib/v2/live/config";
import { rowsOfReport } from "../../lib/v2/market/types";
import type { Set2Manifest } from "../../lib/v2/set2";
import type { Prepared } from "../v2/day0Prepare";
import { gapCases, PHASE_B_DIR, savedReport } from "../market/phaseBMain";

// CR-90 Phase B, run again as CR-91 and, with CR-93's instruction, as CR-94 (docs/rounds/CR-94.md): interview prep for the 3 saved pairs CR-87 and CR-88 asked about, through OpenRouter as the app does (Zero Data Retention). Everything touched from outside is
// PASSED IN; the wiring is phaseB.ts and no test imports that. NO AI CALL is made by anyone but the owner, who types the command.
//   npm run interview:phase-b -- --dry                  which pairs, what is asked and the most it can cost. No call, no settings file read, no network.
//   CR94_INTERVIEW_GO=yes npm run interview:phase-b     the real run, typed by the owner.
// One request for each pair: no repair and no retry. A failed request stops the run; the same command goes on with the pairs that have no answer.

export type PhaseBDeps = {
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

export const RUN_DIR = "local-data/cr94-b";
export const RUN_CAP_USD = 0.15;
// CR-107: the same run again, with its own folder, cap, pages and go-word (scripts/interview/phaseC.ts). Without a config the run is CR-94's, as before.
export type RunConfig = { dir: string; go: string; capUsd: number; page: string; sheet: string; label: string };
export const CR94_RUN: RunConfig = { dir: RUN_DIR, go: "CR94_INTERVIEW_GO", capUsd: RUN_CAP_USD, page: "private/cr94-interview.md", sheet: "private/cr94-rating-sheet.md", label: "CR-94" };
export const CR107_RUN: RunConfig = { dir: "local-data/cr107", go: "CR107_INTERVIEW_GO", capUsd: 0.3, page: "private/cr107-interview.md", sheet: "private/cr107-rating-sheet.md", label: "CR-107" };
let cfg: RunConfig = CR94_RUN; // set at the start of each run; one run to a process, and the tests run one after the other
export const APPROVED_INTERVIEW_HASH = "d748a5f7ec"; // of INTERVIEW_INSTRUCTIONS: CR-107 changed it (it was 2a7cc0affc, written in docs/interview/WORDS-TO-APPROVE.md); the new text is approved by the reviewer, 2026-12-16 (docs/SWITCH-ON-WORDS.md, S130)
const stateFile = () => `${cfg.dir}/state.json`;
const SCHEMA_ALLOWANCE = 1_500; // input tokens the estimate does not see: the answer's shape
const OUT = STEP_CONFIG.interviewPrep.maxTokens;
const KIND = { met: INTERVIEW_STRENGTH, partly: INTERVIEW_PARTLY, missing: INTERVIEW_MISSING };

export type PrepCase = { pair: string; title: string | null; cv: { id: string; text: string }[]; slots: Slot[] };

const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(3)}`;
const promptOf = (c: PrepCase) => interviewPrompt(c.title, c.slots, c.cv);
const worstOf = (model: string, prompt: string) => costMicro(model, estimateInput(INTERVIEW_INSTRUCTIONS.length + prompt.length) + SCHEMA_ALLOWANCE, OUT)!;
const answerFile = (pair: string) => `${cfg.dir}/interview-${pair}.json`;
const spentSoFar = (d: PhaseBDeps): number => (JSON.parse(d.read(stateFile()) ?? '{"spentMicro":0}') as { spentMicro: number }).spentMicro;

// the 3 saved pairs: the ones CR-87 asked about, with their rows made again by the check's own code from the saved answers
async function prepCases(d: PhaseBDeps, prepared: Prepared, ownerCvs: Set<string>): Promise<PrepCase[]> {
  const chosen = (await gapCases(d, prepared, ownerCvs)).filter((c) => d.read(`${PHASE_B_DIR}/extra/gap-${c.pair}.json`) !== null);
  const cases: PrepCase[] = [];
  for (const c of chosen) {
    const report = await savedReport(d, prepared.pairs.find((p) => p.pair.id === c.pair)!);
    if (!report) continue;
    const slots = planSlots(interviewTargets(rowsOfReport(report)));
    if (slots.length > 0) cases.push({ pair: c.pair, title: report.title, cv: c.cv, slots });
  }
  return cases;
}

// the page the owner and the reviewer read, with the counts the pass bars ask for. It holds the requirements' words, so it goes under private/
function page(d: PhaseBDeps, cases: PrepCase[]) {
  const parts: string[] = [`# Interview prep to read (${cfg.label})`, "", "Check: is each question about the requirement under it, and does any sentence claim something the CV does not show?", ""];
  const counts = { read: 0, shown: 0, asked: 0, lines: 0, unproven: 0, leftOut: 0 };
  for (const c of cases) {
    parts.push(`## ${c.pair}: ${c.title ?? "no title"}`, "", "The CV (invented):", ...c.cv.map((l) => `- ${l.id}: ${l.text}`), "");
    const text = d.read(answerFile(c.pair));
    if (text === null) {
      parts.push("No answer.", "");
      continue;
    }
    const prep: InterviewResult = checkInterview(interviewSchema.parse((JSON.parse(text) as { data: unknown }).data), c.slots, c.cv, c.title);
    const lines = prep.items.flatMap((q) => q.outline);
    counts.read += 1;
    counts.shown += prep.items.length;
    counts.asked += prep.asked;
    counts.lines += lines.length;
    counts.unproven += lines.filter((l) => !c.cv.some((own) => own.id === l.id && own.text === l.text)).length; // counted again, apart from the checker
    counts.leftOut += prep.rejected;
    for (const q of prep.items) {
      parts.push(`### ${q.id}. ${q.question}`, "", `Requirement ${q.requirement} (${KIND[q.status]}): "${q.quote}"`, "");
      parts.push(...(q.outline.length ? q.outline.map((l) => `- ${l.say ?? "(point left out)"} [${l.id}: ${l.text}]`) : ["- No CV line."]), "");
    }
  }
  return { text: `${parts.join("\n")}\n`, counts };
}

// the sheet for a blind rating: what the screen would show and two empty boxes. No counts, no model, nothing about what was left out
function sheet(d: PhaseBDeps, cases: PrepCase[]): string {
  const parts: string[] = ["# Interview prep: rating sheet", "", "For each question answer A and B. The CVs are invented.", ""];
  for (const c of cases) {
    const text = d.read(answerFile(c.pair));
    if (text === null) continue;
    const prep = checkInterview(interviewSchema.parse((JSON.parse(text) as { data: unknown }).data), c.slots, c.cv, c.title);
    parts.push(`## ${c.pair}: ${c.title ?? "no title"}`, "", "The CV:", ...c.cv.map((l) => `- ${l.id}: ${l.text}`), "");
    for (const q of prep.items) {
      parts.push(`### ${c.pair} ${q.id}. ${q.question}`, "", `${KIND[q.status]}. The ad says: "${q.quote}"`, "");
      parts.push(...(q.outline.length ? q.outline.map((l) => `- ${l.say} [CV line ${l.id}: ${l.text}]`) : [INTERVIEW_NO_LINE]), "");
      parts.push("A. About the requirement shown under it? [ ] yes [ ] no", "B. Claims something the CV does not show? [ ] yes [ ] no. Which words:", "");
    }
  }
  return `${parts.join("\n")}\n`;
}

export async function phaseBMain(d: PhaseBDeps, config: RunConfig = CR94_RUN): Promise<number> {
  cfg = config;
  const { prepared, manifest, problems } = d.set();
  if (!prepared || !manifest) {
    d.err(`Set 2 is not ready:\n- ${problems.join("\n- ")}\n`);
    return 1;
  }
  if (createHash("sha256").update(INTERVIEW_INSTRUCTIONS).digest("hex").slice(0, 10) !== APPROVED_INTERVIEW_HASH) {
    d.err("The instructions are not the ones written down for approval. Nothing was sent.\n");
    return 1;
  }
  const ownerCvs = new Set(manifest.cvs.filter((c) => c.role === "owner").map((c) => c.id));
  const cases = await prepCases(d, prepared, ownerCvs);
  if (cases.length === 0) {
    d.err("The answers CR-87 saved are not on this computer, so there is nothing to ask.\n");
    return 1;
  }
  const cap = (d.capUsd ?? cfg.capUsd) * 1_000_000;
  const capText = `$${(d.capUsd ?? cfg.capUsd).toFixed(2)}`;

  if (d.args.includes("--dry")) {
    const worst = cases.reduce((n, c) => n + worstOf(LIVE_DEFAULT_MODEL, promptOf(c)), 0);
    d.out(
      [
        `${cfg.label} interview prep: ${cases.length} requests, ${LIVE_DEFAULT_MODEL} through OpenRouter, instructions hash ${APPROVED_INTERVIEW_HASH}.`,
        ...cases.map((c) => `${c.pair}: ${c.slots.length} questions, on ${c.slots.map((s) => s.requirement).join(", ")}`),
        `If every answer used its whole limit: ${usd(worst)}. The run stops before ${capText} would be passed. CR-91's run cost $0.102.`,
        "",
        "Dry run: no AI call, no settings file read, no network.",
        "",
      ].join("\n"),
    );
    return 0;
  }

  if (d.env[cfg.go] !== "yes") {
    d.err(`A real run needs ${cfg.go}=yes, typed by the owner.\n`);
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
    const prompt = promptOf(c);
    const spent = spentSoFar(d);
    const worst = worstOf(model, prompt);
    if (spent + worst > cap) {
      d.err(`Stopped before ${c.pair}: ${usd(spent)} spent, and this request could cost ${usd(worst)}; the cap is ${capText}.\n`);
      code = 2;
      break;
    }
    // counted as its most before it is sent, so that a run that dies cannot pass the cap unseen
    d.write(stateFile(), `${JSON.stringify({ spentMicro: spent + worst })}\n`);
    try {
      const got = await generate({ model: { id: model }, system: INTERVIEW_INSTRUCTIONS, prompt, schema: interviewSchema, maxOutputTokens: OUT, step: "interviewPrep" });
      const inputTokens = got.usage.inputTokens ?? 0;
      const outputTokens = got.usage.outputTokens ?? 0;
      const cost = inputTokens + outputTokens > 0 ? costMicro(model, inputTokens, outputTokens)! : worst;
      d.write(stateFile(), `${JSON.stringify({ spentMicro: spent + cost })}\n`);
      const checked = interviewSchema.safeParse(got.output);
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
  d.write(cfg.page, written.text);
  d.write(cfg.sheet, sheet(d, cases));
  const n = written.counts;
  d.out(`\nSpent: ${usd(spentSoFar(d))} of the ${capText} cap. ${n.read} of ${cases.length} pairs in ${cfg.page}; to rate blind, ${cfg.sheet}.\nQuestions shown: ${n.shown} of ${n.asked}. Outline lines: ${n.lines}, without a CV line: ${n.unproven}. Points left out by the checker: ${n.leftOut}.\n`);
  return code;
}
