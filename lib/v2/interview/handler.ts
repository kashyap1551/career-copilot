// CR-90: the logic of the interview request (the route only wires it). The doors, in the check's order: the switches, the kill switch, the access code, the key, the body (looked at before anything is
// spent), the cost cap (CR-92), the daily cap, then ONE call, made and logged as the market view makes its calls. An answer cut off at the output limit is shown as that, and no part of it. Nothing is stored.

import { z } from "zod";
import { aiPaused, PAUSED_MESSAGE, PAUSED_STATUS } from "../../ai/enabled";
import { jsonNoStore } from "../../ai/noStore";
import { readCvRequestSchema } from "../../schemas/cv";
import { aiProvider, hasKey, modelFor } from "../ai/provider";
import { ANTHROPIC_KEY_MISSING } from "../ai/providerWording";
import { STEP_CONFIG } from "../ai/steps";
import { CUT_MESSAGE } from "../callModel";
import { V2_MAX_CV_CHARS } from "../live/config";
import { describeFailure } from "../live/errors";
import { LIVE_CV_TOO_LONG, MISSING_SETTINGS, NOT_AVAILABLE } from "../live/wording";
import { MAX_REQUIREMENT_CHARS } from "../market/config";
import { ask, type MarketDeps } from "../market/handler";
import { REQUIREMENTS_TOO_MANY } from "../afterCheckWording";
import { toLogical } from "../readCvV2";
import { checkInterview } from "./check";
import { interviewDailyCap, interviewEnabled, interviewMaxUsd } from "./config";
import { mostCallMicro } from "./cost";
import { INTERVIEW_INSTRUCTIONS, interviewPrompt, interviewSchema, planSlots, QUESTIONS } from "./plan";
import { INTERVIEW_CUT_OFF, INTERVIEW_DAILY_CAP_REACHED, INTERVIEW_INVALID, INTERVIEW_TOO_COSTLY } from "./wording";

const words = z.string().max(1_000);
// CR-105b: exported so that a runner and a browser test can ask the route's own check before they send (the check itself is unchanged)
export const interviewBody = z.strictObject({
  title: z.string().max(300).nullable(),
  lines: readCvRequestSchema.shape.lines,
  targets: z
    .array(z.strictObject({ id: z.string().regex(/^[A-Za-z0-9_-]{1,12}$/), group: z.enum(["must", "nice", "task"]), status: z.enum(["met", "partly", "missing"]), quote: words.min(1), summary: words }))
    .min(1)
    .max(QUESTIONS),
});

const refuse = (error: string, status: number) => jsonNoStore({ error }, { status });
const charsOf = (texts: unknown[]) => texts.reduce<number>((n, t) => n + (typeof t === "string" ? t.length : 0), 0);

export async function handleInterview(request: Request, d: MarketDeps): Promise<Response> {
  if (!interviewEnabled(d.env)) return refuse(NOT_AVAILABLE, 404);
  if (aiPaused()) return refuse(PAUSED_MESSAGE, PAUSED_STATUS);
  const denied = d.access(request);
  if (denied) return denied;
  if (!hasKey(d.env)) return refuse(aiProvider(d.env) === "anthropic" ? ANTHROPIC_KEY_MISSING : MISSING_SETTINGS, 500);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    raw = undefined;
  }
  const sent = (raw as { lines?: unknown } | null | undefined)?.lines;
  if (Array.isArray(sent) && charsOf(sent) > V2_MAX_CV_CHARS) return refuse(LIVE_CV_TOO_LONG(charsOf(sent)), 413);
  const parsed = interviewBody.safeParse(raw);
  if (!parsed.success) return refuse(INTERVIEW_INVALID, 400);
  const { title, targets } = parsed.data;
  if (charsOf(targets.flatMap((t) => [t.quote, t.summary])) > MAX_REQUIREMENT_CHARS) return refuse(REQUIREMENTS_TOO_MANY, 413);
  const lines = toLogical(parsed.data.lines).map((l) => ({ id: l.id, text: l.text }));
  const slots = planSlots(targets);
  const prompt = interviewPrompt(title, slots, lines);

  const most = mostCallMicro(modelFor("interviewPrep", d.env), INTERVIEW_INSTRUCTIONS, prompt, STEP_CONFIG.interviewPrep.maxTokens);
  if (most !== null && most > interviewMaxUsd(d.env) * 1_000_000) {
    d.log("interview: not sent, over the cost cap");
    return refuse(INTERVIEW_TOO_COSTLY, 413);
  }
  if (!d.cap.take(interviewDailyCap(d.env)).ok) return refuse(INTERVIEW_DAILY_CAP_REACHED, 429);
  try {
    const said = await ask(d, "interviewPrep", INTERVIEW_INSTRUCTIONS, prompt, interviewSchema);
    return jsonNoStore(checkInterview(said, slots, lines, title));
  } catch (error) {
    if ((error as { message?: unknown } | null)?.message === CUT_MESSAGE) {
      d.log("interview: the answer was cut off at the output limit");
      return refuse(INTERVIEW_CUT_OFF, 502);
    }
    const failure = describeFailure(error);
    d.log(failure.log.replace(/^v2 check:/, "interview:"));
    return refuse(failure.message, failure.status);
  }
}
