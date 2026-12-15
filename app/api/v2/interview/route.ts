import { checkAccess } from "@/lib/ai/accessCode";
import { generateFor } from "@/lib/v2/ai/liveGenerate";
import { interviewCap } from "@/lib/v2/interview/cap";
import { handleInterview } from "@/lib/v2/interview/handler";
import { makeLiveGenerate } from "@/lib/v2/live/openrouterModel";

// CR-90: POST { title, lines, targets } -> { items, asked, dropped, rejected }: likely interview questions with outlines from the CV's own lines, already checked by code. Behind INTERVIEW_ENABLED (404
// without it). The logic is lib/v2/interview/handler.ts. Stores nothing.
export const maxDuration = 120;

export async function POST(request: Request) {
  return handleInterview(request, {
    env: process.env,
    generate: generateFor(() => makeLiveGenerate()),
    cap: interviewCap,
    access: (req) => checkAccess(req),
    log: (line) => console.log(line),
  });
}
