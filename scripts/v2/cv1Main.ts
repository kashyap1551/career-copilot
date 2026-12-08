import { DEMO_CV_LINES } from "../../lib/demo/data";
import { waitForTokens } from "../../lib/engine/evalCvRun";
import { Budget, estimateInput } from "../../lib/v2/budget";
import type { FailureWords, ModelCallError } from "../../lib/v2/callModel";
import { cvLogicalLines } from "../../lib/v2/cvLines";
import { scoreCv1, MUST_BE_SKILLS, NOT_SKILLS, type Cv1Reading, type InventedRead } from "../../lib/v2/cv1";
import type { V2Cv } from "../../lib/v2/cvProfile";
import type { LogicalLine } from "../../lib/v2/logicalLines";
import { V2_OUT, V2_TASK_MODELS } from "../../lib/v2/models";
import { CV_INSTRUCTIONS, cvPrompt, instructionsHash } from "../../lib/v2/prompts";
import { readCvV2, type CvCall } from "../../lib/v2/readCvV2";
import { failedLine } from "./failureWords";

// CR-45 part 4.8: the logic of `npm run v2:cv1`, the live check CV-1 (docs/v2/CV-1-PLAN.md). Everything touched from outside is PASSED IN; the wiring is scripts/v2/cv1.ts
// and no test imports it.
//   npm run v2:cv1 -- --dry     prints the plan, the bar, the cap and the command. No AI call, no settings file read, no network.
//   the real run                needs V2_CV1_GO=yes and EXPECT_INSTRUCTIONS_HASH (printed by --dry).
// One run, three calls (the owner's CV first), ONE try each: nothing retries here. At most 15,000 tokens in all: before each call the worst case is asked of the budget.
// The raw readings go to local-data/v2-cv1/ (ignored by git); the results file holds counts, the 8 named skills and the 4 noise items, and no other CV words.

export const CV1_DIR = "local-data/v2-cv1";
export const CV1_RESULTS = "docs/v2/CV-1-RESULTS.md";
export const CV1_CAP = 15_000;
export const CV1_COMMAND = "V2_CV1_GO=yes EXPECT_INSTRUCTIONS_HASH=<the hash above> npm run v2:cv1";
const OWNER_FILE = "fixtures/private-cvs/owner-test.txt";
const DEV_FILE = "fixtures/known-cases/sam-example-cv.txt";

export type Cv1Deps = {
  args: string[];
  env: Record<string, string | undefined>;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  call?: CvCall; // the real call when left out (lib/v2/readCvV2.ts)
  sleep: (ms: number) => Promise<void>;
  now: () => Date;
  out: (t: string) => void;
  err: (t: string) => void;
};

type Saved = { cv?: V2Cv; lines?: LogicalLine[]; tokens: number; seconds: number; repaired: boolean; failed?: { status: number | undefined; words?: FailureWords } };

export async function cv1Main(d: Cv1Deps): Promise<number> {
  const dry = d.args.includes("--dry");
  const sources: { id: "owner" | "analyst" | "dev"; text: string | null }[] = [
    { id: "owner", text: d.read(OWNER_FILE) },
    { id: "analyst", text: DEMO_CV_LINES.join("\n") },
    { id: "dev", text: d.read(DEV_FILE) },
  ];
  const missing = sources.filter((s) => s.text === null).map((s) => s.id);
  if (missing.length > 0) {
    d.err(`A CV file is missing (${missing.join(", ")}). Nothing was sent.\n`);
    return 1;
  }
  const cvs = sources.map((s) => ({ id: s.id, texts: cvLogicalLines(s.text!).lines.map((l) => l.text) }));
  const hash = instructionsHash();
  d.out(
    [
      `CV-1: ${cvs.length} CVs (${cvs.map((c) => `${c.id} ${c.texts.length} lines`).join(", ")}), one reading each, one run.`,
      `The bar: the owner's CV keeps the ${MUST_BE_SKILLS.length} named skills (${MUST_BE_SKILLS.join(", ")}) and none of the ${NOT_SKILLS.length} noise items (${NOT_SKILLS.join(", ")}) as skills; languages and place are filled; every item has its words in its lines; the two invented CVs read without a refusal.`,
      `Budget: at most ${CV1_CAP} tokens in all; each call is asked of the budget at its worst case first.`,
      `Instructions hash: ${hash}`,
      "",
    ].join("\n"),
  );
  if (dry) {
    d.out(`Dry run: no AI call, no settings file read, no network. The command for the owner:\n  ${CV1_COMMAND.replace("<the hash above>", hash)}\n`);
    return 0;
  }
  if (d.env.V2_CV1_GO !== "yes") {
    d.err("A real run needs V2_CV1_GO=yes, typed by the owner.\n");
    return 1;
  }
  if (d.env.EXPECT_INSTRUCTIONS_HASH !== hash) {
    d.err("EXPECT_INSTRUCTIONS_HASH does not match the prompt texts. Nothing was sent.\n");
    return 1;
  }
  d.loadEnv();
  if (!d.env.GROQ_API_KEY) {
    d.err("GROQ_API_KEY is not set. Nothing was sent.\n");
    return 1;
  }

  const model = V2_TASK_MODELS.cv;
  const budget = new Budget(CV1_CAP, CV1_CAP);
  const got: Record<string, Saved | null> = {};
  let stopped: string | null = null;
  let lastLimits: Record<string, string> | null = null; // what Groq said was left of the minute after the last call
  for (const cv of cvs) {
    const file = `${CV1_DIR}/${cv.id}.json`;
    const kept = d.read(file);
    if (kept !== null) {
      const saved = JSON.parse(kept) as Saved;
      budget.add(model.id, saved.tokens);
      got[cv.id] = saved;
      continue;
    }
    const worst = estimateInput(CV_INSTRUCTIONS.length + cvPrompt(cv.texts.map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] }))).length) + V2_OUT.cv;
    if (!budget.allows(model.id, worst)) {
      stopped = `the token cap would be passed before the reading of ${cv.id}`;
      d.err(`Stopped: ${stopped}\n`);
      got[cv.id] = null;
      continue;
    }
    // paced by Groq's own headers (the first live run asked three readings in 4 seconds and the last two were refused with 429)
    if (lastLimits) await d.sleep(Math.max(1500, waitForTokens(lastLimits, worst, 0)));
    let saved: Saved;
    let refused: FailureWords | undefined; // CR-59: readCvV2 turns an error into the app's words, so the call's own are taken here first
    const inner = d.call;
    const call: typeof inner = inner && (async (a) => inner(a).catch((e: ModelCallError) => { refused = e.failureWords; throw e; }));
    try {
      const r = await readCvV2(cv.texts, { call, now: d.now() });
      saved = { cv: r.cv, lines: r.lines, tokens: r.tokens, seconds: r.seconds, repaired: r.repaired };
      lastLimits = r.limits;
    } catch (error) {
      const e = error as { status?: number };
      saved = { tokens: 0, seconds: 0, repaired: false, failed: { status: e.status, ...(refused ? { words: refused } : {}) } };
    }
    d.write(file, `${JSON.stringify(saved)}\n`);
    if (saved.failed) d.err(failedLine(`cv ${cv.id}`, saved.failed.status, saved.failed.words));
    budget.add(model.id, saved.tokens);
    got[cv.id] = saved;
  }

  const owner = got.owner;
  const invented: InventedRead[] = (["analyst", "dev"] as const).map((id) => ({ name: id, answered: Boolean(got[id]?.cv), skills: got[id]?.cv?.skills.length ?? 0 }));
  const scored = owner?.cv && owner.lines ? scoreCv1({ cv: owner.cv, lines: owner.lines } as Cv1Reading, invented) : { checks: [{ name: "The owner's CV was read", ok: false, detail: owner?.failed ? `failed, status ${owner.failed.status ?? "none"}` : "not read" }], pass: false };
  const used = budget.usedTotal();
  const md = [
    "# CV-1 results (CR-45)",
    "",
    "Written by `scripts/v2/cv1.ts` from the saved readings. Counts and the named skills only; no other CV words.",
    "",
    `Tokens used: ${used} of ${CV1_CAP}.${stopped ? ` **The run stopped early: ${stopped}.**` : ""}`,
    "",
    "| Check | Met | Detail |",
    "|---|---|---|",
    ...scored.checks.map((c) => `| ${c.name} | ${c.ok ? "yes" : "NO"} | ${c.detail} |`),
    "",
    `Every check met: **${scored.pass ? "yes" : "no"}**.`,
    "",
    "| CV | Tokens | Seconds | Repaired | Skills | Could not confirm |",
    "|---|---|---|---|---|---|",
    ...cvs.map((c) => {
      const s = got[c.id];
      return `| ${c.id} | ${s?.tokens ?? 0} | ${s?.seconds ?? 0} | ${s?.repaired ? "yes" : ""} | ${s?.cv?.skills.length ?? 0} | ${s?.cv?.unconfirmed.length ?? 0} |`;
    }),
    "",
  ].join("\n");
  d.write(CV1_RESULTS, md);
  d.out(`\nResults written to ${CV1_RESULTS}. Tokens: ${used}. Every check met: ${scored.pass}.\n`);
  return 0;
}
