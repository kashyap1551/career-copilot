import { bulletCandidates, checkAnswer, requestBodyFor } from "../app/bullets";
import { skills } from "../fixtures/skills";
import { BULLETS_REQUEST_HASH } from "../lib/ai/bulletsRequestHash";
import { buildProfile } from "../lib/cv/profile";
import { DEMO_CV_LINES } from "../lib/demo/data";
import { preparedFileSchema, sameAd, type PreparedAd, type PreparedFile } from "../lib/demo/prepared";
import { demoConfirm, startDemo } from "../lib/demo/start";
import type { BulletPair } from "../lib/engine/bulletPairs";
import { bulletsFrom } from "../lib/engine/bulletsFrom";
import { runBulletsEval, type BulletsEvalRow, type BulletsWriter } from "../lib/engine/evalBulletsRun";
import { openJob } from "../lib/saved/openJob";
import { BULLET_CUT_START_REASON } from "../lib/saved/messages";
import { loadJob } from "../lib/saved/saved";
import { writeBulletsRequestSchema } from "../lib/schemas/bullets";

// The logic of `npm run demo:bullets` (CR-22; docs/PLAN-8.3.md, amendment of 2026-12-05): the AI writes the CV bullets of the demo ONCE, on the invented CV
// and the ten invented ads, our checks judge them, and only accepted ones are kept in lib/demo/preparedBullets.json. Everything touched from outside is
// PASSED IN (the settings loader, the request hash, the writer that calls the AI, the clock, the sleeper, the file, the output), as in
// scripts/evalBulletsMain.ts, so the tests run this whole function with fakes. The real writer is wired only in scripts/demoBullets.ts.
//
// The pairs are the page's own (`bulletCandidates` on the demo as a visitor first sees it), the request body is the page's, which the route accepts as it
// is, and the run is the paced run of the bullets eval, with at least a minute between two calls. An ad already in the file is skipped, so a run that was
// stopped can be started again. It never prints an error's own message.

const COMMAND = "AI_ENABLED=true DEMO_BULLETS_GO=yes npm run demo:bullets";
const MIN_GAP_MS = 60_000;

export type DemoBulletsDeps = {
  env: Record<string, string | undefined>; // process.env (the entry's loader fills it from .env.local; its contents are never printed)
  loadEnv: () => void;
  requestHash: () => Promise<string>; // the first 10 characters of the hash of the request that would be sent, captured without any network call
  write: BulletsWriter;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
  readFile: () => string | null; // lib/demo/preparedBullets.json; null when there is none
  writeFile: (text: string) => void;
  save: (name: string, text: string) => string; // saves under eval-runs/ and returns the path to show
  out: (text: string) => void;
  err: (text: string) => void;
};

export type DemoBulletItem = { title: string; company: string; pairs: BulletPair[] };

// The demo's ten ads with the pairs the page would build for each, opened as the list opens them, on the profile a visitor starts with.
export async function demoBulletItems(): Promise<DemoBulletItem[]> {
  const demo = await startDemo();
  const built = buildProfile(demo.cv.lines, demo.cv.result.skills, demoConfirm(demo), skills);
  const items: DemoBulletItem[] = [];
  for (const ad of demo.ads) {
    const loaded = await loadJob(demo.ctx, ad.id);
    if (!loaded.ok || loaded.job === null) throw new Error("an ad of the demo could not be read");
    const opened = openJob(loaded.job, { stamps: demo.ctx.stamps, skills });
    if (opened.kind === "newer-version") throw new Error("an ad of the demo could not be opened");
    const job = opened.reading.job;
    items.push({ title: job.title, company: job.company ?? "", pairs: bulletCandidates(job, built) });
  }
  return items;
}

const nameOf = (a: { title: string; company: string }) => `${a.title}, ${a.company}`;

function readPrepared(text: string | null): PreparedFile | null {
  if (text === null) return { ads: [] };
  try {
    const parsed = preparedFileSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const bulletLines = (b: { requirement: string; line: number; text: string }) => [
  `  - ${b.text}`,
  `    from CV line ${b.line}: "${DEMO_CV_LINES[b.line - 1] ?? ""}"`,
  `    requirement: "${b.requirement}"`,
];

type Judged = { accepted: PreparedAd["bullets"]; dropped: string[] };

// The answer for one ad, judged as the page would judge it: what the writer's checks accepted goes through the page's own check on the real CV line numbers
// (`checkAnswer`, which is `bulletsFrom` and so `checkBullet`). Every pair without a kept bullet is listed with its reason and the AI's own words.
function judge(row: BulletsEvalRow, pairs: BulletPair[]): Judged {
  const { shown } = checkAnswer({ bullets: row.accepted, dropped: row.dropped }, pairs);
  const again = bulletsFrom({ bullets: row.accepted }, pairs, skills, pairs.length);
  const accepted = shown.map((s) => {
    const pair = pairs.find((p) => p.id === s.pair) as BulletPair;
    return { requirement: pair.requirement, line: s.line, text: s.text };
  });
  const dropped = pairs
    .filter((p) => !shown.some((s) => s.pair === p.id))
    .map((p) => {
      const byWriter = row.dropped.find((d) => d.pair === p.id);
      const reason = byWriter?.reason ?? again.dropped.find((d) => d.pair === p.id)?.reason ?? "over the page's limit";
      const texts = byWriter ? (row.droppedDetail?.find((d) => d.pair === p.id)?.texts ?? []) : row.accepted.filter((b) => b.pair === p.id).map((b) => b.text);
      const said = texts.length > 0 ? texts.map((t) => JSON.stringify(t)).join(" and ") : "(no text from the AI)";
      const why = reason === "cut-start" ? `${reason} (${BULLET_CUT_START_REASON})` : reason;
      return `  - pair ${p.id}, CV line ${p.line}, ${why}: ${said}`;
    });
  return { accepted, dropped };
}

export async function demoBulletsMain(deps: DemoBulletsDeps): Promise<number> {
  try {
    // The owner's go, read from the terminal BEFORE any settings file is loaded: nothing in a file can switch a run on.
    const go = deps.env.AI_ENABLED === "true" && deps.env.DEMO_BULLETS_GO === "yes";

    const items = await demoBulletItems();
    let file = readPrepared(deps.readFile());
    if (file === null) {
      deps.err("lib/demo/preparedBullets.json is not in the expected shape. Nothing was run and it was not changed. No AI call was made.\n");
      return 1;
    }
    const isIn = (i: DemoBulletItem) => file!.ads.some((a) => sameAd(a, i));
    const todo = items.filter((i) => i.pairs.length > 0 && !isIn(i));
    const planned = items.map((i) => `${nameOf(i)} | ${i.pairs.length} ${i.pairs.length === 1 ? "pair" : "pairs"} | ${i.pairs.length === 0 ? "no call" : isIn(i) ? "already in the file, no call" : "1 call"}`);

    if (!go) {
      deps.out(
        [
          "Dry run: AI_ENABLED=true and DEMO_BULLETS_GO=yes are not both set. Nothing was called.",
          "A real run would ask the AI for the bullets of the demo's invented CV and ads, one call per ad, at least a minute apart,",
          "and keep only the bullets the checks accept in lib/demo/preparedBullets.json.",
          ...planned,
          `Calls a real run would make: ${todo.length} (about ${Math.max(0, todo.length - 1)} to ${todo.length} minutes)`,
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
    if (hash !== BULLETS_REQUEST_HASH) {
      deps.err(`Refused: the request hash is ${hash}, the approved one is ${BULLETS_REQUEST_HASH} (check GROQ_MODEL). No AI call was made.\n`);
      return 1;
    }
    // The route's own rule for what may be sent, before the first call.
    if (todo.some((i) => !writeBulletsRequestSchema.safeParse(requestBodyFor(i.pairs)).success)) {
      deps.err("A request of the demo would be refused by /api/bullets. Nothing was run. No AI call was made.\n");
      return 1;
    }

    const printed: string[] = [];
    const say = (lines: string[]) => {
      const text = lines.join("\n") + "\n";
      printed.push(text);
      deps.out(text);
    };
    say([...planned, `Request ${hash}, model ${deps.env.GROQ_MODEL}.`, `Calls to make: ${todo.length}`]);

    const judged = new Map<string, Judged>();
    const model = deps.env.GROQ_MODEL;
    const run = await runBulletsEval(
      todo.map((i) => ({ cv: "demo", job: nameOf(i), lang: "en" as const, pairs: i.pairs })),
      {
        write: deps.write,
        sleep: deps.sleep,
        now: deps.now,
        minGapMs: MIN_GAP_MS,
        backoffsMs: [15000, 45000], // as the bullets eval waits after a 429
        onRow: (row) => {
          const item = todo.find((i) => nameOf(i) === row.job) as DemoBulletItem;
          const result = judge(row, item.pairs);
          judged.set(row.job, result);
          // printed first, then saved: the AI's words are on the screen even if the file cannot be written
          say([
            "",
            `${row.job} (${item.pairs.length} ${item.pairs.length === 1 ? "pair" : "pairs"} sent)`,
            ...(result.accepted.length > 0 ? ["  accepted:", ...result.accepted.flatMap(bulletLines)] : ["  accepted: none"]),
            ...(result.dropped.length > 0 ? ["  dropped:", ...result.dropped] : ["  dropped: none"]),
          ]);
          const entry: PreparedAd = { title: item.title, company: item.company, requestHash: hash, model, date: new Date(deps.now()).toISOString().slice(0, 10), bullets: result.accepted };
          const ads = [...file!.ads, entry];
          const place = (a: PreparedAd) => items.findIndex((i) => sameAd(a, i));
          file = preparedFileSchema.parse({ ads: ads.sort((a, b) => place(a) - place(b)) });
          deps.writeFile(JSON.stringify(file, null, 2) + "\n");
        },
      },
    );

    let sent = 0;
    let accepted = 0;
    let dropped = 0;
    const table = items.map((i) => {
      const name = nameOf(i);
      const done = judged.get(name);
      const failed = run.failed.find((f) => f.job === name);
      const asked = done || failed ? i.pairs.length : 0;
      sent += asked;
      accepted += done?.accepted.length ?? 0;
      dropped += done?.dropped.length ?? 0;
      const stored = file!.ads.find((a) => sameAd(a, i));
      const note = failed ? ` | failed: ${failed.reason}` : i.pairs.length === 0 ? " | no pair, no call" : !done && stored ? ` | skipped, already in the file with ${stored.bullets.length}` : "";
      return `${name} | pairs sent ${asked} | accepted ${done?.accepted.length ?? 0} | dropped ${done?.dropped.length ?? 0}${note}`;
    });
    say([
      "",
      "Per ad:",
      ...table,
      `Totals: calls ${run.rows.length + run.failed.length} | pairs sent ${sent} | accepted ${accepted} | dropped ${dropped} | ads failed ${run.failed.length}`,
      "",
      "Every accepted bullet in the file, with its CV line:",
      ...file.ads.flatMap((a) => [nameOf(a), ...(a.bullets.length > 0 ? a.bullets.flatMap(bulletLines) : ["  none"])]),
      ...(run.complete ? [] : ["", "Some ads failed. They are not in the file: the same command asks for them again and skips the others."]),
    ]);
    const stamp = new Date(deps.now()).toISOString().replace(/[:.]/g, "-");
    deps.out(`(saved to ${deps.save(`demo-bullets-${stamp}.txt`, printed.join(""))})\n`);
    return run.complete ? 0 : 1;
  } catch {
    deps.err("The demo bullets run stopped on an unexpected error. The ads already in the file are kept.\n");
    return 1;
  }
}
