import { z } from "zod";
import { aiPaused, PAUSED_MESSAGE, PAUSED_STATUS } from "../../ai/enabled";
import { jsonNoStore } from "../../ai/noStore";
import { readCvRequestSchema } from "../../schemas/cv";
import { readRequestSchema } from "../../schemas/job";
import type { Generate } from "../callModel";
import { callLine } from "./callLog";
import { dailyCheckCap, liveEnabled, liveModelId, V2_MAX_AD_CHARS, V2_MAX_CV_CHARS, type Env } from "./config";
import type { DailyCap } from "./dailyCap";
import { liveFailure, TokenCapStop } from "./errors";
import { runLiveCheck } from "./pipeline";
import { DAILY_CAP_REACHED, LIVE_AD_TOO_LONG, LIVE_CV_TOO_LONG, MISSING_SETTINGS, NOT_AVAILABLE } from "./wording";

// CR-54 part C: the logic of POST /api/v2/check (the route only wires it, so that every part is tested with stand-ins). The doors, in the order of the other routes:
//   1. the switch V2_ENABLED (off: 404, as if the route did not exist)  2. the kill switch AI_ENABLED  3. the access code  4. the settings (the key)  5. the body  6. the daily cap  7. the calls.
// A request that is refused before 6 uses nothing from the cap. The log gets ONE line a check: the calls, the tokens and an estimate in dollars, or the status of a failed call, or that the token cap stopped it.
// CR-60: and ONE line for each AI call made, from an allowlist (lib/v2/live/callLog.ts). Never a word of the CV or the ad, never the service's own message. Nothing is stored.

export type HandlerDeps = { env: Env; generate: Generate; cap: DailyCap; access: (request: Request) => Response | null; log: (line: string) => void; now: () => Date };

const bodySchema = z.object({ lines: readCvRequestSchema.shape.lines, adText: readRequestSchema.shape.text });

// CR-61b: version 2's size limits (status 413, the page's own words). Asked BEFORE the body's other checks, which hold version 1's larger limits and would name those. It counts as the page does.
function tooLong(raw: unknown): string | null {
  const body = raw as { lines?: unknown; adText?: unknown } | null;
  if (Array.isArray(body?.lines)) {
    const chars = body.lines.reduce((n: number, line: unknown) => n + (typeof line === "string" ? line.length : 0), 0);
    if (chars > V2_MAX_CV_CHARS) return LIVE_CV_TOO_LONG(chars);
  }
  return typeof body?.adText === "string" && body.adText.trim().length > V2_MAX_AD_CHARS ? LIVE_AD_TOO_LONG : null;
}

export async function handleCheck(request: Request, d: HandlerDeps): Promise<Response> {
  if (!liveEnabled(d.env)) return jsonNoStore({ error: NOT_AVAILABLE }, { status: 404 });
  if (aiPaused()) return jsonNoStore({ error: PAUSED_MESSAGE }, { status: PAUSED_STATUS });
  const denied = d.access(request);
  if (denied) return denied;
  if (!d.env.OPENROUTER_API_KEY) return jsonNoStore({ error: MISSING_SETTINGS }, { status: 500 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonNoStore({ error: 'Send JSON like { "lines": ["first line"], "adText": "the job ad" }.' }, { status: 400 });
  }
  const long = tooLong(raw);
  if (long) return jsonNoStore({ error: long }, { status: 413 });
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) return jsonNoStore({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });

  if (!d.cap.take(dailyCheckCap(d.env)).ok) return jsonNoStore({ error: DAILY_CAP_REACHED }, { status: 429 });

  try {
    const done = await runLiveCheck({ lines: parsed.data.lines, adText: parsed.data.adText }, { generate: d.generate, modelId: liveModelId(d.env), now: d.now(), onCall: (entry) => d.log(callLine(entry)) });
    const cost = done.costMicro === null ? "price unknown" : `about $${(done.costMicro / 1_000_000).toFixed(3)}`;
    d.log(`v2 check: ${done.calls} calls, ${done.usage.inputTokens} tokens in, ${done.usage.outputTokens} out, ${cost}`);
    return jsonNoStore({ report: done.report });
  } catch (error) {
    const status = (error as { status?: unknown } | null)?.status;
    d.log(
      error instanceof TokenCapStop ? "v2 check: stopped at the token cap" : typeof status === "number" ? `v2 check: AI service error, status ${status}` : "v2 check: the answer was not in the expected shape",
    );
    const failure = liveFailure(error);
    return jsonNoStore({ error: failure.message }, { status: failure.status });
  }
}
