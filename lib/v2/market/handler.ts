// CR-87: the logic of the two requests of the market view (the routes only wire it). The doors, in the check's order: the switches, the kill switch, the access code, the key, the body (the input is
// looked at before anything is spent), the daily cap, then ONE call. One log line for the call (lib/v2/ai/aiLog.ts), never a word of the CV, the ad or the answer. Nothing is stored.

import { createHash } from "node:crypto";
import { z } from "zod";
import { aiPaused, PAUSED_MESSAGE, PAUSED_STATUS } from "../../ai/enabled";
import { jsonNoStore } from "../../ai/noStore";
import { readCvRequestSchema } from "../../schemas/cv";
import { aiCallLine } from "../ai/aiLog";
import { aiProvider, hasKey, modelFor } from "../ai/provider";
import { ANTHROPIC_KEY_MISSING } from "../ai/providerWording";
import { STEP_CONFIG } from "../ai/steps";
import { callModel, SHAPE_MESSAGE, type Generate, type ModelCallError } from "../callModel";
import { V2_MAX_CV_CHARS, type Env } from "../live/config";
import type { DailyCap } from "../live/dailyCap";
import { describeFailure } from "../live/errors";
import { LIVE_CV_TOO_LONG, MISSING_SETTINGS, NOT_AVAILABLE } from "../live/wording";
import { toLogical } from "../readCvV2";
import { REQ_TYPES } from "../schemas";
import { MARKET_MAX_ADS, MAX_GROUP_CHARS, MAX_GROUP_REQUIREMENTS, MAX_REQUIREMENT_CHARS, MAX_REQUIREMENTS, gapsOpen, marketDailyCap, marketEnabled } from "./config";
import { GAP_INSTRUCTIONS, gapPrompt, gapSchema, MAX_GAPS } from "./gap";
import { checkGapPlan } from "./gapCheck";
import { checkTypeGroups, TYPE_INSTRUCTIONS, typeGroupPrompt, typeGroupSchema } from "./typeGroup";
import { GAP_DAILY_CAP_REACHED, GAP_INVALID } from "../afterCheckWording";
import { MARKET_DAILY_CAP_REACHED, MARKET_GROUP_TOO_LONG, MARKET_INVALID } from "./wording";

export type MarketDeps = { env: Env; generate: Generate; cap: DailyCap; access: (request: Request) => Response | null; log: (line: string) => void; clock?: () => number };

const id = z.string().regex(/^[A-Za-z0-9_-]{1,12}$/);
const words = z.string().max(1_000);
const requirement = z.strictObject({ id, type: z.enum(REQ_TYPES), quote: words.min(1), summary: words });
// CR-100: every saved ad's skill requirements, in one request. Ids are the ads' own and are unique.
const skillsBody = z.strictObject({ ads: z.array(z.strictObject({ id, requirements: z.array(requirement).min(1).max(MAX_REQUIREMENTS) })).min(1).max(MARKET_MAX_ADS) });
// CR-105b: exported so that a runner and a browser test can ask the route's own check before they send (the check itself is unchanged)
export const gapBody = z.strictObject({ lines: readCvRequestSchema.shape.lines, targets: z.array(z.strictObject({ id, status: z.enum(["missing", "partly"]), quote: words.min(1), summary: words })).min(1).max(MAX_GAPS) });

const refuse = (error: string, status: number) => jsonNoStore({ error }, { status });

// the doors before the body; null when all are open
function closed(request: Request, d: MarketDeps, open: boolean): Response | null {
  if (!open) return refuse(NOT_AVAILABLE, 404);
  if (aiPaused()) return refuse(PAUSED_MESSAGE, PAUSED_STATUS);
  const denied = d.access(request);
  if (denied) return denied;
  if (!hasKey(d.env)) return refuse(aiProvider(d.env) === "anthropic" ? ANTHROPIC_KEY_MISSING : MISSING_SETTINGS, 500);
  return null;
}

async function bodyOf(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

const charsOf = (texts: unknown[]) => texts.reduce<number>((n, t) => n + (typeof t === "string" ? t.length : 0), 0);

// one call, repaired once if its shape is wrong (callModel), and one line in the log. CR-92: an interview answer cut off at its limit is a failure at once
export async function ask<T>(d: MarketDeps, step: "skillGroup" | "gapPlan" | "interviewPrep", system: string, prompt: string, schema: z.ZodType<T>): Promise<T> {
  const clock = d.clock ?? Date.now;
  const started = clock();
  const model = modelFor(step, d.env);
  const used = { inputTokens: 0, outputTokens: 0 };
  const line = (ok: boolean, status: number | null) =>
    d.log(aiCallLine({ step, promptVersion: createHash("sha256").update(system).digest("hex").slice(0, 10), model, ok, status, ...used, ms: clock() - started }));
  try {
    const answered = await callModel({ model: { id: model }, system, prompt, schema, maxOutputTokens: STEP_CONFIG[step].maxTokens, failWhenCut: step === "interviewPrep", generate: (args) => d.generate({ ...args, step }) });
    Object.assign(used, answered.usage);
    const checked = schema.safeParse(answered.data);
    if (!checked.success) throw Object.assign(new Error(SHAPE_MESSAGE), { status: undefined });
    line(true, null);
    return checked.data;
  } catch (error) {
    Object.assign(used, (error as { usage?: typeof used }).usage ?? {});
    line(false, (error as Partial<ModelCallError>).status ?? null);
    throw error;
  }
}

// the same day's count for the Market view and for advice (CR-101); each says its own words when it is used up (CR-103)
async function answer(d: MarketDeps, work: () => Promise<unknown>, capReached: string): Promise<Response> {
  if (!d.cap.take(marketDailyCap(d.env)).ok) return refuse(capReached, 429);
  try {
    return jsonNoStore(await work());
  } catch (error) {
    const failure = describeFailure(error);
    d.log(failure.log.replace(/^v2 check:/, "market:"));
    return refuse(failure.message, failure.status);
  }
}

// CR-100: ONE call for all the saved ads. CR-102: it types every requirement and groups the skills (typeGroup.ts). The answer is checked by code before anything goes back: what fails the check is counted in `problems`, and the page says so.
export async function handleSkills(request: Request, d: MarketDeps): Promise<Response> {
  const shut = closed(request, d, marketEnabled(d.env));
  if (shut) return shut;
  const parsed = skillsBody.safeParse(await bodyOf(request));
  if (!parsed.success) return refuse(MARKET_INVALID, 400);
  const { ads } = parsed.data;
  const requirements = ads.flatMap((a) => a.requirements);
  if (new Set(ads.map((a) => a.id)).size !== ads.length || ads.some((a) => new Set(a.requirements.map((r) => r.id)).size !== a.requirements.length)) return refuse(MARKET_INVALID, 400);
  if (requirements.length > MAX_GROUP_REQUIREMENTS || ads.some((a) => charsOf(a.requirements.flatMap((r) => [r.quote, r.summary])) > MAX_REQUIREMENT_CHARS)) return refuse(MARKET_GROUP_TOO_LONG, 413);
  if (charsOf(requirements.flatMap((r) => [r.quote, r.summary])) > MAX_GROUP_CHARS) return refuse(MARKET_GROUP_TOO_LONG, 413);
  return answer(d, async () => {
    const said = await ask(d, "skillGroup", TYPE_INSTRUCTIONS, typeGroupPrompt(ads), typeGroupSchema);
    const checked = checkTypeGroups(said, ads);
    return { items: checked.named, groups: checked.groups, problems: checked.problems };
  }, MARKET_DAILY_CAP_REACHED);
}

// CR-101: open with the Market view or with GAPS_ENABLED (the advice under one checked ad)
export async function handleGap(request: Request, d: MarketDeps): Promise<Response> {
  const shut = closed(request, d, gapsOpen(d.env));
  if (shut) return shut;
  const raw = await bodyOf(request);
  const sent = (raw as { lines?: unknown } | null | undefined)?.lines;
  if (Array.isArray(sent) && charsOf(sent) > V2_MAX_CV_CHARS) return refuse(LIVE_CV_TOO_LONG(charsOf(sent)), 413);
  const parsed = gapBody.safeParse(raw);
  if (!parsed.success) return refuse(GAP_INVALID, 400);
  const lines = toLogical(parsed.data.lines).map((l) => ({ id: l.id, text: l.text }));
  const { targets } = parsed.data;
  return answer(d, async () => checkGapPlan(await ask(d, "gapPlan", GAP_INSTRUCTIONS, gapPrompt(targets, lines), gapSchema), targets, lines), GAP_DAILY_CAP_REACHED);
}
