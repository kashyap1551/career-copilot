import { callModel, type Generate } from "../callModel";
import { checkAdRead } from "../check";
import { checkMatchWithRule, readRequirementId, type Rule } from "../cantTellRule";
import type { LogicalLine } from "../logicalLines";
import { adPrompt, cvPrompt } from "../prompts";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F, MATCH_INSTRUCTIONS_F, matchPromptF } from "../promptsF";
import { toLogical } from "../readCvV2";
import { matchSchema } from "../schemas";
import { adReadSchemaE, cvLogisticsOf, cvReadSchemaE } from "../schemasE";
import { verdict, type Group, type ReqType, type Status, type Verdict } from "../verdict";
import { LIVE_DEFAULT_MODEL, LIVE_OUT, LIVE_PRICES } from "./config";
import { NO_ANSWER_REASON, UNCONFIRMED_REASON } from "./wording";

// CR-54 part C: the v2 check as the app runs it: read the CV (CR-52's fields), read the ad, match, then CODE decides what it may: the answer is checked line by line (lib/v2/check.ts), languages
// (CR-50), logistics (CR-52) and qualities (CR-53) are decided by code whatever the model said, and the verdict is counted by code (lib/v2/verdict.ts). The prompts are the owner-approved ones
// of lib/v2/promptsF.ts. Three calls, in order, none repeated here (callModel's one repair of a wrongly shaped answer is the only second try). Nothing is stored and nothing is logged here.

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
};
export type LiveReport = { title: string | null; company: string | null; verdict: Verdict; rows: LiveRow[]; dropped: number };
export type LiveResult = { report: LiveReport; usage: { inputTokens: number; outputTokens: number }; costMicro: number | null; calls: number };

const MAX_REASON = 300;

export async function runLiveCheck(input: { lines: string[]; adText: string }, deps: { generate: Generate; modelId: string; now?: Date }): Promise<LiveResult> {
  const lines = toLogical(input.lines);
  const model = { id: deps.modelId };
  const generate = deps.generate;

  const cv = await callModel({ model, system: CV_INSTRUCTIONS_F, prompt: cvPrompt(lines), schema: cvReadSchemaE, maxOutputTokens: LIVE_OUT.cv, generate });
  const ad = await callModel({ model, system: AD_INSTRUCTIONS_F, prompt: adPrompt(input.adText), schema: adReadSchemaE, maxOutputTokens: LIVE_OUT.ad, generate });
  const checked = checkAdRead(ad.data, input.adText);
  const inAd = checked.filter((r) => r.inAd);
  const match = await callModel({ model, system: MATCH_INSTRUCTIONS_F, prompt: matchPromptF(inAd, lines), schema: matchSchema, maxOutputTokens: LIVE_OUT.match, generate });

  const ruled = checkMatchWithRule(
    match.data,
    inAd.map((r) => ({ id: r.id, type: r.type, quote: r.quote, logistics: r.logistics })),
    lines,
    { cantTell: true, readIds: true, languages: cv.data.languages, logistics: cvLogisticsOf(cv.data), qualities: true },
  );

  const byId = new Map(lines.map((l): [string, LogicalLine] => [l.id, l]));
  const shown = (ids: string[] | undefined): LiveLine[] => (ids ?? []).filter((id) => byId.has(id)).map((id) => ({ id, text: byId.get(id)!.text }));
  const said = new Map<string, string>(); // the model's own reason, by requirement id, the first result for each
  for (const r of match.data.results) {
    const id = readRequirementId(r.requirement);
    if (!said.has(id)) said.set(id, r.reason.trim().slice(0, MAX_REASON));
  }

  const rows: LiveRow[] = ruled.map((r, i) => {
    const req = inAd[i];
    const unconfirmed = r.status === "unconfirmed";
    const byCode = r.rule !== null && r.reason !== null;
    const reason = byCode ? r.reason! : unconfirmed ? UNCONFIRMED_REASON : r.asked === "none" ? NO_ANSWER_REASON : (said.get(r.requirement) ?? "");
    const reasonBy = reason === "" ? null : byCode || unconfirmed || r.asked === "none" ? "code" : "ai";
    return {
      id: req.id,
      group: req.group,
      type: req.type,
      quote: req.quote,
      summary: req.summary,
      status: r.status,
      reason,
      reasonBy,
      rule: r.rule,
      lines: unconfirmed ? [] : shown(r.lines),
      hints: shown(r.hints),
    };
  });

  const usage = {
    inputTokens: cv.usage.inputTokens + ad.usage.inputTokens + match.usage.inputTokens,
    outputTokens: cv.usage.outputTokens + ad.usage.outputTokens + match.usage.outputTokens,
  };
  const price = deps.modelId === LIVE_DEFAULT_MODEL ? LIVE_PRICES[LIVE_DEFAULT_MODEL] : undefined;
  return {
    report: {
      title: ad.data.title,
      company: ad.data.company,
      verdict: verdict(rows.map((r) => ({ group: r.group, type: r.type, status: r.status }))),
      rows,
      dropped: checked.length - inAd.length,
    },
    usage,
    costMicro: price ? usage.inputTokens * price.inPerM + usage.outputTokens * price.outPerM : null,
    calls: 3,
  };
}
