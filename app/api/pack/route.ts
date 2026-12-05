import { checkAccess } from "@/lib/ai/accessCode";
import { aiPaused, PAUSED_MESSAGE, PAUSED_STATUS } from "@/lib/ai/enabled";
import { ReadAdError } from "@/lib/ai/errors";
import { jsonNoStore } from "@/lib/ai/noStore";
import { writePack } from "@/lib/ai/writePack";
import { containsContactDetails } from "@/lib/cv/redact";
import { packRequestSchema } from "@/lib/schemas/pack";
import { PACK_CONTACT, PACK_SEND_JSON, PACK_WRONG_FIELDS } from "@/lib/shell/packWording";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md section 2). POST { title, company, requirements, lines } -> { pack, dropped }, or { error }. The requirements are the
// ad's own words with what the fit report found; the lines are lines of the person's CV with their numbers. The AI writes the pack; plain code checks every
// item (lib/engine/packCheck.ts) and only what passed goes back. The order is the order of the other AI routes: kill switch, access code, body, schema,
// contact details, the call. It stores nothing, keeps no cache, and logs nothing about the text. One call, no retry (lib/ai/writePack.ts).
export async function POST(request: Request) {
  if (aiPaused()) {
    return jsonNoStore({ error: PAUSED_MESSAGE }, { status: PAUSED_STATUS });
  }

  const denied = checkAccess(request);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonNoStore({ error: PACK_SEND_JSON }, { status: 400 });
  }

  const parsed = packRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore({ error: PACK_WRONG_FIELDS }, { status: 400 });
  }

  // The CV lines are checked again for email addresses, phone numbers and links, with the same function /api/cv uses. The ad's words are not cleaned.
  if (parsed.data.lines.some((l) => containsContactDetails(l.text))) {
    return jsonNoStore({ error: PACK_CONTACT }, { status: 400 });
  }

  try {
    const written = await writePack(parsed.data);
    return jsonNoStore({ pack: written.pack, dropped: written.dropped });
  } catch (error) {
    if (error instanceof ReadAdError) {
      return jsonNoStore(
        {
          error: error.message,
          ...(process.env.NODE_ENV !== "production" && error.detail ? { detail: error.detail } : {}),
        },
        { status: error.status },
      );
    }
    console.error("pack: unexpected error in route");
    return jsonNoStore({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
