import { describe, expect, it } from "vitest";
import { phaseBMain, type Batches, type BatchRequest, type PhaseBDeps } from "@/scripts/market/phaseBMain";
import type { Prepared } from "@/scripts/v2/day0Prepare";

// CR-87: the Phase B script, with a stand-in for the Message Batches service and files in memory. No network, no settings file. An invented set: 1 ad, the "owner's" CV and one other, 2 pairs.

const lines = (...texts: string[]) => ({ lines: texts.map((text, i) => ({ id: `L${i + 1}`, text })) });
const AD = { id: "s2-01", text: "SQL is needed for this job.", key: { requirements: [] } };
const OWNER = { id: "owner", lines: lines("OWNERLINE reporting analyst") };
const OTHER = { id: "cv-x", lines: lines("Invented analyst who wrote SQL queries") };
const PREPARED = {
  ads: [AD],
  cvs: [OWNER, OTHER],
  pairs: [
    { pair: { id: "S01", cv: "owner", ad: "s2-01" }, key: {}, ad: AD, cv: OWNER },
    { pair: { id: "S02", cv: "cv-x", ad: "s2-01" }, key: {}, ad: AD, cv: OTHER },
  ],
} as unknown as Prepared;
const MANIFEST = { ads: [], pairs: [], cvs: [{ id: "owner", file: "", role: "owner" as const }, { id: "cv-x", file: "", role: "states" as const }] };

const READING = { title: "Analyst", company: "Quillon Foods Ltd", requirements: [{ group: "must", type: "tool", quote: "SQL is needed", summary: "SQL", logistics: null }] };
const MATCHING = { results: [{ requirement: "R1", status: "missing", lines: [], quote: null, reason: "Not shown." }] };

const message = (data: unknown) => ({ content: [{ type: "text", text: JSON.stringify(data) }], stop_reason: "end_turn", usage: { input_tokens: 1000, output_tokens: 500 } });

function world(env: Record<string, string>, args: string[] = [], over: Partial<PhaseBDeps> = {}) {
  const files = new Map<string, string>();
  const sent: BatchRequest[][] = [];
  const out: string[] = [];
  let envLoads = 0;
  const batches: Batches = {
    create: async (requests) => {
      sent.push(requests);
      return `batch_${sent.length}`;
    },
    ended: async () => true,
    results: async (id) => sent[Number(id.split("_")[1]) - 1].map((r) => ({ custom_id: r.custom_id, result: { type: "succeeded" as const, message: message(r.custom_id.includes("_ad_") ? READING : r.custom_id.includes("_match_") ? MATCHING : { items: [] }) } })),
  };
  const deps: PhaseBDeps = {
    args,
    env,
    loadEnv: () => void (envLoads += 1),
    read: (p) => files.get(p) ?? null,
    write: (p, text) => void files.set(p, text),
    set: () => ({ prepared: PREPARED, manifest: MANIFEST, problems: [] }),
    batches: () => batches,
    sleep: async () => {},
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
    report: () => "SCORES",
    ...over,
  };
  return { deps, files, sent, out: () => out.join(""), envLoads: () => envLoads };
}
const GO = { CR87_B_GO: "yes", CR87_OWNER_CV: "skip", ANTHROPIC_API_KEY: "invented" };
const ids = (batch: BatchRequest[]) => batch.map((r) => r.custom_id).sort();

describe("CR-87 B: the Phase B script", () => {
  it("B1: a dry run says what it would send and what it would cost, and sends and loads nothing", async () => {
    const w = world({}, ["--dry"]);
    expect(await phaseBMain(w.deps)).toBe(0);
    expect(w.sent).toEqual([]);
    expect(w.envLoads()).toBe(0);
    expect(w.out()).toContain("$");
    expect(w.out()).not.toContain("OWNERLINE");
    expect(w.out()).not.toContain("SQL is needed");
  });
  it("B2: without the owner's go, without the choice about their CV, or without a key, nothing is sent", async () => {
    for (const env of [{}, { CR87_OWNER_CV: "skip", ANTHROPIC_API_KEY: "invented" }, { CR87_B_GO: "yes", ANTHROPIC_API_KEY: "invented" }, { CR87_B_GO: "yes", CR87_OWNER_CV: "maybe", ANTHROPIC_API_KEY: "invented" }, { CR87_B_GO: "yes", CR87_OWNER_CV: "send" }] as Record<string, string>[]) {
      const w = world(env);
      expect(await phaseBMain(w.deps), JSON.stringify(env)).toBe(1);
      expect(w.sent).toEqual([]);
    }
  });
  it("B3: the readings first, then the matchings that use them, then the gap plans; each model its own answers", async () => {
    const w = world(GO);
    expect(await phaseBMain(w.deps)).toBe(0);
    expect(ids(w.sent[0])).toEqual(["haiku_ad_s2-01", "sonnet_ad_s2-01"]);
    expect(ids(w.sent[1])).toEqual(["haiku_match_S02", "sonnet_match_S02"]);
    expect(ids(w.sent[2])).toEqual(["gap_S02"]);
    expect(w.sent[0].map((r) => [r.params.model, r.params.max_tokens])).toEqual([["claude-haiku-5-5", 5000], ["claude-sonnet-5-5", 5000]]);
    expect(w.files.has("local-data/cr87-b/haiku/B/match-S02.json")).toBe(true);
    expect(w.files.get("private/cr87-phase-b.md")).toContain("SCORES");
  });
  it("B4: with 'skip' the owner's CV is in nothing that is sent; with 'send' it is in its pair's matching", async () => {
    const skip = world(GO);
    await phaseBMain(skip.deps);
    expect(JSON.stringify(skip.sent)).not.toContain("OWNERLINE");
    const send = world({ ...GO, CR87_OWNER_CV: "send" });
    await phaseBMain(send.deps);
    expect(ids(send.sent[1])).toEqual(["haiku_match_S01", "haiku_match_S02", "sonnet_match_S01", "sonnet_match_S02"]);
    // the gap plans are made for the invented CV only, whatever the choice
    expect(ids(send.sent[2])).toEqual(["gap_S02"]);
  });
  it("B5: it stops before the money cap would be passed", async () => {
    const w = world(GO, [], { capUsd: 0.001 });
    expect(await phaseBMain(w.deps)).toBe(2);
    expect(w.sent).toEqual([]);
    expect(w.out()).toMatch(/cap/);
  });
  it("B6: run again, nothing is asked a second time", async () => {
    const w = world(GO);
    await phaseBMain(w.deps);
    await phaseBMain(w.deps);
    expect(w.sent).toHaveLength(3);
  });
  it("B7: stopped while waiting, it picks the same batch up again and does not send it twice", async () => {
    const w = world(GO);
    const working = w.deps.batches();
    await expect(phaseBMain({ ...w.deps, batches: () => ({ ...working, ended: async () => Promise.reject(new Error("connection lost")) }) })).resolves.toBe(2);
    expect(w.sent).toHaveLength(1);
    expect(await phaseBMain(w.deps)).toBe(0);
    expect(w.sent.map(ids).filter((b) => b.some((i) => i.includes("_ad_")))).toHaveLength(1);
  });
  it("B8: a call that failed is kept as failed and not asked again in the same run", async () => {
    const w = world(GO);
    const working = w.deps.batches();
    const failing: Batches = { ...working, results: async (id) => (await working.results(id)).map((l) => (l.custom_id === "haiku_ad_s2-01" ? { custom_id: l.custom_id, result: { type: "errored" as const } } : l)) };
    await phaseBMain({ ...w.deps, batches: () => failing });
    expect(w.sent.map(ids).flat().filter((i) => i === "haiku_ad_s2-01")).toHaveLength(1);
    expect(JSON.parse(w.files.get("local-data/cr87-b/haiku/B/ad-s2-01.json")!).failed.code).toBe("errored");
    // and its matching is not asked, having no reading
    expect(w.sent.map(ids).flat()).not.toContain("haiku_match_S02");
  });
});
