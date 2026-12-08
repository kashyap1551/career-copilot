import { DEMO_CV_LINES } from "../../lib/demo/data";
import { Budget, estimateInput } from "../../lib/v2/budget";
import type { Answered, FailureWords, ModelCallError } from "../../lib/v2/callModel";
import { cvLogicalLines } from "../../lib/v2/cvLines";
import { buildV2Cv, type V2Cv } from "../../lib/v2/cvProfile";
import { MUST_BE_SKILLS, NOT_SKILLS, scoreCv1, type InventedRead } from "../../lib/v2/cv1";
import type { LogicalLine } from "../../lib/v2/logicalLines";
import { V2_OUT, V2_TASK_MODELS } from "../../lib/v2/models";
import { DailyLimitStop, lastLimitSeen, Pacer, pacedCall } from "../../lib/v2/pacer";
import { cvPrompt } from "../../lib/v2/prompts";
import { CV_INSTRUCTIONS_C, cvInstructionsHashC } from "../../lib/v2/promptsC";
import { toLogical } from "../../lib/v2/readCvV2";
import { cvReadSchemaC, type CvReadC } from "../../lib/v2/schemas";
import { failedLine } from "./failureWords";

// CR-45c part C.4: the logic of `npm run v2:cv2`, the second live check of the v2 CV reading (docs/v2/CV-2-PLAN.md). Everything touched from outside is PASSED IN; the wiring
// is scripts/v2/cv2.ts and no test imports it.
//   npm run v2:cv2 -- --dry     prints the plan, the bar, the cap, the hash and the command. No AI call, no settings file read, no network.
//   the real run                needs V2_CV2_GO=yes and EXPECT_INSTRUCTIONS_HASH (printed by --dry).
// Three readings (the owner's CV first), the CV prompt of lib/v2/promptsC.ts (each skill its own item, the level in its own field), the same bar as CV-1, at most 15,000 tokens.
// Paced by Groq's headers (lib/v2/pacer.ts); after a 429 that names a wait: that wait and another ask, up to 3 waits for one call; a daily limit stops the run cleanly.
// Saved readings are kept and rebuilt by the current code (no new call); a saved reading that is a failed call is asked again when the command is typed again.

export const CV2_DIR = "local-data/v2-cv2";
export const CV2_RESULTS = "docs/v2/CV-2-RESULTS.md";
export const CV2_CAP = 15_000;
export const CV2_COMMAND = "V2_CV2_GO=yes EXPECT_INSTRUCTIONS_HASH=<the hash above> npm run v2:cv2";
const OWNER_FILE = "fixtures/private-cvs/owner-test.txt";
const DEV_FILE = "fixtures/known-cases/sam-example-cv.txt";
const MIN_GAP_MS = 1500;

export type Cv2Call = (a: { model: typeof V2_TASK_MODELS.cv; system: string; prompt: string; schema: typeof cvReadSchemaC; maxOutputTokens: number }) => Promise<Answered<CvReadC>>;
export type Cv2Deps = {
  args: string[];
  env: Record<string, string | undefined>;
  loadEnv: () => void;
  read: (path: string) => string | null;
  write: (path: string, text: string) => void;
  call: Cv2Call;
  sleep: (ms: number) => Promise<void>;
  now: () => number; // milliseconds
  out: (t: string) => void;
  err: (t: string) => void;
};

type Saved = { read?: CvReadC; lines?: LogicalLine[]; tokens: number; seconds: number; repaired: boolean; limits?: Record<string, string>; failed?: { status: number | undefined; type?: string; code?: string; retryAfterMs?: number; message?: string; words?: FailureWords } };
type Got = Saved & { cv?: V2Cv };

// CR-46: the failed record keeps the status, the service's type and code, the wait it named and its own words about the limit (organisation id removed); no CV text
const failedRecord = (e: ModelCallError) => ({ status: e.status, ...(e.type ? { type: e.type } : {}), ...(e.code ? { code: e.code } : {}), ...(e.retryAfterMs !== undefined ? { retryAfterMs: e.retryAfterMs } : {}), ...(e.serviceMessage ? { message: e.serviceMessage } : {}), ...(e.failureWords ? { words: e.failureWords } : {}) });

export async function cv2Main(d: Cv2Deps): Promise<number> {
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
  const hash = cvInstructionsHashC();
  d.out(
    [
      `CV-2: ${cvs.length} CVs (${cvs.map((c) => `${c.id} ${c.texts.length} lines`).join(", ")}), one reading each, the CV prompt of lib/v2/promptsC.ts.`,
      `The bar (the same as CV-1): the owner's CV keeps the ${MUST_BE_SKILLS.length} named skills (${MUST_BE_SKILLS.join(", ")}) as the names of items, after the code's split of joined phrases, and none of the ${NOT_SKILLS.length} noise items (${NOT_SKILLS.join(", ")}) as skills; languages and place are filled; every item has its words in its lines; the two invented CVs read without a refusal.`,
      `Budget: at most ${CV2_CAP} tokens in all; each call is asked of the budget at its worst case first. Paced by Groq's headers; after a 429 that names a wait, that wait and another ask, up to 3 waits for one call; a daily limit stops the run.`,
      `Instructions hash: ${hash}`,
      "",
    ].join("\n"),
  );
  if (dry) {
    d.out(`Dry run: no AI call, no settings file read, no network. The command for the owner:\n  ${CV2_COMMAND.replace("<the hash above>", hash)}\n`);
    return 0;
  }
  if (d.env.V2_CV2_GO !== "yes") {
    d.err("A real run needs V2_CV2_GO=yes, typed by the owner.\n");
    return 1;
  }
  if (d.env.EXPECT_INSTRUCTIONS_HASH !== hash) {
    d.err("EXPECT_INSTRUCTIONS_HASH does not match the prompt text. Nothing was sent.\n");
    return 1;
  }
  d.loadEnv();
  if (!d.env.GROQ_API_KEY) {
    d.err("GROQ_API_KEY is not set. Nothing was sent.\n");
    return 1;
  }

  const model = V2_TASK_MODELS.cv;
  const budget = new Budget(CV2_CAP, CV2_CAP);
  // CR-49 part D: start with the last limit saved with this model's answers (the readings of this script), 6,000 when none names one
  const ownSaved = cvs.map((c) => d.read(`${CV2_DIR}/${c.id}.json`)).filter((t): t is string => t !== null).map((t) => JSON.parse(t) as Saved);
  const pacer = new Pacer({ now: d.now, sleep: d.sleep }, lastLimitSeen(ownSaved));
  const got: Record<string, Got | null> = {};
  let stopped: string | null = null;
  let lastEnd = 0;
  for (const cv of cvs) {
    const file = `${CV2_DIR}/${cv.id}.json`;
    const lines = toLogical(cv.texts);
    const kept = d.read(file);
    if (kept !== null) {
      const saved = JSON.parse(kept) as Saved;
      if (!saved.failed && saved.read) {
        budget.add(model.id, saved.tokens);
        got[cv.id] = { ...saved, cv: buildV2Cv(saved.read, saved.lines ?? lines, new Date(d.now())) };
        continue;
      }
      // a saved failure is asked again; its record is kept
      let n = 1;
      while (d.read(`${CV2_DIR}/failed/${cv.id}-${n}.json`) !== null) n++;
      d.write(`${CV2_DIR}/failed/${cv.id}-${n}.json`, kept);
    }
    const prompt = cvPrompt(lines);
    const worst = estimateInput(CV_INSTRUCTIONS_C.length + prompt.length) + V2_OUT.cv;
    if (!budget.allows(model.id, worst)) {
      stopped = `the token cap would be passed before the reading of ${cv.id}`;
      d.err(`Stopped: ${stopped}\n`);
      got[cv.id] = null;
      continue;
    }
    if (lastEnd !== 0 && d.now() - lastEnd < MIN_GAP_MS) await d.sleep(MIN_GAP_MS - (d.now() - lastEnd));
    let saved: Saved;
    try {
      const outcome = await pacedCall({
        pacer,
        model: model.id,
        worst,
        call: () => d.call({ model, system: CV_INSTRUCTIONS_C, prompt, schema: cvReadSchemaC, maxOutputTokens: V2_OUT.cv }),
        now: d.now,
        sleep: d.sleep,
        log: (line) => d.out(`${line}\n`),
        count: "requested", // CR-46: a call counts as its input plus the most it may write, for a minute after it ended
        maxOut: V2_OUT.cv,
      });
      saved = outcome.ok
        ? { read: outcome.result.data, lines, tokens: outcome.result.usage.inputTokens + outcome.result.usage.outputTokens, seconds: outcome.result.seconds, repaired: outcome.result.repaired, limits: outcome.result.limits }
        : { tokens: 0, seconds: 0, repaired: false, failed: failedRecord(outcome.error as ModelCallError) };
    } catch (error) {
      if (error instanceof DailyLimitStop) {
        d.err(`Stopped: the daily allowance of ${error.model} is used up. Tomorrow's allowance is needed: type the same command again then. Every saved reading is kept; no results file was written.\n`);
        return 2;
      }
      throw error;
    }
    d.write(file, `${JSON.stringify(saved)}\n`);
    if (saved.failed) d.err(failedLine(`cv ${cv.id}`, saved.failed.status, saved.failed.words)); // CR-59
    budget.add(model.id, saved.tokens);
    lastEnd = d.now();
    got[cv.id] = { ...saved, cv: saved.read ? buildV2Cv(saved.read, lines, new Date(d.now())) : undefined };
  }

  // CR-47 part D.1 (CR-46's open point): a run in which a reading failed, or was never asked, is not scored: no checks, no verdict. The same command asks only what failed or is missing.
  const failedReads = cvs.filter((c) => got[c.id]?.failed);
  const notAsked = cvs.filter((c) => got[c.id] === null || got[c.id] === undefined);
  if (failedReads.length > 0 || notAsked.length > 0) {
    const used = budget.usedTotal();
    const why = (f: NonNullable<Saved["failed"]>) => `status ${f.status ?? "none"}${f.type ? `, type ${f.type}` : ""}${f.code ? `, code ${f.code}` : ""}${f.message ? `; its words: «${f.message.replace(/\|/g, "/")}»` : ""}`;
    const md = [
      "# CV-2 results (CR-45c)",
      "",
      "Written by `scripts/v2/cv2.ts` from the saved readings. Counts and the named skills only; no other CV words.",
      "",
      `Tokens used: ${used} of ${CV2_CAP}.${stopped ? ` **The run stopped early: ${stopped}.**` : ""}`,
      "",
      failedReads.length > 0 ? `**Incomplete: ${failedReads.length} of ${cvs.length} readings failed. Not scored.**` : `**Incomplete: the run stopped before ${notAsked.length} ${notAsked.length === 1 ? "reading was" : "readings were"} asked. Not scored.**`,
      "",
      ...(failedReads.length > 0 && notAsked.length > 0 ? [`${notAsked.length} more ${notAsked.length === 1 ? "reading was" : "readings were"} never asked.`, ""] : []),
      "No checks and no verdict are shown: a run with a reading missing says nothing about the reading. The same command asks only what failed or is missing and keeps every answer.",
      "",
      ...(failedReads.length > 0 ? ["### Readings that failed", "", "| CV | What the service answered |", "|---|---|", ...failedReads.map((c) => `| ${c.id} | ${why(got[c.id]!.failed!)} |`), ""] : []),
      "### Readings",
      "",
      "| CV | Tokens | Seconds | Repaired | Ran |",
      "|---|---|---|---|---|",
      ...cvs.map((c) => {
        const g = got[c.id];
        return `| ${c.id} | ${g?.tokens ?? 0} | ${g?.seconds ?? 0} | ${g?.repaired ? "yes" : ""} | ${g?.read ? "yes" : g?.failed ? "failed" : "not asked"} |`;
      }),
      "",
    ].join("\n");
    d.write(CV2_RESULTS, md);
    d.out(`\nResults written to ${CV2_RESULTS}. Tokens: ${used}. Incomplete: not scored. Type the same command again to finish.\n`);
    return 0;
  }

  const owner = got.owner;
  const invented: InventedRead[] = (["analyst", "dev"] as const).map((id) => ({ name: id, answered: Boolean(got[id]?.cv), skills: got[id]?.cv?.skills.length ?? 0 }));
  const scored = owner?.cv && owner.lines ? scoreCv1({ cv: owner.cv, lines: owner.lines }, invented) : { checks: [{ name: "The owner's CV was read", ok: false, detail: owner?.failed ? `failed, status ${owner.failed.status ?? "none"}` : "not read" }], pass: false };
  const used = budget.usedTotal();
  const splitCount = owner?.cv ? owner.cv.skills.filter((s) => s.quote !== undefined).length : 0;
  const md = [
    "# CV-2 results (CR-45c)",
    "",
    "Written by `scripts/v2/cv2.ts` from the saved readings. Counts and the named skills only; no other CV words.",
    "",
    `Tokens used: ${used} of ${CV2_CAP}.${stopped ? ` **The run stopped early: ${stopped}.**` : ""}`,
    "",
    "| Check | Met | Detail |",
    "|---|---|---|",
    ...scored.checks.map((c) => `| ${c.name} | ${c.ok ? "yes" : "NO"} | ${c.detail} |`),
    "",
    `Every check met: **${scored.pass ? "yes" : "no"}**.`,
    "",
    `Skill items the code split or cleaned (owner): ${splitCount} of ${owner?.cv?.skills.length ?? 0}.`,
    "",
    "| CV | Tokens | Seconds | Repaired | Skills | Could not confirm |",
    "|---|---|---|---|---|---|",
    ...cvs.map((c) => {
      const s = got[c.id];
      return `| ${c.id} | ${s?.tokens ?? 0} | ${s?.seconds ?? 0} | ${s?.repaired ? "yes" : ""} | ${s?.cv?.skills.length ?? 0} | ${s?.cv?.unconfirmed.length ?? 0} |`;
    }),
    "",
  ].join("\n");
  d.write(CV2_RESULTS, md);
  d.out(`\nResults written to ${CV2_RESULTS}. Tokens: ${used}. Every check met: ${scored.pass}.\n`);
  return 0;
}
