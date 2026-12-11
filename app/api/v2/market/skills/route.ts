import { checkAccess } from "@/lib/ai/accessCode";
import { generateFor } from "@/lib/v2/ai/liveGenerate";
import { makeLiveGenerate } from "@/lib/v2/live/openrouterModel";
import { marketCap } from "@/lib/v2/market/cap";
import { handleSkills } from "@/lib/v2/market/handler";

// CR-87: POST { requirements } -> { items: [{ id, skill }] }: one standard skill name for each requirement of an ad. Behind MARKET_ENABLED (404 without it). The logic is lib/v2/market/handler.ts. Stores nothing.
export const maxDuration = 120;

export async function POST(request: Request) {
  return handleSkills(request, {
    env: process.env,
    generate: generateFor(() => makeLiveGenerate()),
    cap: marketCap,
    access: (req) => checkAccess(req),
    log: (line) => console.log(line),
  });
}
