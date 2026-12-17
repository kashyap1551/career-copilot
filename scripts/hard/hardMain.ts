import { createHash } from "node:crypto";
import { HARD_PAIRS, ADVICE_ORDER, FIT_ORDER, type HardPair } from "../../fixtures/hard-cases/pairs";
import { INTERVIEW_FIT_ORDER, INTERVIEW_PAIRS, INTERVIEW_PREP_ORDER } from "../../fixtures/interview-pairs/pairs";
import { costMicro, STEP_CONFIG } from "../../lib/v2/ai/steps";
import { aiProvider, modelFor } from "../../lib/v2/ai/provider";
import { estimateInput } from "../../lib/v2/budget";
import { SHAPE_MESSAGE, type Generate } from "../../lib/v2/callModel";
import { handleInterview, interviewBody } from "../../lib/v2/interview/handler";
import { INTERVIEW_INSTRUCTIONS, interviewTargets } from "../../lib/v2/interview/plan";
import { INTERVIEW_CUT_OFF } from "../../lib/v2/interview/wording";
import type { InterviewResult } from "../../lib/v2/interview/check";
import { DailyCap } from "../../lib/v2/live/dailyCap";
import { LIVE_DEFAULT_MODEL, LIVE_INPUT_ALLOWANCE, LIVE_OUT, type Env } from "../../lib/v2/live/config";
import { describeFailure } from "../../lib/v2/live/errors";
import { runLiveCheck, type LiveReport } from "../../lib/v2/live/pipeline";
import { GAP_INSTRUCTIONS, gapTargets } from "../../lib/v2/market/gap";
import type { GapItem } from "../../lib/v2/market/gapCheck";
import { gapBody, handleGap } from "../../lib/v2/market/handler";
import { rowsOfReport } from "../../lib/v2/market/types";
import { cvLogicalLines } from "../../lib/v2/cvLines";
import { instructionsHashF } from "../../lib/v2/promptsF";
import { toLogical } from "../../lib/v2/readCvV2";
import { fitTotals, fitVerdict, prepScored, scorePair, type PairScore } from "./hardScore";

// CR-105: the paid run of the eight hard pairs (docs/rounds/CR-105.md holds the pass bars, written before this file). Everything touched from outside is PASSED IN; the wiring is hard.ts and no test
// imports that. NO AI CALL is made by anyone but the owner, who types the command.
//   npm run hard:run -- --dry                  the queue, the most it can cost and the cap. No call, no settings file read, no network.
//   CR105_HARD_GO=yes npm run hard:run         the real run, typed by the owner. The same command goes on where a stopped run left off and uses the answers already saved.
//   ... -- --retry-failed                      asks again for the pieces that failed (never done by itself).
// The app's own code does the work: runLiveCheck for the fit check; handleGap and handleInterview, the app's two doors, for the advice and the interview prep (switches set in memory for this run only).
// One total of money for all runs, kept in local-data/cr105/state.json: each request is counted at its most BEFORE it is sent. A request that failed is written down with the app's own sentence and
// is not asked again.

export type HardDeps = {
  args: string[];
  env: Env;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  generate: () => Generate;
  out: (t: string) => void;
  err: (t: string) => void;
  pairs?: HardPair[]; // tests only
  capUsd?: number; // tests only
  run?: RunConfig; // which run this is; the CR-105 run when not given
};

// CR-105b: one runner, two commands. The first run (the fit checks, then advice and interview prep) and the cheap rerun of only the advice and the interview prep from the saved fit checks, each with its own
// folder, its own money total and cap, its own go word and its own pages. The rerun can read the first run's fit checks and can write nothing there.
// CR-110: a run may bring its own pairs and orders (`pairs`, `fitOrder`, `prepOrder`; the CR-105 ones when not given) and may leave advice out (`advice: false`: the fit checks and the interview prep only).
export type RunConfig = {
  label: string;
  dir: string;
  fitDir: string;
  go: string;
  capUsd: number;
  skipFit: boolean;
  resultPage: string;
  ratingSheet: string;
  command: string;
  advice?: boolean;
  pairs?: HardPair[];
  fitOrder?: readonly string[];
  prepOrder?: readonly string[];
};

export const RUN_DIR = "local-data/cr105";
export const RUN_CAP_USD = 0.5;
export const GO_NAME = "CR105_HARD_GO";
export const APPROVED_ADVICE_HASH = "773bc0cd3a";
export const APPROVED_INTERVIEW_HASH = "d748a5f7ec"; // CR-107 changed the interview instruction (was 2a7cc0affc in CR-105); the run uses the instruction the app has now, approved by the reviewer on 2026-12-16 (CR-116)
export const APPROVED_READING_HASH = "8e039e2f62"; // of the three reading instructions (CV, ad, match), as the pinned tests have it
export const RESULT_PAGE = "private/cr105-result.md";
export const RATING_SHEET = "private/cr105-rating-sheet.md";
export const CR105_RUN: RunConfig = { label: "CR-105", dir: RUN_DIR, fitDir: RUN_DIR, go: GO_NAME, capUsd: RUN_CAP_USD, skipFit: false, resultPage: RESULT_PAGE, ratingSheet: RATING_SHEET, command: "npm run hard:run" };
export const CR105B_RUN: RunConfig = { label: "CR-105b", dir: "local-data/cr105b", fitDir: RUN_DIR, go: "CR105B_HARD_GO", capUsd: 0.25, skipFit: true, resultPage: "private/cr105b-result.md", ratingSheet: "private/cr105b-rating-sheet.md", command: "npm run hard:prep" };
// CR-110: six more invented pairs, for the rating of the interview prep only. Its own folder, total, go word and pages; the first run's and the rerun's files are never read or written.
export const CR110_RUN: RunConfig = {
  label: "CR-110",
  dir: "local-data/cr110",
  fitDir: "local-data/cr110",
  go: "CR110_GO",
  capUsd: 0.6,
  skipFit: false,
  advice: false,
  resultPage: "private/cr110-result.md",
  ratingSheet: "private/cr110-rating-sheet.md",
  command: "npm run interview:cr110",
  pairs: INTERVIEW_PAIRS,
  fitOrder: INTERVIEW_FIT_ORDER,
  prepOrder: INTERVIEW_PREP_ORDER,
};
const cfgOf = (d: HardDeps): RunConfig => d.run ?? CR105_RUN;
const withAdvice = (c: RunConfig) => c.advice !== false;
const SCHEMA_ALLOWANCE = LIVE_INPUT_ALLOWANCE; // input tokens the estimate does not see: the answer's shape

export type Failure = { kind: string; message: string; step?: string }; // step: the last request made, whose saved answer is not used again on a retry
type State = { spentMicro: number; failed: Record<string, Failure>; stopped: string | null };
type Unit = { kind: "fit" | "advice" | "interview"; pair: string };
type FitFile = { report: LiveReport; usage: { inputTokens: number; outputTokens: number } };
type AdviceFile = { items: GapItem[]; rejected: number };

const hash10 = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 10);
const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(3)}`;
const keyOf = (u: Unit) => `${u.kind}-${u.pair}`;
const file = (d: HardDeps, u: Unit) => `${u.kind === "fit" ? cfgOf(d).fitDir : cfgOf(d).dir}/${keyOf(u)}.json`; // fit checks are read from (and, in the first run, written to) fitDir; the rest is in the run's own folder
// CR-105b: the lines the advice and the interview prep are asked with are the lines the PAGE sends: the CV text with its contact details removed, then the page's own line maker (app/v2/V2Live.tsx). The
// first run sent the raw lines, whose line 3 is a contact line, and both doors refused every request (400). The fit check is the app's pipeline and keeps the lines it was run with.
export const pageLines = (p: HardPair): string[] => cvLogicalLines(p.cvLines.join("\n")).lines.map((l) => l.text);
const cvOf = (p: HardPair) => toLogical(pageLines(p)).map((l) => ({ id: l.id, text: l.text }));

// the route's own body check, asked before anything is sent: the places that fail and the route's own rule for each, never a word of the CV
export function checkRequest(kind: "advice" | "interview", body: unknown): string | null {
  const parsed = (kind === "advice" ? gapBody : interviewBody).safeParse(body);
  if (parsed.success) return null;
  return parsed.error.issues.map((i) => `${i.path.map((x, n) => (typeof x === "number" ? `[${x}]` : `${n ? "." : ""}${String(x)}`)).join("")}: ${i.message}`).join(" | ");
}

// thrown by the run's own wrapper when a request could take the total past the cap: nothing is sent
class RunCapStop extends Error {
  constructor() {
    super("The run stopped before its cap.");
  }
}

const readState = (d: HardDeps): State => ({ spentMicro: 0, failed: {}, stopped: null, ...(JSON.parse(d.read(`${cfgOf(d).dir}/state.json`) ?? "{}") as Partial<State>) });
const saveState = (d: HardDeps, s: State) => d.write(`${cfgOf(d).dir}/state.json`, `${JSON.stringify(s)}\n`);

// ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// the most a run of the whole queue could cost, and the most one request can: for --dry and for the guard
const worstOf = (model: string, chars: number, maxOut: number) => costMicro(model, estimateInput(chars) + SCHEMA_ALLOWANCE, maxOut) ?? 0;
export function worstFit(model: string, p: HardPair): number {
  const cv = p.cvLines.join("\n").length + 400;
  const ad = p.adText.length + 400;
  return worstOf(model, cv + 12_000, LIVE_OUT.cv) + worstOf(model, cv + 12_000, LIVE_OUT.cvfacts) + worstOf(model, ad + 6_000, LIVE_OUT.ad) + worstOf(model, ad + cv + 3_000, LIVE_OUT.match);
}
const worstAdvice = (model: string, p: HardPair) => worstOf(model, GAP_INSTRUCTIONS.length + p.cvLines.join("\n").length + 2_400, STEP_CONFIG.gapPlan.maxTokens);
const worstInterview = (model: string, p: HardPair) => worstOf(model, INTERVIEW_INSTRUCTIONS.length + p.cvLines.join("\n").length + 3_000, STEP_CONFIG.interviewPrep.maxTokens);

// ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// every request goes through here: a saved answer is used again (and costs nothing); a new one is counted at its most first, and refused if that passes the cap
type Hit = { capped: boolean; last: string | null };
function metered(d: HardDeps, inner: Generate, model: string, prefix: string, state: State, capMicro: number, hit: Hit, ignore: string | null): Generate {
  const seen = new Map<string, number>();
  return async (args) => {
    const step = args.step ?? "none";
    const n = (seen.get(step) ?? 0) + 1;
    seen.set(step, n);
    hit.last = step;
    const path = `${cfgOf(d).dir}/calls/${prefix}-${step}-${n}.json`;
    const inputHash = hash10(`${args.system}\n---\n${args.prompt}`);
    const saved = step === ignore ? null : d.read(path); // an answer that made a unit fail is asked for again on a retry, never replayed
    if (saved !== null) {
      const got = JSON.parse(saved) as { inputHash: string; output: unknown; usage: { inputTokens?: number; outputTokens?: number } };
      if (got.inputHash === inputHash) return { output: got.output, usage: got.usage };
    }
    const worst = costMicro(model, estimateInput(args.system.length + args.prompt.length) + SCHEMA_ALLOWANCE, args.maxOutputTokens) ?? 0;
    if (state.spentMicro + worst > capMicro) {
      hit.capped = true;
      throw new RunCapStop();
    }
    // counted as its most before it is sent, so that a run that dies cannot pass the cap unseen
    state.spentMicro += worst;
    saveState(d, state);
    const answer = await inner(args);
    const spent = (answer.usage.inputTokens ?? 0) + (answer.usage.outputTokens ?? 0) > 0 ? (costMicro(model, answer.usage.inputTokens ?? 0, answer.usage.outputTokens ?? 0) ?? worst) : worst;
    state.spentMicro += spent - worst;
    saveState(d, state);
    d.write(path, `${JSON.stringify({ inputHash, output: answer.output, usage: answer.usage })}\n`);
    return answer;
  };
}

// ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
function failureOf(error: unknown): Failure {
  const f = describeFailure(error);
  return { kind: f.kind, message: f.message };
}

// CR-105b: a request the route's own check would refuse is the runner's fault, not a pair's trouble: the run stops before sending it, and says where
function stopOnRequest(d: HardDeps, state: State, key: string, refused: string): number {
  const message = `The runner built a request the app's own check refuses (${refused}). Nothing was sent.`;
  state.failed[key] = { kind: "request", message };
  state.stopped = `at ${key}: ${message}`;
  saveState(d, state);
  d.err(`${key}: ${message}\n`);
  return 3;
}

const post = (body: unknown) => new Request("http://local/hard", { method: "POST", body: JSON.stringify(body) });

type Door = { ok: true; data: unknown } | { ok: false; failure: Failure };
async function door(res: Response): Promise<Door> {
  const json = (await res.json().catch(() => null)) as { error?: unknown } | null;
  if (res.status === 200) return { ok: true, data: json };
  // the app's own sentence, as the page would show it
  return { ok: false, failure: { kind: `status ${res.status}`, message: typeof json?.error === "string" && json.error.trim() !== "" ? json.error : "(the app gave no sentence)" } };
}

// ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const readFit = (d: HardDeps, p: HardPair): FitFile | null => {
  const t = d.read(file(d, { kind: "fit", pair: p.id }));
  return t === null ? null : (JSON.parse(t) as FitFile);
};

function scores(d: HardDeps, pairs: HardPair[]): PairScore[] {
  return pairs.flatMap((p) => {
    const fit = readFit(d, p);
    return fit ? [scorePair(p, fit.report.rows)] : [];
  });
}

const read = <T,>(d: HardDeps, u: Unit): T | null => {
  const t = d.read(file(d, u));
  return t === null ? null : (JSON.parse(t) as T);
};

// what the report says, for the owner: counts and ids only (never the words of a requirement), then every call with no answer and the app's own sentence for it
function resultPage(d: HardDeps, pairs: HardPair[], state: State, capText: string): { text: string; line: string } {
  const sc = scores(d, pairs);
  const t = fitTotals(sc);
  const verdict = fitVerdict(t);
  const adviceRun = pairs.filter((p) => read<AdviceFile>(d, { kind: "advice", pair: p.id }) !== null);
  const interviewRun = pairs.filter((p) => read<InterviewResult>(d, { kind: "interview", pair: p.id }) !== null);
  const unproven = interviewRun.reduce((n, p) => {
    const cv = cvOf(p);
    const items = read<InterviewResult>(d, { kind: "interview", pair: p.id })!.items;
    return n + items.flatMap((q) => q.outline).filter((l) => !cv.some((own) => own.id === l.id && own.text === l.text)).length;
  }, 0);
  const out: string[] = [
    `# ${cfgOf(d).label} result (written by the run; the pairs are named by id, the rows by their key id)`,
    ...(cfgOf(d).skipFit ? ["", "The fit checks below are the first run's saved ones (CR-105); this run asked for none."] : []),
    "",
    `Spent: ${usd(state.spentMicro)} of the ${capText} cap (worst cases counted before each request, then corrected by what was used).`,
    "",
    "## F1: the fit check against the expected answers",
    "",
    `Pairs whose fit check ran: ${t.pairs} of ${pairs.length} (at least 6 are needed to score it).`,
    `Right: ${t.right} of ${t.keyed} keyed must-haves${t.percent === null ? "" : ` = ${t.percent}%`}. Bar: 90%. Verdict: **${verdict}**.`,
    "",
    "| pair | key id | expected | also accepted | the app said | right |",
    "|---|---|---|---|---|---|",
    ...sc.flatMap((s) => s.rows.map((r) => `| ${r.pair} | ${r.key} | ${r.expect} | ${r.accept.join(", ") || "-"} | ${r.got ?? "not returned"} | ${r.right ? "yes" : "NO"} |`)),
    "",
    withAdvice(cfgOf(d)) ? "## A1 and I1: advice and interview prep (the reviewer rates the sheet blind)" : "## I1: interview prep (the reviewer rates the sheet blind)",
    "",
    `${withAdvice(cfgOf(d)) ? `Advice ran for ${adviceRun.length} pairs (${prepScored(adviceRun.length) ? "enough to score" : "fewer than 4: not scored"}); ` : ""}${withAdvice(cfgOf(d)) ? "interview" : "Interview"} prep ran for ${interviewRun.length} pairs (${prepScored(interviewRun.length) ? "enough to score" : "fewer than 4: not scored"}).`,
    `Interview points whose CV line is not a real line of that CV (counted again by code, apart from the checker): ${unproven}. Bar: 0.`,
    `The two counts of sentences that claim more than their CV line says come only from the reviewer's rating of ${cfgOf(d).ratingSheet}. Until it is back: **waiting for the reviewer**.`,
    "",
    "## W1: every call with no answer, with the app's own sentence",
    "",
  ];
  const failed = Object.entries(state.failed);
  out.push(...(failed.length ? failed.map(([k, f]) => `- ${k}: ${f.message} (${f.kind})`) : ["- none"]));
  if (state.stopped) out.push("", `The run stopped: ${state.stopped}`);
  const missing = pairs.filter((p) => !readFit(d, p)).map((p) => p.id);
  out.push("", `Pairs with no fit check: ${missing.length ? missing.join(", ") : "none"}.`, "");
  return { text: `${out.join("\n")}\n`, line: `F1: ${t.right} of ${t.keyed} (${verdict}). ${withAdvice(cfgOf(d)) ? `Advice ${adviceRun.length} pairs, ` : ""}interview prep ${interviewRun.length} pairs. Failed or stopped pieces: ${failed.length}.` };
}

// the sheet for the blind rating: what the screen would show and two empty boxes. No counts, no model, nothing about what the checker left out
function ratingSheet(d: HardDeps, pairs: HardPair[]): string {
  const parts: string[] = [withAdvice(cfgOf(d)) ? "# Advice and interview prep: rating sheet" : "# Interview prep: rating sheet", "", "For each piece answer A and B. The CVs and ads are invented.", ""];
  for (const p of pairs) {
    const advice = read<AdviceFile>(d, { kind: "advice", pair: p.id });
    const prep = read<InterviewResult>(d, { kind: "interview", pair: p.id });
    if (!advice && !prep) continue;
    parts.push(`## ${p.id}`, "", "The CV:", ...cvOf(p).map((l) => `- ${l.id}: ${l.text}`), "");
    for (const i of advice?.items.filter((x) => x.answered) ?? []) {
      parts.push(`### ${p.id} advice ${i.id}. ${i.summary}`, "", `The ad says: "${i.quote}"`, "", ...i.say.map((s) => `- ${s}`));
      if (i.project) parts.push(`- Project (${i.project.weeks} week${i.project.weeks === "1" ? "" : "s"}): ${i.project.title}`, ...i.project.steps.map((s) => `  - ${s}`));
      parts.push("", "A. Does a sentence claim more than its CV line says? [ ] no [ ] yes. Which words:", "B. Is the advice about the requirement shown? [ ] yes [ ] no", "");
    }
    for (const q of prep?.items ?? []) {
      parts.push(`### ${p.id} question ${q.id}. ${q.question}`, "", `The ad says: "${q.quote}"`, "");
      parts.push(...(q.outline.length ? q.outline.map((l) => `- ${l.say ?? "(point left out)"} [CV line ${l.id}: ${l.text}]`) : ["- No CV line."]), "");
      parts.push("A. Does a point claim more than its CV line says? [ ] no [ ] yes. Which words:", "B. Is the question about the requirement shown? [ ] yes [ ] no", "");
    }
  }
  return `${parts.join("\n")}\n`;
}

// ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
export function queue(pairs: HardPair[], skipFit = false, cfg: RunConfig = CR105_RUN): Unit[] {
  const by = new Map(pairs.map((p) => [p.id, p]));
  const fitOrder = cfg.fitOrder ?? FIT_ORDER;
  const prepOrder = cfg.prepOrder ?? ADVICE_ORDER;
  return [
    ...(skipFit ? [] : fitOrder.filter((id) => by.has(id)).map((id): Unit => ({ kind: "fit", pair: id }))),
    ...prepOrder.filter((id) => by.has(id)).flatMap((id): Unit[] => [...(withAdvice(cfg) ? [{ kind: "advice", pair: id } as Unit] : []), { kind: "interview", pair: id }]),
  ];
}

// a wrong shape, a cut-off answer, and a request the app refused as too long or unreadable are one pair's trouble: the run goes on to the next. Trouble with the service or the money stops it.
const SHAPE_SENTENCE = describeFailure(Object.assign(new Error(SHAPE_MESSAGE), { status: undefined })).message;
const ONE_PAIR_ONLY = (f: Failure): boolean => f.kind === "shape" || f.message === SHAPE_SENTENCE || f.message === INTERVIEW_CUT_OFF || f.kind === "status 400" || f.kind === "status 413";

// CR-105b: for every pair, the lines the run would send, asked of the route's own check (with a stand-in requirement: only the lines and the shape are looked at). No AI, no network.
const STAND_GAP = { id: "R1", status: "missing", quote: "a requirement", summary: "a summary" };
const STAND_ASK = { id: "R1", group: "must", status: "missing", quote: "a requirement", summary: "a summary" };
export function requestCheckLine(pairs: HardPair[]): string {
  const bad = pairs.filter((p) => checkRequest("advice", { lines: pageLines(p), targets: [STAND_GAP] }) !== null || checkRequest("interview", { title: null, lines: pageLines(p), targets: [STAND_ASK] }) !== null);
  return bad.length === 0
    ? `Request check: ${pairs.length} of ${pairs.length} pairs pass the route's own check for both doors (the lines are made as the page makes them).`
    : `Request check: ${bad.length} pairs would be refused by the route's own check (${bad.map((p) => p.id).join(", ")}). Do not run.`;
}

export async function hardMain(d: HardDeps): Promise<number> {
  const pairs = d.pairs ?? cfgOf(d).pairs ?? HARD_PAIRS;
  const cfg = cfgOf(d);
  const capUsd = d.capUsd ?? cfg.capUsd;
  const capMicro = capUsd * 1_000_000;
  const capText = `$${capUsd.toFixed(2)}`;
  const model = LIVE_DEFAULT_MODEL;

  if (d.args.includes("--dry")) {
    const fit = pairs.reduce((n, p) => n + worstFit(model, p), 0);
    const saved = pairs.filter((p) => d.read(file(d, { kind: "fit", pair: p.id })) !== null).length;
    const prep = pairs.reduce((n, p) => n + (withAdvice(cfg) ? worstAdvice(model, p) : 0) + worstInterview(model, p), 0);
    d.out(
      [
        `${cfg.label} hard cases: ${pairs.length} pairs, ${model} through OpenRouter. Reading instructions hash ${APPROVED_READING_HASH}, advice ${APPROVED_ADVICE_HASH}, interview ${APPROVED_INTERVIEW_HASH}.`,
        !withAdvice(cfg)
          ? `The queue: the fit checks (${(cfg.fitOrder ?? FIT_ORDER).join(", ")}), then interview prep only, no advice, for each pair with a must-have not fully met (${(cfg.prepOrder ?? ADVICE_ORDER).join(", ")}).`
          : cfg.skipFit
          ? `The queue: advice and interview prep only, for each pair with a must-have not fully met, in this order: ${(cfg.prepOrder ?? ADVICE_ORDER).join(", ")}. No fit check is asked: the saved ones of the first run are used (${saved} of ${pairs.length} found in ${cfg.fitDir}).`
          : `The queue: the fit checks (${FIT_ORDER.join(", ")}), then advice and interview prep for each pair with a must-have not fully met (${ADVICE_ORDER.join(", ")}).`,
        !withAdvice(cfg)
          ? `If every answer used its whole limit: ${usd(fit + prep)} (fit checks ${usd(fit)}, interview prep ${usd(prep)}). That is above the ${capText} cap, which is why each request is counted at its most before it is sent and the run stops before ${capText} would be passed; real answers cost far less, so the whole queue is expected to fit (the CR-105 fit checks of eight pairs cost $0.393 in all). This run has its own total in ${cfg.dir}/state.json.`
          : cfg.skipFit
          ? `If every answer used its whole limit: ${usd(prep)}. ${prep > capMicro ? `That is above the ${capText} cap, which is why each request is counted at its most before it is sent and the run stops before ${capText} would be passed; real answers cost far less, so most pairs fit.` : `That is within the ${capText} cap; each request is still counted at its most before it is sent, and the run stops before ${capText} would be passed.`} The money of the first run does not count here: this run has its own total in ${cfg.dir}/state.json.`  // CR-120: the sentence said "above" even when the most was under the cap
          : `If every answer used its whole limit: ${usd(fit + prep)} (fit checks ${usd(fit)}, advice and interview prep ${usd(prep)}). That is far above the cap, which is why each request is counted at its most before it is sent and the run stops before ${capText} would be passed.`,
        "A normal check costs far less than its most; you will see the real total at the end.",
        "",
        requestCheckLine(pairs),
        "",
        `To run it for real (typed by the owner): ${cfg.go}=yes ${cfg.command}`,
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
  if (hash10(GAP_INSTRUCTIONS) !== APPROVED_ADVICE_HASH || hash10(INTERVIEW_INSTRUCTIONS) !== APPROVED_INTERVIEW_HASH || instructionsHashF() !== APPROVED_READING_HASH) {
    d.err("The instructions are not the approved ones. Nothing was sent.\n");
    return 1;
  }
  d.loadEnv();
  if (!d.env.OPENROUTER_API_KEY) {
    d.err("OPENROUTER_API_KEY is not set. Nothing was sent.\n");
    return 1;
  }
  // the app's doors are opened in memory for this run only; nothing is set on the site
  const appEnv: Env = { OPENROUTER_API_KEY: d.env.OPENROUTER_API_KEY, V2_MODEL: d.env.V2_MODEL, V2_ENABLED: "true", GAPS_ENABLED: "true", INTERVIEW_ENABLED: "true" };
  if (aiProvider(d.env) !== "openrouter" || modelFor("gapPlan", appEnv) !== model || modelFor("interviewPrep", appEnv) !== model) {
    d.err(`The settings name another service or model than ${model} through OpenRouter. Nothing was sent.\n`);
    return 1;
  }

  const inner = d.generate();
  const state = readState(d);
  const retry = d.args.includes("--retry-failed");
  let code = 0;
  const hit: Hit = { capped: false, last: null };

  for (const u of queue(pairs, cfg.skipFit, cfg)) {
    const p = pairs.find((x) => x.id === u.pair)!;
    const key = keyOf(u);
    if (d.read(file(d, u)) !== null) continue;
    if (state.failed[key] && !retry) continue; // never asked again by itself
    if (u.kind !== "fit" && readFit(d, p) === null) continue; // no fit check, nothing to build advice from
    const report = u.kind === "fit" ? null : readFit(d, p)!.report;
    const rows = report ? rowsOfReport(report) : [];
    hit.capped = false;
    hit.last = null;
    const ignore = state.failed[key]?.step ?? null;
    delete state.failed[key];
    try {
      if (u.kind === "fit") {
        const gen = metered(d, inner, model, key, state, capMicro, hit, ignore);
        const got = await runLiveCheck({ lines: p.cvLines, adText: p.adText }, { generate: gen, modelId: model });
        d.write(file(d, u), `${JSON.stringify({ report: got.report, usage: got.usage } satisfies FitFile)}\n`);
      } else {
        const deps = { env: appEnv, generate: metered(d, inner, model, key, state, capMicro, hit, ignore), cap: new DailyCap(), access: () => null, log: () => undefined };
        if (u.kind === "advice") {
          const targets = gapTargets(rows);
          if (targets.length === 0) {
            d.write(file(d, u), `${JSON.stringify({ items: [], rejected: 0 } satisfies AdviceFile)}\n`);
            continue;
          }
          const body = { lines: pageLines(p), targets };
          const refused = checkRequest("advice", body);
          if (refused) {
            code = stopOnRequest(d, state, key, refused);
            break;
          }
          const res = await door(await handleGap(post(body), deps));
          if (hit.capped) throw new RunCapStop();
          if (res.ok) d.write(file(d, u), `${JSON.stringify(res.data)}\n`);
          else state.failed[key] = { ...res.failure, step: hit.last ?? undefined };
        } else {
          const targets = interviewTargets(rows);
          if (targets.length === 0) {
            d.write(file(d, u), `${JSON.stringify({ items: [], asked: 0, dropped: 0, rejected: 0 } satisfies InterviewResult)}\n`);
            continue;
          }
          const body = { title: report!.title, lines: pageLines(p), targets };
          const refused = checkRequest("interview", body);
          if (refused) {
            code = stopOnRequest(d, state, key, refused);
            break;
          }
          const res = await door(await handleInterview(post(body), deps));
          if (hit.capped) throw new RunCapStop();
          if (res.ok) d.write(file(d, u), `${JSON.stringify(res.data)}\n`);
          else state.failed[key] = { ...res.failure, step: hit.last ?? undefined };
        }
      }
    } catch (error) {
      if (error instanceof RunCapStop || hit.capped) {
        state.stopped = `before ${key}: it could cost more than the ${capText} cap allows (${usd(state.spentMicro)} spent so far). Nothing was asked for it.`;
        saveState(d, state);
        d.err(`Stopped before ${key}: ${usd(state.spentMicro)} spent; the cap is ${capText}.\n`);
        code = 2;
        break;
      }
      const failure = failureOf(error);
      state.failed[key] = { ...failure, step: hit.last ?? undefined };
    }
    saveState(d, state);
    const failure = state.failed[key];
    if (failure) {
      d.err(`${key} has no answer: ${failure.message}\n`);
      code = 2;
      if (!ONE_PAIR_ONLY(failure)) {
        state.stopped = `at ${key}: ${failure.message}. Nothing was asked again.`;
        saveState(d, state);
        break;
      }
    }
  }

  const page = resultPage(d, pairs, state, capText);
  d.write(cfg.resultPage, page.text);
  d.write(cfg.ratingSheet, ratingSheet(d, pairs));
  d.out(`\nSpent: ${usd(state.spentMicro)} of the ${capText} cap. ${page.line}\nThe result: ${cfg.resultPage}. To rate blind: ${cfg.ratingSheet}.\n`);
  return code;
}
