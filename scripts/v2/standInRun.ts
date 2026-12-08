import { NoObjectGeneratedError } from "ai";
import type { Generate } from "../../lib/v2/callModel";
import type { CallLog } from "../../lib/v2/live/callLog";
import { TokenCapStop } from "../../lib/v2/live/errors";
import { runLiveCheck } from "../../lib/v2/live/pipeline";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F } from "../../lib/v2/promptsF";
import { cvFactsSchemaE } from "../../lib/v2/schemasE";

// CR-61b B.3: THE STAND-IN. It runs the app's REAL check (lib/v2/live/pipeline.ts: the prompts, the room of each answer, the token cap) with made-up texts and a stand-in for the AI service. No network,
// no key, no AI call. It answers: would a check of this size finish, and what would it have used after each step?
// WHAT IT ASSUMES (SET-2's numbers, no word of an ad or a CV):
//   input of a request   (instructions + prompt) / 3 + 1,300 tokens
//   "cv" answer          2,258 tokens for a CV of 3,554 characters, in proportion
//   "cvfacts" answer     202 for 860, in proportion
//   "ad" answer          4,057 for an ad of 6,664, in proportion
//   "match" answer       2,988 for an ad of 6,664, in proportion (the matching on SET-2's longest ad)
//   requirements         25, unless a case says otherwise
// An answer longer than its room is cut off, as the service would do it, so the check then needs its repair.

export type StandInCase = { cvChars: number; adChars: number; requirements?: number };
export type StandInStep = { step: string; tokensIn: number; tokensOut: number; repaired: boolean; after: number };
export type StandInResult = { cvChars: number; adChars: number; requirements: number; finished: boolean; stoppedAtCap: boolean; steps: StandInStep[] };

export const STAND_IN_CASES: StandInCase[] = [
  { cvChars: 8000, adChars: 8000 },
  { cvChars: 8000, adChars: 6000 },
  { cvChars: 8000, adChars: 4000 },
  { cvChars: 3554, adChars: 8000 },
];
export const STAND_IN_REQUIREMENTS = 25;

// made-up CV lines of 100 characters, and one shorter, that add up to `chars` as the page counts them
function madeUpCv(chars: number): string[] {
  const full = (i: number) => `Made-up line ${i} ${"kept the made-up records ".repeat(4)}`.slice(0, 99) + ".";
  const lines = Array.from({ length: Math.floor(chars / 100) }, (_, i) => full(i + 1));
  if (chars % 100) lines.push(full(lines.length + 1).slice(0, chars % 100 - 1) + ".");
  return lines;
}

function madeUpAd(chars: number, requirements: number) {
  const quotes = Array.from({ length: requirements }, (_, i) => `Made-up requirement ${i + 1} of the invented ad`);
  const text = `${quotes.join(". ")}. ${"filler ".repeat(4000)}`.slice(0, chars - 1) + ".";
  const read = { title: null, company: null, requirements: quotes.map((quote) => ({ group: "must", type: "tool", quote, summary: "made up", logistics: null })) };
  return { text, read };
}

export async function runStandInCase({ cvChars, adChars, requirements = STAND_IN_REQUIREMENTS }: StandInCase): Promise<StandInResult> {
  const lines = madeUpCv(cvChars);
  const ad = madeUpAd(adChars, requirements);
  const answers = {
    cv: { tokens: Math.ceil((2258 * cvChars) / 3554), output: { location: null, languages: [], education: [], experience: [], projects: [], skills: [] } },
    cvfacts: { tokens: Math.ceil((202 * cvChars) / 860), output: { place: null, availability: [], permits: [] } },
    ad: { tokens: Math.ceil((4057 * adChars) / 6664), output: ad.read },
    match: { tokens: Math.ceil((2988 * adChars) / 6664), output: { results: [] } },
  };

  const generate: Generate = async ({ system, prompt, schema, maxOutputTokens }) => {
    const kind = system === CV_INSTRUCTIONS_F ? (schema === cvFactsSchemaE ? "cvfacts" : "cv") : system === AD_INSTRUCTIONS_F ? "ad" : "match";
    const { tokens, output } = answers[kind];
    const inputTokens = Math.ceil((system.length + prompt.length) / 3) + 1300;
    if (tokens > maxOutputTokens) {
      const usage = { inputTokens, outputTokens: maxOutputTokens, totalTokens: inputTokens + maxOutputTokens };
      throw new NoObjectGeneratedError({ message: "cut off", text: "{", response: { id: "stand-in", timestamp: new Date(0), modelId: "stand-in" }, usage: usage as never, finishReason: "length" });
    }
    return { output, usage: { inputTokens, outputTokens: tokens }, finishReason: "stop" };
  };

  const steps: StandInStep[] = [];
  const onCall = (e: CallLog) => steps.push({ step: e.step, tokensIn: e.tokensIn, tokensOut: e.tokensOut, repaired: e.repaired, after: e.checkTokens });
  let stoppedAtCap = false;
  const finished = await runLiveCheck({ lines, adText: ad.text }, { generate, modelId: "stand-in", onCall }).then(
    () => true,
    (error: unknown) => {
      stoppedAtCap = error instanceof TokenCapStop;
      return false;
    },
  );
  return { cvChars: lines.reduce((n, l) => n + l.length, 0), adChars: ad.text.length, requirements, finished, stoppedAtCap, steps };
}
