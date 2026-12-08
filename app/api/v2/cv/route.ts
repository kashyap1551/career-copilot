import { checkAccess } from "@/lib/ai/accessCode";
import { aiPaused, PAUSED_MESSAGE, PAUSED_STATUS } from "@/lib/ai/enabled";
import { ReadAdError } from "@/lib/ai/errors";
import { jsonNoStore } from "@/lib/ai/noStore";
import { readCvRequestSchema } from "@/lib/schemas/cv";
import { liveEnabled } from "@/lib/v2/live/config";
import { NOT_AVAILABLE } from "@/lib/v2/live/wording";
import { readCvV2 } from "@/lib/v2/readCvV2";

// CR-45 part 4: POST { lines } -> { cv }, or { error }. The v2 CV reading (docs/V2-PRD.md 4.1). The same doors as /api/cv, in the same order: the kill switch, then the
// access code, then the body. The lines are the logical lines the browser made, with contact details already removed there; this route never edits a line, it
// only refuses a request that is too big or still holds contact details. One reading, no retry. It stores nothing and logs nothing about the CV.
export async function POST(request: Request) {
  if (!liveEnabled()) return jsonNoStore({ error: NOT_AVAILABLE }, { status: 404 }); // CR-62b: first of the doors, as /api/v2/check
  if (aiPaused()) return jsonNoStore({ error: PAUSED_MESSAGE }, { status: PAUSED_STATUS });
  const denied = checkAccess(request);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: 'Send JSON like { "lines": ["first line", "second line"] }.' }, { status: 400 });
  }
  const parsed = readCvRequestSchema.safeParse(body);
  if (!parsed.success) return jsonNoStore({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });

  try {
    const { cv } = await readCvV2(parsed.data.lines);
    return jsonNoStore({ cv });
  } catch (error) {
    if (error instanceof ReadAdError) return jsonNoStore({ error: error.message }, { status: error.status });
    return jsonNoStore({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
