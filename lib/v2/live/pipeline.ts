import { NoObjectGeneratedError } from "ai";
import type { z } from "zod";
import { costMicro as stepCost } from "../ai/steps";
import { estimateInput } from "../budget";
import { callModel, SHAPE_MESSAGE, type Answered, type Generate, type ModelCallError } from "../callModel";
import { withoutBenefitLines } from "../benefitsRule";
import { checkAdRead, withoutHeaderLines } from "../check";
import { checkMatchWithRule, readRequirementId, type Rule } from "../cantTellRule";
import { cvLanguageNamed, cvLevelOf, LANGUAGE_BELOW_REASON, languageBelow, languageDemands } from "../languageRule";
import type { LogicalLine } from "../logicalLines";
import { adPrompt, cvPrompt } from "../prompts";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F, instructionsHashF, MATCH_INSTRUCTIONS_F, matchPromptF } from "../promptsF";
import { toLogical } from "../readCvV2";
import { groupByWish } from "../wishRule";
import { cvReadSchema, matchSchema } from "../schemas";
import { adReadSchemaE, cvFactsSchemaE, cvLogisticsOf, cvReadSchemaE } from "../schemasE";
import { verdict, type Group, type ReqType, type Status, type Verdict } from "../verdict";
import type { CallLog, CallStep } from "./callLog";
import { LIVE_DEFAULT_MODEL, LIVE_INPUT_ALLOWANCE, LIVE_OUT, LIVE_PRICES, LIVE_TOKEN_CAP } from "./config";
import { TokenCapStop } from "./errors";
import { unreadLanguages } from "./secondLanguage";
import { NO_ANSWER_REASON, UNCONFIRMED_REASON } from "./wording";
import { yearsRule } from "./yearsRule";

// CR-54 part C: the v2 check as the app runs it: read the CV (CR-52's fields), read the ad, match, then CODE decides what it may: the answer is checked line by line (lib/v2/check.ts), languages
// (CR-50), logistics (CR-52) and qualities (CR-53) are decided by code whatever the model said, a wish is not a must-have (CR-70, lib/v2/wishRule.ts), and the verdict is counted by code (lib/v2/verdict.ts). The prompts are the owner-approved ones
// of lib/v2/promptsF.ts. Nothing is stored and nothing is written to a log here.
// CR-60: FOUR calls, in order: "cv" (cvReadSchema) and "cvfacts" (cvFactsSchemaE) read the CV with the same text, as SET-2 does since CR-59, because the one large shape was refused; code merges the two
// and checks them with cvReadSchemaE. Then "ad" and "match". None repeated here (callModel's one repair of a wrongly shaped answer is the only second try). Before EVERY request, the repair too, the check
// stops if the request could take its total past LIVE_TOKEN_CAP. Each call that was made is reported once to `onCall` (the route turns it into one log line: lib/v2/live/callLog.ts).

export type LiveLine = { id: string; text: string };
export type LiveRow = {
  id: string;
  group: Group;
  type: ReqType;
  quote: string; // the ad's own words
  summary: string;
  status: Status;
  reason: string;
  reasonBy: "ai" | "code" | null; // CR-55: who wrote the reason: the model, or code (a rule, or one of code's two fixed lines); null when there is none
  rule: Rule;
  lines: LiveLine[]; // the CV lines that show it (met or partly only)
  hints: LiveLine[]; // quality rows only: lines that may hint at it, never counted
  typo?: string; // CR-75: the CV's own words, when the model's quote was matched to them despite a small misspelling in the CV (a met or partly row only; the field is there only then)
  years?: { sentence: string; line: LiveLine; more?: LiveLine[] }; // CR-140: the CV shows fewer years than the ad asks: both numbers, and the CV line one of them stands in (the field is there only then). CR-145: with a length counted from dates, the lines with those dates.
};
export type LiveReport = { title: string | null; company: string | null; verdict: Verdict; rows: LiveRow[]; dropped: number };
export type LiveResult = { report: LiveReport; usage: { inputTokens: number; outputTokens: number }; costMicro: number | null; calls: number; typos?: Partial<Record<ReqType, number>> }; // typos (CR-75): how often the tolerant match fired, by kind of requirement; only there when it did

const MAX_REASON = 300;

// CR-87: `modelFor` gives each step its own model (the Anthropic provider, lib/v2/ai/steps.ts). Without it every step uses `modelId`, as before.
export type LiveDeps = { generate: Generate; modelId: string; modelFor?: (step: CallStep) => string; now?: Date; onCall?: (entry: CallLog) => void; clock?: () => number };

// The calls of ONE check: they share one total of tokens, and none is made that could pass the cap.
function meteredCalls(deps: LiveDeps) {
  const clock = deps.clock ?? Date.now;
  const promptHash = instructionsHashF();
  let total = 0;
  return async function ask<T>(step: CallStep, system: string, prompt: string, schema: z.ZodType<T>): Promise<Answered<T>> {
    const started = clock();
    const modelId = deps.modelFor?.(step) ?? deps.modelId;
    let requests = 0;
    let tokensIn = 0;
    let tokensOut = 0;
    let stopped = false;
    // an answer's tokens; one that reports none counts as the request's worst case, so the cap can never be passed unseen
    const spend = (usage: { inputTokens?: number; outputTokens?: number } | undefined, worst: number) => {
      tokensIn += usage?.inputTokens ?? 0;
      tokensOut += usage?.outputTokens ?? 0;
      total += usage?.inputTokens === undefined && usage?.outputTokens === undefined ? worst : (usage.inputTokens ?? 0) + (usage.outputTokens ?? 0);
    };
    // callModel makes every request through this, the repair too
    const capped: Generate = async (args) => {
      const worst = estimateInput(args.system.length + args.prompt.length) + LIVE_INPUT_ALLOWANCE + args.maxOutputTokens;
      if (total + worst > LIVE_TOKEN_CAP) {
        stopped = true;
        throw new TokenCapStop();
      }
      requests += 1;
      try {
        const answer = await deps.generate({ ...args, step });
        spend(answer.usage, worst);
        return answer;
      } catch (error) {
        if (NoObjectGeneratedError.isInstance(error)) spend(error.usage, worst);
        throw error;
      }
    };
    const report = (ok: boolean, status: number | null) =>
      deps.onCall?.({ step, model: modelId, promptHash, ok, status, ms: clock() - started, tokensIn, tokensOut, repaired: requests > 1, checkTokens: total });
    try {
      const answered = await callModel({ model: { id: modelId }, system, prompt, schema, maxOutputTokens: LIVE_OUT[step], generate: capped });
      // CR-74 (SILENT-3): the answer is checked against its shape HERE, not left to the package: a malformed answer that got past it would be read by code that trusts it, and fail later as a mistake of ours
      if (!schema.safeParse(answered.data).success) throw Object.assign(new Error(SHAPE_MESSAGE), { status: undefined });
      report(true, null);
      return answered;
    } catch (error) {
      if (requests > 0) report(false, (error as Partial<ModelCallError>).status ?? null); // a call that was never made has no line
      throw stopped ? new TokenCapStop() : error; // callModel wraps what a request throws, so the cap's own stop is thrown again here
    }
  };
}

export async function runLiveCheck(input: { lines: string[]; adText: string }, deps: LiveDeps): Promise<LiveResult> {
  const lines = toLogical(input.lines);
  const ask = meteredCalls(deps);

  const cvText = cvPrompt(lines);
  const first = await ask("cv", CV_INSTRUCTIONS_F, cvText, cvReadSchema);
  const facts = await ask("cvfacts", CV_INSTRUCTIONS_F, cvText, cvFactsSchemaE);
  const merged = cvReadSchemaE.safeParse({ ...first.data, ...facts.data });
  if (!merged.success) throw Object.assign(new Error(SHAPE_MESSAGE), { status: undefined }); // the two answers do not make one CV reading: the existing "not in the expected shape"
  const cv = merged.data;
  const ad = await ask("ad", AD_INSTRUCTIONS_F, adPrompt(input.adText), adReadSchemaE);
  const checked = checkAdRead({ requirements: withoutBenefitLines(withoutHeaderLines(ad.data, input.adText), input.adText) }, input.adText); // CR-106: the title, company and location lines are no requirements; CR-126: nor is anything the company offers
  const inAd = checked.filter((r) => r.inAd);
  const match = await ask("match", MATCH_INSTRUCTIONS_F, matchPromptF(inAd, lines), matchSchema);

  const ruled = checkMatchWithRule(
    match.data,
    inAd.map((r) => ({ id: r.id, type: r.type, quote: r.quote, logistics: r.logistics })),
    lines,
    { cantTell: true, readIds: true, languages: cv.languages, logistics: cvLogisticsOf(cv), qualities: true, vague: true },
  );

  const byId = new Map(lines.map((l): [string, LogicalLine] => [l.id, l]));
  const shown = (ids: string[] | undefined): LiveLine[] => (ids ?? []).filter((id) => byId.has(id)).map((id) => ({ id, text: byId.get(id)!.text }));
  const said = new Map<string, string>(); // the model's own reason, by requirement id, the first result for each
  for (const r of match.data.results) {
    const id = readRequirementId(r.requirement);
    if (!said.has(id)) said.set(id, r.reason.trim().slice(0, MAX_REASON));
  }

  const read: LiveRow[] = ruled.map((r, i) => {
    const req = inAd[i];
    const unconfirmed = r.status === "unconfirmed";
    const condition = r.rule === "condition"; // CR-66: it has no reason: the heading it is listed under says it
    const byCode = r.rule !== null && r.reason !== null;
    const reason = condition ? "" : byCode ? r.reason! : unconfirmed ? UNCONFIRMED_REASON : r.asked === "none" ? NO_ANSWER_REASON : (said.get(r.requirement) ?? "");
    const reasonBy = reason === "" ? null : byCode || unconfirmed || r.asked === "none" ? "code" : "ai";
    return {
      id: req.id,
      group: groupByWish(req.group, req.quote, input.adText), // CR-70: a line that says it is a wish is no must-have; the matching above was asked as before
      type: req.type,
      quote: req.quote,
      summary: req.summary,
      status: r.status,
      reason,
      reasonBy,
      rule: r.rule,
      lines: unconfirmed ? [] : shown(r.lines),
      hints: shown(r.hints),
      ...(r.typo !== undefined && r.rule === null && (r.status === "met" || r.status === "partly") ? { typo: r.typo } : {}),
    };
  });
  // CR-140 (the owner, 27 Dec 2026): counting, after the AI's reading and before the count: fewer years than asked lowers the row, and says both numbers. A row it lowers gets that sentence as its reason
  // (the AI's argued the old status); a Missing row holds no CV lines, as everywhere, so the line of the number is kept apart.
  const rows = read.map((row): LiveRow => {
    const found = row.rule === "condition" ? null : yearsRule(row, lines, deps.now ?? new Date());
    if (!found) return row;
    const kept = (l: LiveLine) => ({ id: l.id, text: l.text });
    const years = { sentence: found.sentence, line: kept(found.line), ...(found.more ? { more: found.more.map(kept) } : {}) };
    if (found.status === row.status) return { ...row, years };
    const lowered: LiveRow = { ...row, years, status: found.status, reason: found.sentence, reasonBy: "code", lines: found.status === "missing" ? [] : row.lines };
    if (found.status === "missing") delete lowered.typo;
    return lowered;
  });
  // CR-150: a second language the ad names with its level, in the sentence of a language row, and no row asks about: its own row, decided as code decides a level (CR-50). Added from the last one back, so the places hold
  const unread = unreadLanguages(rows, input.adText);
  const highest = Math.max(0, ...inAd.map((r) => Number(r.id.slice(1)) || 0));
  for (let i = unread.length - 1; i >= 0; i--) {
    const { quote, group, after } = unread[i];
    const mine = cvLanguageNamed(languageDemands(quote)[0].languages[0], cv.languages);
    const below = languageBelow(quote, cv.languages);
    const met = !below && mine !== null && cvLevelOf(mine.level) !== null && shown(mine.lines).length > 0;
    rows.splice(after + 1, 0, {
      id: `R${highest + 1 + i}`,
      group,
      type: "language",
      quote,
      summary: quote,
      status: below ? "missing" : met ? "met" : "unconfirmed",
      reason: below ? LANGUAGE_BELOW_REASON : "",
      reasonBy: below ? "code" : null,
      rule: below ? "language-level" : null,
      lines: met ? shown(mine!.lines) : [],
      hints: [],
    });
  }
  const typos: Partial<Record<ReqType, number>> = {};
  for (const row of rows) if (row.typo !== undefined) typos[row.type] = (typos[row.type] ?? 0) + 1;

  const calls = [first, facts, ad, match];
  const usage = {
    inputTokens: calls.reduce((n, c) => n + c.usage.inputTokens, 0),
    outputTokens: calls.reduce((n, c) => n + c.usage.outputTokens, 0),
  };
  const price = deps.modelId === LIVE_DEFAULT_MODEL ? LIVE_PRICES[LIVE_DEFAULT_MODEL] : undefined;
  const steps: CallStep[] = ["cv", "cvfacts", "ad", "match"]; // the order of `calls`
  const perStep = deps.modelFor ? calls.map((c, i) => stepCost(deps.modelFor!(steps[i]), c.usage.inputTokens, c.usage.outputTokens)) : null;
  return {
    report: {
      title: ad.data.title,
      company: ad.data.company,
      verdict: verdict(rows.filter((r) => r.rule !== "condition").map((r) => ({ group: r.group, type: r.type, status: r.status }))), // CR-66: a condition is never counted
      rows,
      dropped: checked.length - inAd.length,
    },
    usage,
    costMicro: perStep ? (perStep.every((c) => c !== null) ? perStep.reduce<number>((n, c) => n + c!, 0) : null) : price ? usage.inputTokens * price.inPerM + usage.outputTokens * price.outPerM : null,
    calls: calls.length,
    ...(Object.keys(typos).length > 0 ? { typos } : {}),
  };
}
