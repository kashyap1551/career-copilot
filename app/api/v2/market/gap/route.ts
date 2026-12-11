import { checkAccess } from "@/lib/ai/accessCode";
import { generateFor } from "@/lib/v2/ai/liveGenerate";
import { makeLiveGenerate } from "@/lib/v2/live/openrouterModel";
import { marketCap } from "@/lib/v2/market/cap";
import { handleGap } from "@/lib/v2/market/handler";

// CR-87: POST { lines, targets } -> { items, rejected }: advice for the must-haves the CV does not fully meet, already checked by code. Behind MARKET_ENABLED (404 without it). The logic is lib/v2/market/handler.ts. Stores nothing.
export const maxDuration = 120;

export async function POST(request: Request) {
  return handleGap(request, {
    env: process.env,
    generate: generateFor(() => makeLiveGenerate()),
    cap: marketCap,
    access: (req) => checkAccess(req),
    log: (line) => console.log(line),
  });
}
