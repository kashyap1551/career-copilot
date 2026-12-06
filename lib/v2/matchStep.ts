import { candidateLines } from "./candidates";
import type { CheckedRequirement } from "./check";
import type { LogicalLine } from "./logicalLines";
import { MATCH_INSTRUCTIONS_D, matchPromptD } from "./promptsD";

// CR-47 part C.3: the flag V2_MATCH_STEP. "candidates" switches the evidence step on for the scripts that read it (scripts/v2/match1Main.ts); anything else, or nothing, is "all": today's
// matching, where the model gets the whole CV. THE APP DOES NOT READ THIS FLAG (tests/v2/matchStep.test.ts looks): the app keeps today's matching until a measured run wins.

export type MatchStep = "all" | "candidates";
export const MATCH_STEP_ENV = "V2_MATCH_STEP";

export function matchStepFrom(env: Record<string, string | undefined>): MatchStep {
  return env[MATCH_STEP_ENV] === "candidates" ? "candidates" : "all";
}

// What the evidence step sends for one matching: the instructions, the prompt, and the lines chosen for each requirement (for the record).
export function candidateCall(reqs: CheckedRequirement[], lines: LogicalLine[]): { system: string; prompt: string; shown: Record<string, string[]> } {
  const withLines = reqs.map((r) => ({ id: r.id, group: r.group, type: r.type, quote: r.quote, lines: candidateLines({ id: r.id, type: r.type, quote: r.quote }, lines) }));
  return { system: MATCH_INSTRUCTIONS_D, prompt: matchPromptD(withLines), shown: Object.fromEntries(withLines.map((r) => [r.id, r.lines.map((l) => l.id)])) };
}
