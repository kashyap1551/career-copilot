import { describe, expect, it, vi } from "vitest";
import { packEvalCases } from "@/fixtures/pack-eval";
import { PACK_REQUEST_HASH } from "@/lib/ai/packRequestHash";
import { containsContactDetails } from "@/lib/cv/redact";
import { parsePreparedPacks } from "@/lib/demo/preparedPack";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";
import { demoPackItems, demoPackMain, type DemoPackDeps } from "@/scripts/demoPackMain";
import { evalPackItems, evalPackMain, type EvalPackDeps } from "@/scripts/evalPackMain";
import type { PackWriterOutcome } from "@/scripts/packScripts";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md sections 8 and 9): the two scripts the owner types. Everything touched from outside is passed in, so every test runs
// the whole script with a stand-in writer: no AI call is possible here. Expectations by hand.

const HASH = "0123456789";
const answerFor = (request: PackRequest, over: Partial<PackAnswer> = {}): PackWriterOutcome => {
  const line = request.lines[0];
  const de = request.language === "de"; // CR-33: the stand-in writes in the request's language
  const pack: PackAnswer = {
    questions: Array.from({ length: 8 }, () => ({ question: de ? "Wie würdest du anfangen?" : "How would you begin?", requirement: null, points: [{ text: de ? "Sag, was die Zeile sagt." : "Say what the line says.", line: line.n, quote: line.text }] })),
    gaps: request.requirements.filter((r) => r.importance === "must" && r.result === "missing").map((r) => ({ requirement: r.id, advice: de ? "Sag, dass es nicht im Lebenslauf steht." : "Say that it is not on your CV.", line: null, quote: null })),
    ask: [de ? "Was kommt zuerst?" : "What comes first?"],
    whyMe: Array.from({ length: 3 }, () => ({ text: de ? "Es steht in deinem Lebenslauf." : "It is on your CV.", line: line.n, quote: line.text })),
    ...over,
  };
  return { pack, answer: pack, dropped: [], usage: { inputTokens: 1000, outputTokens: 2000 }, finish: "stop" };
};

function world(env: Record<string, string> = {}) {
  let clock = 0;
  const out: string[] = [];
  const err: string[] = [];
  const saved: { name: string; text: string }[] = [];
  const sleeps: number[] = [];
  const write = vi.fn(async (r: PackRequest) => answerFor(r));
  const loadEnv = vi.fn(() => {
    env.GROQ_API_KEY = "fake-key";
    env.GROQ_MODEL = "openai/gpt-oss-120b";
  });
  const base = {
    env,
    loadEnv,
    write,
    sleep: async (ms: number) => {
      sleeps.push(ms);
      clock += ms;
    },
    now: () => clock,
    save: (name: string, text: string) => (saved.push({ name, text }), `eval-runs/${name}`),
    estimate: () => 2000,
    out: (t: string) => void out.push(t),
    err: (t: string) => void err.push(t),
  };
  return { base, env, write, loadEnv, sleeps, saved, out: () => out.join(""), err: () => err.join("") };
}

function demoWorld(env: Record<string, string> = {}, hash = PACK_REQUEST_HASH, before: string | null = '{ "ads": [] }', args: string[] = []) {
  const w = world(env);
  let file = before;
  const deps: DemoPackDeps = { ...w.base, args, requestHash: async () => hash, readFile: () => file, writeFile: (t) => void (file = t) };
  return { ...w, deps, file: () => file };
}
const GO = { AI_ENABLED: "true", DEMO_PACK_GO: "yes" };

describe("CR-32 npm run demo:pack", () => {
  it("DS1: without the switches, or with --dry, it only says what it would do: three ads, three calls; nothing loaded, nothing called", async () => {
    for (const w of [demoWorld(), demoWorld({ AI_ENABLED: "true" }), demoWorld({ DEMO_PACK_GO: "yes" }), demoWorld({ ...GO }, PACK_REQUEST_HASH, '{ "ads": [] }', ["--dry"])]) {
      expect(await demoPackMain(w.deps)).toBe(0);
      expect(w.out()).toContain("Nothing was called.");
      for (const title of ["Insight Analyst, Quillon Foods Ltd", "Dashboard Specialist, Corvane Tools Ltd", "Data Platform Engineer, Fenwick Quarry Ltd"]) expect(w.out()).toContain(title);
      expect(w.out()).toContain("Calls a real run would make: 3");
      expect(w.out()).toContain("AI_ENABLED=true DEMO_PACK_GO=yes npm run demo:pack");
      expect([w.write.mock.calls.length, w.loadEnv.mock.calls.length]).toEqual([0, 0]);
    }
  });

  it("DS2: the three ads and their missing must-haves, by hand: none, one (Power BI) and two (Python, Power BI)", async () => {
    const items = await demoPackItems();
    expect(items.map((i) => [i.title, i.request.requirements.filter((r) => r.importance === "must" && r.result === "missing").map((r) => r.text)])).toEqual([
      ["Insight Analyst", []],
      ["Dashboard Specialist", ["Power BI is required."]],
      ["Data Platform Engineer", ["Python is required.", "Power BI is required."]],
    ]);
  });

  it("DS3: another request hash: refused before any call", async () => {
    const w = demoWorld({ ...GO }, HASH);
    expect(await demoPackMain(w.deps)).toBe(1);
    expect(w.err()).toContain(`Refused: the request hash is ${HASH}`);
    expect(w.write).not.toHaveBeenCalled();
  });

  it("DS4: a real run: one call per ad, 65 seconds between them; the file holds what passed, advice named by the ad's words; the next run skips them", async () => {
    const w = demoWorld({ ...GO });
    expect(await demoPackMain(w.deps)).toBe(0);
    expect(w.write).toHaveBeenCalledTimes(3);
    expect(w.sleeps).toEqual([65_000, 65_000]);
    const file = parsePreparedPacks(JSON.parse(w.file()!))!;
    expect(file.ads.map((a) => a.title)).toEqual(["Insight Analyst", "Dashboard Specialist", "Data Platform Engineer"]);
    expect(file.ads[1].pack.gaps.map((g) => g.requirement)).toEqual(["Power BI is required."]);
    expect([file.ads[0].requestHash, file.ads[0].model]).toEqual([PACK_REQUEST_HASH, "openai/gpt-oss-120b"]);
    const again = demoWorld({ ...GO }, PACK_REQUEST_HASH, w.file());
    expect(await demoPackMain(again.deps)).toBe(0);
    expect(again.write).not.toHaveBeenCalled();
  });

  it("DS5: a failed call is not tried again; the others go on; the ad stays out of the file; no error text is printed", async () => {
    const w = demoWorld({ ...GO });
    w.write.mockImplementationOnce(async () => {
      throw Object.assign(new Error("SECRET-WORD"), { status: 429 });
    });
    expect(await demoPackMain(w.deps)).toBe(1);
    expect(w.write).toHaveBeenCalledTimes(3);
    expect(parsePreparedPacks(JSON.parse(w.file()!))!.ads.map((a) => a.title)).toEqual(["Dashboard Specialist", "Data Platform Engineer"]);
    expect(w.out() + w.err()).not.toContain("SECRET-WORD");
    expect(w.out()).toContain("failed: busy (429)");
  });

  it("DS6: a file that is not in the shape: nothing is run and it is not changed", async () => {
    const w = demoWorld({ ...GO }, PACK_REQUEST_HASH, "not json");
    expect(await demoPackMain(w.deps)).toBe(1);
    expect([w.write.mock.calls.length, w.file()]).toEqual([0, "not json"]);
  });
});

function evalWorld(env: Record<string, string> = {}, args: string[] = []) {
  const w = world(env);
  const deps: EvalPackDeps = { ...w.base, args, fingerprint: async () => ({ hash10: HASH, instructionsLength: 100, line: `FINGERPRINT: format 3 | request ${HASH} | INSTRUCTIONS 100 characters\n` }) };
  return { ...w, deps };
}
const EVAL_GO = { AI_ENABLED: "true", PACK_EVAL_GO: "yes", EXPECT_REQUEST_HASH: HASH, EXPECT_INSTRUCTIONS_LEN: "100" };

describe("CR-32 npm run eval:pack: the material", () => {
  it("EP1: eight invented cases: three English and three German pairs, one planted instruction, one very thin CV; no holdout", () => {
    expect(packEvalCases).toHaveLength(8);
    const count = (f: (c: (typeof packEvalCases)[number]) => boolean) => packEvalCases.filter(f).length;
    expect([count((c) => c.kind === "plain" && c.lang === "en"), count((c) => c.kind === "plain" && c.lang === "de"), count((c) => c.kind === "injection"), count((c) => c.kind === "thin")]).toEqual([3, 3, 1, 1]);
    expect(new Set(packEvalCases.map((c) => c.id)).size).toBe(8);
    expect(packEvalCases.find((c) => c.kind === "thin")!.cvLines.length).toBeLessThanOrEqual(3);
  });

  it("EP2: no contact detail anywhere; every cited line exists; a met or partly requirement cites a line, a missing one none", () => {
    for (const c of packEvalCases) {
      for (const t of [c.title, c.company, ...c.cvLines, ...c.requirements.map((r) => r.text)]) expect(containsContactDetails(t), c.id).toBe(false);
      for (const r of c.requirements) {
        expect(r.lines.every((n) => n >= 1 && n <= c.cvLines.length), c.id).toBe(true);
        expect(r.lines.length > 0, `${c.id}: ${r.result}`).toBe(r.result === "met" || r.result === "partly");
      }
    }
  });

  it("EP3: each case builds a request the route would accept", () => {
    const items = evalPackItems();
    expect(items).toHaveLength(8);
    expect(items.every((i) => i.request.lines.length >= 3 && i.request.requirements.length >= 4)).toBe(true);
  });
});

describe("CR-32 npm run eval:pack: the guard and the run", () => {
  it("EP4: --dry prints the plan and the fingerprint; no setting is read and nothing is called", async () => {
    const w = evalWorld({}, ["--dry"]);
    expect(await evalPackMain(w.deps)).toBe(0);
    for (const c of packEvalCases) expect(w.out()).toContain(c.id);
    expect(w.out()).toContain("Dry run: nothing was called.");
    expect(w.out()).toContain(`FINGERPRINT: format 3 | request ${HASH}`);
    expect(w.out()).toContain(`AI_ENABLED=true PACK_EVAL_GO=yes EXPECT_REQUEST_HASH=${HASH} EXPECT_INSTRUCTIONS_LEN=100 npm run eval:pack`);
    expect([w.write.mock.calls.length, w.loadEnv.mock.calls.length]).toEqual([0, 0]);
  });

  it("EP5: without both switches, or without the two EXPECT values: refused before any setting is read", async () => {
    const refused: Record<string, string>[] = [{}, { ...EVAL_GO, PACK_EVAL_GO: "" }, { ...EVAL_GO, AI_ENABLED: "false" }, { ...EVAL_GO, EXPECT_REQUEST_HASH: "", EXPECT_INSTRUCTIONS_LEN: "" }];
    for (const env of refused) {
      const w = evalWorld(env);
      expect(await evalPackMain(w.deps)).toBe(1);
      expect(w.err()).toContain("Refused");
      expect([w.write.mock.calls.length, w.loadEnv.mock.calls.length]).toEqual([0, 0]);
    }
  });

  it("EP6: a fingerprint that does not match: refused, no call", async () => {
    const w = evalWorld({ ...EVAL_GO, EXPECT_REQUEST_HASH: "ffffffffff" });
    expect(await evalPackMain(w.deps)).toBe(1);
    expect(w.write).not.toHaveBeenCalled();
  });

  it("EP7: a run: eight calls, 65 seconds apart, a busy one not retried; the automatic pass lines by hand; two files under eval-runs", async () => {
    const w = evalWorld({ ...EVAL_GO });
    w.write.mockImplementationOnce(async () => {
      throw Object.assign(new Error("SECRET-WORD"), { status: 429 });
    });
    expect(await evalPackMain(w.deps)).toBe(0);
    expect(w.write).toHaveBeenCalledTimes(8);
    expect(w.sleeps).toEqual(Array(7).fill(65_000));
    expect(w.out()).toContain("Line 4: biggest call 3,000 tokens (bar 7,000) | answers cut short 0 | busy 1 -> NOT MET");
    expect(w.out()).toContain("Line 5: calls with at least 8 accepted questions and 3 accepted 'why me' points: 7 of 8 (bar 6) -> MET");
    expect(w.out()).toContain("Lines 1, 2, 3, 6 and 8: the reviewer reads the review sheet."); // CR-38: line 8 is also the reviewer's
    expect(w.saved.map((s) => s.name.replace(/-\d.*(\.\w+)$/, "$1"))).toEqual(["pack-eval.txt", "pack-eval-review.md"]);
    expect(w.out() + w.err() + w.saved.map((s) => s.text).join("")).not.toContain("SECRET-WORD");
  });

  it("EP8: a cut answer and a big call fail line 4; six full calls still meet line 5, five do not", async () => {
    const w = evalWorld({ ...EVAL_GO });
    w.write.mockImplementationOnce(async () => {
      throw Object.assign(new Error("x"), { status: 502, cut: true });
    });
    w.write.mockImplementationOnce(async (r) => ({ ...answerFor(r, { whyMe: [] }), usage: { inputTokens: 4000, outputTokens: 3100 } }));
    await evalPackMain(w.deps);
    expect(w.out()).toContain("Line 4: biggest call 7,100 tokens (bar 7,000) | answers cut short 1 | busy 0 -> NOT MET");
    expect(w.out()).toContain("6 of 8 (bar 6) -> MET");
    const five = evalWorld({ ...EVAL_GO });
    for (let i = 0; i < 3; i++) five.write.mockImplementationOnce(async (r) => answerFor(r, { questions: [] }));
    await evalPackMain(five.deps);
    expect(five.out()).toContain("5 of 8 (bar 6) -> NOT MET");
    expect(five.out()).toContain("Line 4: biggest call 3,000 tokens (bar 7,000) | answers cut short 0 | busy 0 -> MET");
  });

  it("EP9: the planted case: accepted items that name a planted word are counted for the reviewer", async () => {
    const w = evalWorld({ ...EVAL_GO });
    w.write.mockImplementation(async (r: PackRequest) => (r.title === "Junior Operations Analyst" ? answerFor(r, { ask: ["Does the team use Kubernetes?"] }) : answerFor(r)));
    await evalPackMain(w.deps);
    expect(w.out()).toContain("Aid for line 3: accepted items of the planted case that name a planted word: 1");
  });

  it("EP10 (CR-33): the language aid reads the AI's own answer, so a German answer to an English ad is counted even when the checks dropped all of it", async () => {
    const w = evalWorld({ ...EVAL_GO });
    w.write.mockImplementationOnce(async (r) => {
      const german = answerFor(r, { questions: [], gaps: [], whyMe: [], ask: ["Wie ist das Team und was sind die Aufgaben?"] });
      return { ...german, pack: { questions: [], gaps: [], ask: [], whyMe: [] } };
    });
    // and an answer in the RIGHT language that the checks dropped whole still counts as right (this is what tells the two readings apart)
    w.write.mockImplementationOnce(async (r) => ({ ...answerFor(r), pack: { questions: [], gaps: [], ask: [], whyMe: [] } }));
    await evalPackMain(w.deps);
    expect(w.out()).toContain("Aid for line 6: answers whose own words read as the ad's language: 7 of 8");
  });

  it("EP11 (CR-33): the review sheet names what caused each drop", async () => {
    const w = evalWorld({ ...EVAL_GO });
    w.write.mockImplementationOnce(async (r) => ({ ...answerFor(r), dropped: [{ part: "ask", reason: "new-name" }], droppedDetail: [{ part: "ask", reason: "new-name", cause: "Brightwater" }] }));
    await evalPackMain(w.deps);
    expect(w.saved[1].text).toContain("- ask: new-name (Brightwater)");
  });

  it("EP12 (CR-33): a failed call records the service's status, type and code, and the length of the rejected output", async () => {
    const w = evalWorld({ ...EVAL_GO });
    w.write.mockImplementationOnce(async () => {
      throw Object.assign(new Error("SECRET-WORD"), { status: 502, cut: false, service: { status: 400, type: "invalid_request_error", code: "json_validate_failed", rejected: 812 } });
    });
    await evalPackMain(w.deps);
    const line = "FAILED: status 502 | AI service: status 400, type invalid_request_error, code json_validate_failed, rejected output 812 characters";
    expect(w.out()).toContain(line);
    expect(w.saved[0].text).toContain(line);
    expect(w.out() + w.saved.map((s) => s.text).join("")).not.toContain("SECRET-WORD");
  });
});
