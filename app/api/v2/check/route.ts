import { checkAccess } from "@/lib/ai/accessCode";
import { dailyCap } from "@/lib/v2/live/dailyCap";
import { handleCheck } from "@/lib/v2/live/handler";
import { makeLiveGenerate } from "@/lib/v2/live/openrouterModel";

// CR-54 part C: POST { lines, adText } -> { report }, or { error }. The v2 check: read the CV, read the ad, match, code decides, verdict (lib/v2/live/pipeline.ts). BEHIND THE SWITCH: with V2_ENABLED
// not "true" it answers 404 and nothing else happens. The logic is lib/v2/live/handler.ts; this file only wires it. It stores nothing and logs one line a check and one for each AI call (CR-60), never a
// word of the CV or the ad.
export const maxDuration = 60;

export async function POST(request: Request) {
  return handleCheck(request, {
    env: process.env,
    generate: makeLiveGenerate(),
    cap: dailyCap,
    access: (req) => checkAccess(req),
    log: (line) => console.log(line),
    now: () => new Date(),
  });
}
