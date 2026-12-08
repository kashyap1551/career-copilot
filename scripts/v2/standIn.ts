import { LIVE_OUT, LIVE_TOKEN_CAP } from "../../lib/v2/live/config";
import { runStandInCase, STAND_IN_CASES, STAND_IN_REQUIREMENTS, type StandInResult } from "./standInRun";

// CR-61b B.3: `npx tsx scripts/v2/standIn.ts` prints the stand-in (scripts/v2/standInRun.ts): the app's real check, made-up texts, no network, no AI call. It ends with status 1 if one of the round's
// four cases does not finish without a repair.

const n = (value: number) => value.toLocaleString("en-US");
const STEPS = ["cv", "cvfacts", "ad", "match"] as const;
const clean = (r: StandInResult) => r.finished && !r.steps.some((s) => s.repaired);

function row(r: StandInResult): string {
  const after = STEPS.map((name) => {
    const step = r.steps.find((s) => s.step === name);
    return step ? `${n(step.after)}${step.repaired ? " (repaired)" : ""}` : "not asked";
  });
  const end = clean(r) ? "yes, no repair" : r.finished ? "yes, after a repair" : r.stoppedAtCap ? "NO, stopped at the cap" : "NO, wrong shape";
  return `| ${n(r.cvChars)} | ${n(r.adChars)} | ${r.requirements} | ${after.join(" | ")} | ${end} |`;
}

async function table(title: string, cases: { cvChars: number; adChars: number; requirements?: number }[]) {
  console.log(`\n${title}\n| CV | Ad | Requirements | after cv | after cvfacts | after ad | after match | Finishes |\n|---|---|---|---|---|---|---|---|`);
  const results: StandInResult[] = [];
  for (const c of cases) results.push(await runStandInCase(c));
  for (const r of results) console.log(row(r));
  return results;
}

async function main() {
  console.log(`Stand-in: made-up texts, no AI call. Cap ${n(LIVE_TOKEN_CAP)} tokens; room: ${STEPS.map((s) => `${s} ${n(LIVE_OUT[s])}`).join(", ")}.`);
  const results = await table(`The round's cases (${STAND_IN_REQUIREMENTS} requirements)`, STAND_IN_CASES);
  // for information, never part of the pass: more requirements make the matching's request longer
  await table("For information: more requirements in the ad (SET-2's longest ad gave 36 to the matching)", [36, 47].map((requirements) => ({ cvChars: 8000, adChars: 8000, requirements })));
  process.exit(results.every(clean) ? 0 : 1);
}

void main();
