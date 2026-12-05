import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { writeBullets, writeBulletsForEval } from "@/lib/ai/writeBullets";
import type { BulletsWriter, RequestPair } from "@/lib/engine/evalBulletsRun";
import { preparedFileSchema, type PreparedFile } from "@/lib/demo/prepared";
import { writeBulletsRequestSchema } from "@/lib/schemas/bullets";
import { demoBulletItems, demoBulletsMain, type DemoBulletsDeps } from "@/scripts/demoBulletsMain";
import { HAND } from "./demoBulletsHand";

// CR-22, tests first: `npm run demo:bullets`. NO test below makes an AI call or imports the command-line entry (scripts/demoBullets.ts, the only place the
// real writer is wired): the logic takes the writer, the clock, the sleeper and the file as arguments. Where the real writer runs (DS11) it runs on a fake
// fetch with a dummy key, as tests/writeBulletsEval.test.ts does. Hand-worked expectations; invented text only.

const GO = { AI_ENABLED: "true", DEMO_BULLETS_GO: "yes", GROQ_API_KEY: "fingerprint-probe-not-a-key", GROQ_MODEL: "openai/gpt-oss-120b" };
const PIN = "5e3da9fa30";
const NOON = Date.UTC(2026, 11, 5, 12, 0, 0);

// The fake writer: every pair's own line back as its bullet (the whole line always passes the checks).
const echo: BulletsWriter = async (pairs) => ({ bullets: pairs.map((p) => ({ pair: p.id, text: p.line })), asked: pairs.length, dropped: [] });

function rig(over: { env?: Record<string, string | undefined>; file?: string | null; write?: BulletsWriter; hash?: string } = {}) {
  const seen = { loads: 0, hashes: 0, calls: [] as { pairs: RequestPair[]; show: number; before: string }[], sleeps: [] as number[], writes: [] as string[], saved: [] as string[], out: "", err: "" };
  let file = over.file === undefined ? '{ "ads": [] }' : over.file;
  const write = over.write ?? echo;
  const deps: DemoBulletsDeps = {
    env: over.env ?? { ...GO },
    loadEnv: () => void seen.loads++,
    requestHash: async () => (seen.hashes++, over.hash ?? PIN),
    write: async (pairs, show) => {
      seen.calls.push({ pairs, show, before: seen.out });
      return write(pairs, show);
    },
    sleep: async (ms) => void seen.sleeps.push(ms),
    now: () => NOON,
    readFile: () => file,
    writeFile: (text) => {
      file = text;
      seen.writes.push(text);
    },
    save: (name, text) => (seen.saved.push(text), `eval-runs/${name}`),
    out: (text) => void (seen.out += text),
    err: (text) => void (seen.err += text),
  };
  return { deps, seen, file: () => preparedFileSchema.parse(JSON.parse(file ?? "null")) };
}
const names = (f: PreparedFile) => f.ads.map((a) => `${a.title}, ${a.company}`);
const WITH_PAIRS = HAND.filter((a) => a.pairs.length > 0).map((a) => `${a.title}, ${a.company}`);

describe("CR-22: the pairs the script sends are the page's own", () => {
  it("DS1: for the ten ads, as a visitor first sees them: the pairs worked out by hand, numbered 1, 2, 3", async () => {
    const items = await demoBulletItems();
    expect(items.map((i) => ({ title: i.title, company: i.company, pairs: i.pairs.map((p) => [p.requirement, p.line]) }))).toEqual(HAND);
    for (const i of items) expect(i.pairs.map((p) => p.id)).toEqual(i.pairs.map((_, n) => n + 1));
    expect(items.filter((i) => i.pairs.length > 0)).toHaveLength(9);
  });
});

describe("CR-22: without both switches nothing is called", () => {
  const cases: [string, Record<string, string | undefined>][] = [
    ["no switch", {}],
    ["only AI_ENABLED", { AI_ENABLED: "true" }],
    ["only DEMO_BULLETS_GO", { DEMO_BULLETS_GO: "yes" }],
    ["AI_ENABLED false", { AI_ENABLED: "false", DEMO_BULLETS_GO: "yes" }],
    ["another go word", { AI_ENABLED: "true", DEMO_BULLETS_GO: "1" }],
    ["the key is there but no switch", { GROQ_API_KEY: "x", GROQ_MODEL: "openai/gpt-oss-120b" }],
  ];
  for (const [name, env] of cases) {
    it(`DS2: ${name}: it prints what it would do, loads nothing, calls nothing, writes nothing`, async () => {
      const { deps, seen } = rig({ env });
      expect(await demoBulletsMain(deps)).toBe(0);
      expect([seen.loads, seen.hashes, seen.calls.length, seen.writes.length, seen.saved.length, seen.sleeps.length]).toEqual([0, 0, 0, 0, 0, 0]);
      expect(seen.out).toContain("Nothing was called.");
      expect(seen.out).toContain("Calls a real run would make: 9");
      expect(seen.out).toContain("AI_ENABLED=true DEMO_BULLETS_GO=yes npm run demo:bullets");
      expect(seen.out).toMatch(/Campaign Analyst, Yarrowdale Games Ltd\W+0 pairs\W+no call/);
    });
  }

  it("DS3: the switches must come from the terminal: a settings file that sets them changes nothing", async () => {
    const env: Record<string, string | undefined> = {};
    const { deps, seen } = rig({ env });
    deps.loadEnv = () => void Object.assign(env, GO);
    await demoBulletsMain(deps);
    expect(seen.calls).toHaveLength(0);
  });
});

describe("CR-22: the guards of a real run", () => {
  it("DS4: another request than the approved one is refused, with no call", async () => {
    const { deps, seen } = rig({ hash: "0123456789" });
    expect(await demoBulletsMain(deps)).toBe(1);
    expect(seen.calls).toHaveLength(0);
    expect(seen.err).toContain("0123456789");
    expect(seen.err).toContain(PIN);
    expect(seen.err).toContain("No AI call was made.");
  });

  it("DS5: no key or no model is refused, with no call", async () => {
    for (const missing of ["GROQ_API_KEY", "GROQ_MODEL"]) {
      const { deps, seen } = rig({ env: { ...GO, [missing]: undefined } });
      expect(await demoBulletsMain(deps)).toBe(1);
      expect(seen.calls).toHaveLength(0);
      expect(seen.err).toContain("No AI call was made.");
    }
  });

  it("DS6: a damaged file is refused, with no call, and is not written over", async () => {
    for (const file of ["{ not json", '{ "ads": 3 }']) {
      const { deps, seen } = rig({ file });
      expect(await demoBulletsMain(deps)).toBe(1);
      expect([seen.calls.length, seen.writes.length]).toEqual([0, 0]);
    }
  });
});

describe("CR-22: a real run, with a fake writer", () => {
  it("DS7: nine calls, the number printed before the first; about one a minute; the file saved after every ad; the ad with no pair makes no call", async () => {
    const { deps, seen, file } = rig();
    expect(await demoBulletsMain(deps)).toBe(0);
    expect(seen.loads).toBe(1);
    expect(seen.calls).toHaveLength(9);
    expect(seen.calls[0].before).toContain("Calls to make: 9");
    expect(seen.sleeps).toHaveLength(8);
    expect(seen.sleeps.every((ms) => ms >= 60_000)).toBe(true);
    expect(seen.writes).toHaveLength(9);
    expect(preparedFileSchema.parse(JSON.parse(seen.writes[0])).ads).toHaveLength(1);
    expect(names(file())).toEqual(WITH_PAIRS);
    // what was sent is the page's request body: the route accepts it; the writer was asked for every accepted bullet
    const hand = HAND.filter((a) => a.pairs.length > 0);
    seen.calls.forEach((c, n) => {
      expect(writeBulletsRequestSchema.safeParse({ pairs: c.pairs }).success).toBe(true);
      expect(c.show).toBe(c.pairs.length);
      expect(c.pairs.map((p) => p.requirement)).toEqual(hand[n].pairs.map(([r]) => r));
    });
    expect(file().ads[1]).toEqual({
      title: "Records Clerk",
      company: "Marrowby Freight Ltd",
      requestHash: PIN,
      model: "openai/gpt-oss-120b",
      date: "2026-12-05",
      bullets: [{ requirement: "Excel is required.", line: 5, text: "Kept the weekly sales sheet in Excel" }],
    });
    expect(seen.saved).toHaveLength(1);
  });

  it("DS8: only bullets the checks accept are written; every dropped one is printed with its reason; a table per ad, the totals, every accepted bullet with its line", async () => {
    const write: BulletsWriter = async (pairs) => {
      if (pairs.length !== 3) return echo(pairs, pairs.length);
      // the first ad: the first bullet is fine; the second the writer already dropped; the third it wrongly calls accepted, and the page's own check does not
      return {
        bullets: [{ pair: 1, text: "Wrote SQL queries" }, { pair: 3, text: "Managed the weekly sales sheet in Excel" }],
        asked: 3,
        dropped: [{ pair: 2, reason: "new-number" as const }],
        droppedDetail: [{ pair: 2, reason: "new-number" as const, texts: ["Built 12 monthly dashboards in Tableau"] }],
      };
    };
    const { deps, seen, file } = rig({ write });
    expect(await demoBulletsMain(deps)).toBe(0);
    expect(file().ads[0].bullets).toEqual([{ requirement: "SQL is required.", line: 3, text: "Wrote SQL queries" }]);
    expect(JSON.stringify(file())).not.toContain("Managed");
    expect(JSON.stringify(file())).not.toContain("12 monthly");
    for (const piece of ["new-number", "Built 12 monthly dashboards in Tableau", "new-claim", "Managed the weekly sales sheet in Excel"]) expect(seen.out).toContain(piece);
    expect(seen.out).toMatch(/Insight Analyst, Quillon Foods Ltd \| pairs sent 3 \| accepted 1 \| dropped 2/);
    expect(seen.out).toMatch(/Campaign Analyst, Yarrowdale Games Ltd \| pairs sent 0 \| accepted 0 \| dropped 0 \| no pair, no call/);
    // 15 pairs, 2 of them dropped
    expect(seen.out).toContain("Totals: calls 9 | pairs sent 15 | accepted 13 | dropped 2 | ads failed 0");
    expect(seen.out).toContain('Wrote SQL queries\n    from CV line 3: "Wrote SQL queries to reconcile order data"');
    expect(seen.saved[0]).toContain("Built 12 monthly dashboards in Tableau");
  });

  it("DS9: it stops and starts again: an ad already in the file is skipped and left as it is", async () => {
    const kept = { requestHash: PIN, model: "earlier", date: "2026-12-01" };
    const before: PreparedFile = {
      ads: [
        { title: "Records Clerk", company: "Marrowby Freight Ltd", ...kept, bullets: [{ requirement: "Excel is required.", line: 5, text: "Kept the weekly sales sheet" }] },
        { title: "Budget Analyst", company: "Ostrander Glass Ltd", ...kept, bullets: [] },
      ],
    };
    const { deps, seen, file } = rig({ file: JSON.stringify(before) });
    expect(await demoBulletsMain(deps)).toBe(0);
    expect(seen.calls).toHaveLength(7);
    expect(seen.calls[0].before).toContain("Calls to make: 7");
    expect(names(file())).toEqual(WITH_PAIRS); // in the order of the demo's ads
    expect([file().ads[1], file().ads[4]]).toEqual(before.ads);
    const again = rig({ file: JSON.stringify(file()) });
    expect(await demoBulletsMain(again.deps)).toBe(0);
    expect([again.seen.calls.length, again.seen.writes.length]).toEqual([0, 0]);
    expect(again.seen.out).toContain("Calls to make: 0");
    expect(again.seen.out).toContain("from CV line 5");
  });

  it("DS10: a 429 is waited out and tried again; one that stays leaves its ad out of the file, and no error text is printed", async () => {
    let n = 0;
    const once: BulletsWriter = async (pairs, show) => {
      if (++n === 1) throw Object.assign(new Error("secret words"), { status: 429 });
      return echo(pairs, show);
    };
    const a = rig({ write: once });
    expect(await demoBulletsMain(a.deps)).toBe(0);
    expect(a.seen.calls).toHaveLength(10);
    expect(a.seen.sleeps[0]).toBe(15_000);
    expect(a.file().ads).toHaveLength(9);

    const always: BulletsWriter = async (pairs, show) => {
      if (pairs.length === 3) throw Object.assign(new Error("secret words"), { status: 429 });
      return echo(pairs, show);
    };
    const b = rig({ write: always });
    expect(await demoBulletsMain(b.deps)).toBe(1);
    expect(b.seen.calls).toHaveLength(3 + 8); // the first ad: one try and two more after waits
    expect(names(b.file())).toEqual(WITH_PAIRS.slice(1));
    expect(b.seen.out).toContain("rate limited, even after every retry");
    expect(b.seen.out).toContain("ads failed 1");
    expect(b.seen.out + b.seen.err + b.seen.saved.join("")).not.toContain("secret words");
  });
});

describe("CR-22: the same request as /api/bullets", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("DS11: what the script's writer sends is byte for byte what the route's writer sends for the same pairs", async () => {
    vi.stubEnv("GROQ_API_KEY", GO.GROQ_API_KEY);
    vi.stubEnv("GROQ_MODEL", GO.GROQ_MODEL);
    const sent: string[] = [];
    vi.stubGlobal("fetch", async (_url: unknown, init?: { body?: unknown }) => {
      sent.push(String(init?.body));
      return new Response(
        JSON.stringify({ id: "probe", object: "chat.completion", created: 1, model: "probe", choices: [{ index: 0, message: { role: "assistant", content: '{"bullets":[]}' }, finish_reason: "stop" }], usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 } }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });
    const { deps, seen } = rig({ write: (pairs, show) => writeBulletsForEval(pairs, show) });
    await demoBulletsMain(deps);
    expect(sent).toHaveLength(9);
    const scripted = [...sent];
    sent.length = 0;
    for (const c of seen.calls) await writeBullets(writeBulletsRequestSchema.parse({ pairs: c.pairs }).pairs);
    expect(scripted).toEqual(sent);
  });
});

describe("CR-22: the wiring", () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

  it("DS12: npm run demo:bullets runs the entry; the entry wires the eval's writer; the logic imports no writer; no test imports the entry", () => {
    expect((JSON.parse(read("package.json")) as { scripts: Record<string, string> }).scripts["demo:bullets"]).toBe("tsx scripts/demoBullets.ts");
    const entry = read("scripts/demoBullets.ts");
    expect(entry).toContain("writeBulletsForEval");
    expect(entry).toContain("captureBulletsRequestBody");
    const main = read("scripts/demoBulletsMain.ts");
    expect(main).not.toMatch(/lib\/ai\/(writeBullets|model|bulletsRequestBody)/);
    const importers = readdirSync(join(process.cwd(), "tests")).filter((f) => f.endsWith(".ts") && /from "@\/scripts\/demoBullets"/.test(read(`tests/${f}`)));
    expect(importers).toEqual([]);
  });
});
