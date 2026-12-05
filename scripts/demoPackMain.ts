import { reportFor } from "../app/savedAdRows";
import { skills } from "../fixtures/skills";
import { PACK_REQUEST_HASH } from "../lib/ai/packRequestHash";
import { packInputFor } from "../lib/cv/packFor";
import { buildProfile } from "../lib/cv/profile";
import { sameAd } from "../lib/demo/prepared";
import { preparedPackFileSchema, type PreparedPackAd, type PreparedPackFile } from "../lib/demo/preparedPack";
import { demoConfirm, startDemo } from "../lib/demo/start";
import { packIsEmpty } from "../lib/engine/packCheck";
import { openJob } from "../lib/saved/openJob";
import { loadJob } from "../lib/saved/saved";
import type { PackRequest } from "../lib/schemas/pack";
import { dropLines, OUTPUT_LIMIT, OUTPUT_TYPICAL, pacedCalls, thousands, type PackWriter, type PackWriterOutcome } from "./packScripts";

// The logic of `npm run demo:pack` (CR-32; docs/PLAN-INTERVIEW-PACK.md section 8): the AI writes the interview pack of three demo ads ONCE, on the invented
// CV, our checks judge it, and only what passed is kept in lib/demo/preparedPacks.json. Everything touched from outside is PASSED IN, as in
// scripts/demoBulletsMain.ts, so the tests run this whole function with a stand-in writer. The real writer is wired only in scripts/demoPack.ts.
//
// The requests are the demo page's own for the ticks a visitor starts with. One call per ad, 65 seconds apart, never retried. An ad already in the file is
// skipped, so a stopped run can be started again. It never prints an error's own message.

export const DEMO_PACK_ADS = ["Insight Analyst", "Dashboard Specialist", "Data Platform Engineer"];
const COMMAND = "AI_ENABLED=true DEMO_PACK_GO=yes npm run demo:pack";

export type DemoPackDeps = {
  args: string[];
  env: Record<string, string | undefined>; // process.env (the entry's loader fills it from .env.local; its contents are never printed)
  loadEnv: () => void;
  requestHash: () => Promise<string>; // the first 10 characters of the hash of the request that would be sent, captured without any network call
  write: PackWriter;
  estimate: (request: PackRequest) => number; // input tokens of one call, about
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  readFile: () => string | null; // lib/demo/preparedPacks.json; null when there is none
  writeFile: (text: string) => void;
  save: (name: string, text: string) => string; // saves under eval-runs/ and returns the path to show
  out: (text: string) => void;
  err: (text: string) => void;
};

export type DemoPackItem = { title: string; company: string; request: PackRequest };

export async function demoPackItems(): Promise<DemoPackItem[]> {
  const demo = await startDemo();
  const built = buildProfile(demo.cv.lines, demo.cv.result.skills, demoConfirm(demo), skills);
  const items: DemoPackItem[] = [];
  for (const ad of demo.ads) {
    const loaded = await loadJob(demo.ctx, ad.id);
    if (!loaded.ok || loaded.job === null) throw new Error("an ad of the demo could not be read");
    const opened = openJob(loaded.job, { stamps: demo.ctx.stamps, skills });
    if (opened.kind === "newer-version") throw new Error("an ad of the demo could not be opened");
    const job = opened.reading.job;
    if (!DEMO_PACK_ADS.includes(job.title)) continue;
    const report = reportFor(opened.reading, built, skills, demo.cv.result.unlisted);
    const input = packInputFor(job.title, job.company, report.picks, built);
    if (input.kind !== "ready") throw new Error("an ad of the demo gives nothing to send");
    items.push({ title: job.title, company: job.company ?? "", request: input.request });
  }
  return DEMO_PACK_ADS.map((title) => items.find((i) => i.title === title) as DemoPackItem);
}

const nameOf = (a: { title: string; company: string }) => `${a.title}, ${a.company}`;

function readPrepared(text: string | null): PreparedPackFile | null {
  if (text === null) return { ads: [] };
  try {
    const parsed = preparedPackFileSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

// What passed, as the file keeps it: a question and an advice name their requirement by the ad's own words.
function kept(request: PackRequest, outcome: PackWriterOutcome): PreparedPackAd["pack"] {
  const { pack } = outcome;
  const words = (id: number) => request.requirements.find((r) => r.id === id)!.text;
  return {
    questions: pack.questions.map((q) => ({ question: q.question, requirement: q.requirement === null ? null : words(q.requirement), points: q.points })),
    gaps: pack.gaps.map((g) => ({ requirement: words(g.requirement), advice: g.advice, line: g.line, quote: g.quote })),
    ask: pack.ask,
    whyMe: pack.whyMe,
  };
}

const packLines = (p: PreparedPackAd["pack"]) => [
  "  questions:",
  ...p.questions.flatMap((q) => [`  - ${q.question}`, ...q.points.map((x) => `      ${x.text} [CV line ${x.line}: "${x.quote}"]`)]),
  "  what is missing:",
  ...p.gaps.map((g) => `  - ${g.requirement} ${g.advice}${g.line === null ? "" : ` [CV line ${g.line}: "${g.quote}"]`}`),
  "  for the employer:",
  ...p.ask.map((a) => `  - ${a}`),
  "  why me:",
  ...p.whyMe.map((x) => `  - ${x.text} [CV line ${x.line}: "${x.quote}"]`),
];

// The demo's own screens never hold a level word (tests/demoView.test.ts V5, which also reads this file): the owner is told if a text does.
const LEVEL_WORD = /\b(Strong|Good|Stretch|Long shot)\b/;

export async function demoPackMain(deps: DemoPackDeps): Promise<number> {
  try {
    // The owner's go, read from the terminal BEFORE any settings file is loaded: nothing in a file can switch a run on.
    const go = !deps.args.includes("--dry") && deps.env.AI_ENABLED === "true" && deps.env.DEMO_PACK_GO === "yes";

    const items = await demoPackItems();
    let file = readPrepared(deps.readFile());
    if (file === null) {
      deps.err("lib/demo/preparedPacks.json is not in the expected shape. Nothing was run and it was not changed. No AI call was made.\n");
      return 1;
    }
    const isIn = (i: DemoPackItem) => file!.ads.some((a) => sameAd(a, i));
    const todo = items.filter((i) => !isIn(i));
    const input = todo.reduce((n, i) => n + deps.estimate(i.request), 0);
    const planned = items.map((i) => `${nameOf(i)} | requirements ${i.request.requirements.length} | CV lines ${i.request.lines.length} | input about ${thousands(deps.estimate(i.request))} tokens | ${isIn(i) ? "already in the file, no call" : "1 call"}`);
    const size = [
      `Calls a real run would make: ${todo.length}, 65 seconds apart (about ${Math.max(0, todo.length - 1)} to ${todo.length} minutes)`,
      `Tokens, about: input ${thousands(input)}; with the answers ${thousands(input + todo.length * OUTPUT_TYPICAL)}, at most ${thousands(input + todo.length * OUTPUT_LIMIT)}`,
    ];

    if (!go) {
      deps.out(
        [
          "Dry run. Nothing was called.",
          "A real run asks the AI for the interview pack of three demo ads (the invented CV), one call per ad, and keeps only what passes the checks",
          "in lib/demo/preparedPacks.json.",
          ...planned,
          ...size,
          `To run it: ${COMMAND}`,
        ].join("\n") + "\n",
      );
      return 0;
    }

    deps.loadEnv();
    if (!deps.env.GROQ_API_KEY || !deps.env.GROQ_MODEL) {
      deps.err("GROQ_API_KEY and GROQ_MODEL must be set (in .env.local). Nothing was run. No AI call was made.\n");
      return 1;
    }
    const hash = await deps.requestHash();
    if (hash !== PACK_REQUEST_HASH) {
      deps.err(`Refused: the request hash is ${hash}, the approved one is ${PACK_REQUEST_HASH} (check GROQ_MODEL). No AI call was made.\n`);
      return 1;
    }

    const printed: string[] = [];
    const say = (lines: string[]) => {
      const text = lines.join("\n") + "\n";
      printed.push(text);
      deps.out(text);
    };
    say([...planned, `Request ${hash}, model ${deps.env.GROQ_MODEL}.`, ...size]);

    const model = deps.env.GROQ_MODEL;
    let failures = 0;
    await pacedCalls(todo, deps, (item, result) => {
      if (!result.ok) {
        failures += 1;
        say(["", `${nameOf(item)} | failed: ${result.why}. Not in the file; the same command asks for it again and skips the others.`]);
        return;
      }
      const pack = kept(item.request, result.outcome);
      const { usage, dropped } = result.outcome;
      // printed first, then saved: the AI's words are on the screen even if the file cannot be written
      say([
        "",
        `${nameOf(item)} | tokens in ${thousands(usage.inputTokens)}, out ${thousands(usage.outputTokens)} | accepted: questions ${pack.questions.length}, gaps ${pack.gaps.length}, employer ${pack.ask.length}, why me ${pack.whyMe.length} | dropped ${dropped.length}${packIsEmpty(result.outcome.pack) ? " | nothing passed" : ""}`,
        ...packLines(pack),
        ...(dropped.length > 0 ? ["  dropped:", ...dropLines(result.outcome).map((l) => `  ${l}`)] : []),
        ...(LEVEL_WORD.test(JSON.stringify(pack)) ? ["  WARNING: a text holds a level word, which the demo's own check forbids. Tell the reviewer before committing the file."] : []),
      ]);
      const entry: PreparedPackAd = { title: item.title, company: item.company, requestHash: hash, model, date: new Date(deps.now()).toISOString().slice(0, 10), pack };
      const place = (a: PreparedPackAd) => items.findIndex((i) => sameAd(a, i));
      file = preparedPackFileSchema.parse({ ads: [...file!.ads, entry].sort((a, b) => place(a) - place(b)) });
      deps.writeFile(JSON.stringify(file, null, 2) + "\n");
    });

    const stamp = new Date(deps.now()).toISOString().replace(/[:.]/g, "-");
    deps.out(`(saved to ${deps.save(`demo-pack-${stamp}.txt`, printed.join(""))})\n`);
    return failures === 0 ? 0 : 1;
  } catch {
    deps.err("The demo pack run stopped on an unexpected error. The ads already in the file are kept.\n");
    return 1;
  }
}
