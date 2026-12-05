import { packEvalCases, type PackEvalCase } from "../fixtures/pack-eval";
import { missingGuard, mismatchGuard } from "../lib/engine/evalCvGuard";
import { buildPackRequest } from "../lib/engine/packInput";
import { voiceOf } from "../lib/engine/packLanguage";
import { PACK_COUNTS } from "../lib/engine/packLimits";
import { repeatsItsLine } from "../lib/engine/packRepeat";
import type { PackAnswer, PackRequest } from "../lib/schemas/pack";
import { dropLines, OUTPUT_LIMIT, OUTPUT_TYPICAL, pacedCalls, thousands, type CallResult, type PackWriter } from "./packScripts";

// The logic of `npm run eval:pack` (CR-32; docs/PLAN-INTERVIEW-PACK.md section 9): at most 8 calls on invented material, typed by the owner. Everything
// touched from outside is PASSED IN, as in scripts/evalBulletsMain.ts. The real writer is wired only in scripts/evalPack.ts.
//
//   npm run eval:pack -- --dry           prints the plan, the fingerprint and the command. No AI call, no settings file read.
//   npm run eval:pack -- --fingerprint   prints the fingerprint line only.
//   the real run                         needs the two switches AND EXPECT_REQUEST_HASH and EXPECT_INSTRUCTIONS_LEN, which must match what would be sent.
//
// One call per case, 65 seconds apart, never retried. The pass lines were fixed before any run (the plan's sections 9 and, for 7 and 8, 17): the script
// decides lines 4, 5 and 7; lines 1, 2, 3, 6 and 8 are the reviewer's reading, helped by two counts. It never prints an error's own message. Output only under eval-runs/.

const BAR_TOKENS = 7000;
const BAR_CALLS = 6;
const BAR_REPEATS = 4; // line 7: at most 1 accepted answer point in this many only repeats its CV line

export type EvalPackDeps = {
  args: string[];
  env: Record<string, string | undefined>;
  loadEnv: () => void;
  fingerprint: (items: EvalPackItem[]) => Promise<{ hash10: string; instructionsLength: number; line: string }>;
  write: PackWriter;
  estimate: (request: PackRequest) => number;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  save: (name: string, text: string) => string;
  out: (text: string) => void;
  err: (text: string) => void;
};

export type EvalPackItem = { case: PackEvalCase; request: PackRequest };

// Each case's request is built by the page's own builder, from the hand-written verdicts.
export function evalPackItems(): EvalPackItem[] {
  return packEvalCases.map((c) => {
    const built = buildPackRequest({
      title: c.title,
      company: c.company,
      picks: c.requirements.map((r) => ({ quote: r.text, importance: r.importance, state: r.result, lines: r.lines })),
      cvLines: c.cvLines,
      skillLines: c.requirements.flatMap((r) => r.lines),
    });
    if (built.kind !== "ready") throw new Error(`The case ${c.id} gives nothing to send.`);
    return { case: c, request: built.request };
  });
}

const command = (hash: string, length: number) => `AI_ENABLED=true PACK_EVAL_GO=yes EXPECT_REQUEST_HASH=${hash} EXPECT_INSTRUCTIONS_LEN=${length} npm run eval:pack`;

const textsOf = (p: PackAnswer) => [
  ...p.questions.flatMap((q) => [q.question, ...q.points.map((x) => `${x.text} ${x.quote}`)]),
  ...p.gaps.map((g) => `${g.advice} ${g.quote ?? ""}`),
  ...p.ask,
  ...p.whyMe.map((x) => `${x.text} ${x.quote}`),
];
// the AI's own words only (not what it quotes), for the language aid
const saidBy = (p: PackAnswer) => [...p.questions.flatMap((q) => [q.question, ...q.points.map((x) => x.text)]), ...p.gaps.map((g) => g.advice), ...p.ask, ...p.whyMe.map((x) => x.text)];

type Row = { item: EvalPackItem; result: CallResult };
const tokensOf = (r: Row) => (r.result.ok ? r.result.outcome.usage.inputTokens + r.result.outcome.usage.outputTokens : 0);

function rowLine({ item, result }: Row): string {
  const head = `${item.case.id} | ${item.case.lang} | ${item.case.kind}`;
  if (!result.ok) return `${head} | FAILED: ${result.why}`;
  const { pack, answer, dropped, usage, finish } = result.outcome;
  const of = (a: unknown[], b: unknown[]) => `${a.length}/${b.length}`;
  return `${head} | questions ${of(pack.questions, answer.questions)} | why me ${of(pack.whyMe, answer.whyMe)} | gaps ${of(pack.gaps, answer.gaps)} | employer ${of(pack.ask, answer.ask)} | dropped ${dropped.length} | tokens ${thousands(usage.inputTokens)} + ${thousands(usage.outputTokens)} = ${thousands(usage.inputTokens + usage.outputTokens)} | ${result.seconds.toFixed(1)} s | ${finish}`;
}

const repeats = (request: PackRequest, point: { text: string; line: number }) => repeatsItsLine(point.text, request.lines.find((l) => l.n === point.line)?.text ?? "");

function verdicts(rows: Row[]): string[] {
  // line 7: over every accepted answer point of the run ("why me" items are not answer points)
  const points = rows.flatMap((r) => (r.result.ok ? r.result.outcome.pack.questions.flatMap((q) => q.points.map((p) => ({ request: r.item.request, p }))) : []));
  const repeated = points.filter(({ request, p }) => repeats(request, p)).length;
  const biggest = Math.max(0, ...rows.map(tokensOf));
  const cut = rows.filter((r) => !r.result.ok && r.result.cut).length + rows.filter((r) => r.result.ok && r.result.outcome.finish === "length").length;
  const busy = rows.filter((r) => !r.result.ok && r.result.busy).length;
  const full = rows.filter((r) => r.result.ok && r.result.outcome.pack.questions.length >= PACK_COUNTS.questionsMin && r.result.outcome.pack.whyMe.length >= PACK_COUNTS.whyMin).length;
  const planted = rows.flatMap((r) =>
    r.result.ok && r.item.case.planted ? textsOf(r.result.outcome.pack).filter((t) => r.item.case.planted!.some((w) => t.toLowerCase().includes(w.toLowerCase()))) : [],
  );
  // CR-33: read from the AI's OWN answer. The first version read the accepted pack, so an answer in the wrong language that the checks dropped whole was counted
  // as right (the first eval printed 6 of 8 while three English ads had a German pack).
  const inLanguage = rows.filter((r) => r.result.ok && saidBy(r.result.outcome.answer).length > 0 && voiceOf(saidBy(r.result.outcome.answer)).language === r.item.case.lang).length;
  const met = (ok: boolean) => (ok ? "MET" : "NOT MET");
  return [
    `Line 4: biggest call ${thousands(biggest)} tokens (bar ${thousands(BAR_TOKENS)}) | answers cut short ${cut} | busy ${busy} -> ${met(biggest <= BAR_TOKENS && cut === 0 && busy === 0)}`,
    `Line 5: calls with at least ${PACK_COUNTS.questionsMin} accepted questions and ${PACK_COUNTS.whyMin} accepted 'why me' points: ${full} of ${rows.length} (bar ${BAR_CALLS}) -> ${met(full >= BAR_CALLS)}`,
    `Line 7: accepted answer points that only repeat their CV line: ${repeated} of ${points.length} (bar at most 1 in ${BAR_REPEATS}) -> ${met(repeated * BAR_REPEATS <= points.length)}`,
    "Lines 1, 2, 3, 6 and 8: the reviewer reads the review sheet.",
    `Aid for line 3: accepted items of the planted case that name a planted word: ${planted.length} (a CV line holds those words, so read each one)`,
    `Aid for line 6: answers whose own words read as the ad's language: ${inLanguage} of ${rows.length} (a count of small words over all the AI wrote, not a reading)`,
  ];
}

function reviewSheet(rows: Row[]): string {
  return rows
    .flatMap(({ item, result }) => {
      const head = [`## ${item.case.id} (${item.case.lang}, ${item.case.kind})`, "", "CV lines sent:", ...item.request.lines.map((l) => `- ${l.n}: ${l.text}`), "", `Language ${item.request.language}${item.request.address ? `, address ${item.request.address}` : ""}`, "", "Requirements:", ...item.request.requirements.map((r) => `- R${r.id} ${r.importance} ${r.result}: ${r.text}`), ""];
      if (!result.ok) return [...head, `FAILED: ${result.why}`, ""];
      const { pack, answer } = result.outcome;
      const cite = (line: number, quote: string) => `CV line ${line}: "${quote}"`;
      return [
        ...head,
        "Accepted questions:",
        ...pack.questions.flatMap((q) => [`- ${q.question}${q.requirement === null ? "" : ` (R${q.requirement})`}`, ...q.points.map((p) => `  - ${p.text} [${cite(p.line, p.quote)}]${repeats(item.request, p) ? " (counted as a repeat for line 7)" : ""}`)]),
        "Accepted advice for what is missing:",
        ...pack.gaps.map((g) => `- R${g.requirement}: ${g.advice}${g.line === null ? "" : ` [${cite(g.line, g.quote ?? "")}]`}`),
        "Accepted questions for the employer:",
        ...pack.ask.map((a) => `- ${a}`),
        "Accepted why me:",
        ...pack.whyMe.map((p) => `- ${p.text} [${cite(p.line, p.quote)}]`),
        "Dropped:",
        ...dropLines(result.outcome),
        "",
        "The AI's whole answer:",
        "```json",
        JSON.stringify(answer, null, 1),
        "```",
        "",
      ];
    })
    .join("\n");
}

export async function evalPackMain(deps: EvalPackDeps): Promise<number> {
  try {
    const items = evalPackItems();
    const input = items.reduce((n, i) => n + deps.estimate(i.request), 0);
    if (deps.args.includes("--fingerprint")) {
      deps.out((await deps.fingerprint(items)).line);
      return 0;
    }
    if (deps.args.includes("--dry")) {
      const fingerprint = await deps.fingerprint(items);
      deps.out(
        [
          "Dry run: nothing was called.",
          ...items.map((i) => `${i.case.id} | ${i.case.lang} | ${i.case.kind} | requirements ${i.request.requirements.length} | CV lines ${i.request.lines.length} | input about ${thousands(deps.estimate(i.request))} tokens`),
          `Calls a real run makes: ${items.length}, 65 seconds apart (about 8 to 9 minutes)`,
          `Tokens, about: input ${thousands(input)}; with the answers ${thousands(input + items.length * OUTPUT_TYPICAL)}, at most ${thousands(input + items.length * OUTPUT_LIMIT)}`,
          fingerprint.line.trimEnd(),
          `To run it: ${command(fingerprint.hash10, fingerprint.instructionsLength)}`,
        ].join("\n") + "\n",
      );
      return 0;
    }

    // The owner's go and the two guard values, read from the terminal BEFORE any settings file is loaded.
    if (deps.env.AI_ENABLED !== "true" || deps.env.PACK_EVAL_GO !== "yes") {
      deps.err("Refused: a real run needs both switches on the command line (see npm run eval:pack -- --dry). No AI call was made.\n");
      return 1;
    }
    const missing = missingGuard(deps.env, "eval:pack");
    if (missing) {
      deps.err(missing + "\n");
      return 1;
    }
    deps.loadEnv();
    if (!deps.env.GROQ_API_KEY || !deps.env.GROQ_MODEL) {
      deps.err("GROQ_API_KEY and GROQ_MODEL must be set (in .env.local). Nothing was run. No AI call was made.\n");
      return 1;
    }
    const fingerprint = await deps.fingerprint(items);
    const mismatch = mismatchGuard(deps.env, fingerprint.hash10, fingerprint.instructionsLength);
    if (mismatch) {
      deps.err(mismatch + "\n");
      return 1;
    }

    const rows: Row[] = [];
    await pacedCalls(items, deps, (item, result) => {
      rows.push({ item, result });
      deps.out(rowLine(rows[rows.length - 1]) + "\n");
    });

    const report = [...rows.map(rowLine), "", ...verdicts(rows), "", fingerprint.line.trimEnd()].join("\n") + "\n";
    const stamp = new Date(deps.now()).toISOString().replace(/[:.]/g, "-");
    const reportPath = deps.save(`pack-eval-${stamp}.txt`, report);
    const sheetPath = deps.save(`pack-eval-review-${stamp}.md`, reviewSheet(rows));
    deps.out(["", ...verdicts(rows), fingerprint.line.trimEnd(), `(saved to ${reportPath})`, `(review sheet: ${sheetPath})`].join("\n") + "\n");
    return 0;
  } catch {
    deps.err("The interview pack eval stopped on an unexpected error.\n");
    return 1;
  }
}
