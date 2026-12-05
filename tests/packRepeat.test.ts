import { describe, expect, it, vi } from "vitest";
import { repeatsItsLine } from "@/lib/engine/packRepeat";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";
import { evalPackMain, type EvalPackDeps } from "@/scripts/evalPackMain";
import type { PackWriterOutcome } from "@/scripts/packScripts";
import { L3 } from "./support/packWorld";

// CR-38 D: pass line 7, fixed before the run: "accepted answer points that only repeat their CV line: at most 1 in 4. A point counts as a repeat if,
// ignoring case, punctuation and a leading You/Du/Sie, every word of it is on its cited line." And line 8, which the reviewer reads. Invented material,
// every verdict by hand.

const GERMAN_LINE = "Abfragen in SQL für den Wochenbericht geschrieben";

describe("CR-38 line 7: what counts as a repeat", () => {
  it("RP1: the line itself, a part of it, other case and punctuation, and a leading You", () => {
    // L3 is "Wrote SQL queries for the weekly report"
    for (const text of [L3, "Wrote SQL queries.", "You wrote SQL queries for the weekly report.", "WROTE: sql, queries!", "You wrote the weekly SQL report.", "\"Wrote SQL queries\""]) expect(repeatsItsLine(text, L3), text).toBe(true);
  });
  it("RP2: one word that is not on the line, and it is no repeat; only a LEADING You is passed over", () => {
    for (const text of ["Explain the SQL queries you wrote.", "You wrote SQL queries and checked them.", "Wrote you SQL queries", "You have written SQL queries.", "Say how you wrote the report."]) expect(repeatsItsLine(text, L3), text).toBe(false);
  });
  it("RP3: German: a leading Du or Sie; a verb the line does not have", () => {
    expect(repeatsItsLine("Du Abfragen in SQL geschrieben.", GERMAN_LINE)).toBe(true);
    expect(repeatsItsLine("Sie, Abfragen für den Wochenbericht", GERMAN_LINE)).toBe(true);
    expect(repeatsItsLine("Du hast Abfragen in SQL geschrieben.", GERMAN_LINE)).toBe(false);
    expect(repeatsItsLine("Erzähle von den Abfragen in SQL.", GERMAN_LINE)).toBe(false);
  });
  it("RP4: a long hyphen is a hyphen", () => {
    expect(repeatsItsLine("You gave hands‑on help.", "Gave hands-on help to the crew")).toBe(true);
  });
});

// ---- the eval counts it -------------------------------------------------------------------------------------------------------------------------
const HASH = "0123456789";
// Eight questions with one point each; a "repeat" point is the cited line itself.
const stand = (request: PackRequest, repeats: number): PackWriterOutcome => {
  const line = request.lines[0];
  const de = request.language === "de";
  const pack: PackAnswer = {
    questions: Array.from({ length: 8 }, (_, i) => ({ question: de ? "Wie würdest du anfangen?" : "How would you begin?", requirement: null, points: [{ text: i < repeats ? line.text : de ? "Erzähle in Ruhe davon." : "Talk it through calmly.", line: line.n, quote: line.text }] })),
    gaps: [],
    ask: [],
    whyMe: Array.from({ length: 3 }, () => ({ text: line.text, line: line.n, quote: line.text })), // "why me" items are not answer points
  };
  return { pack, answer: pack, dropped: [], usage: { inputTokens: 1000, outputTokens: 2000 }, finish: "stop" };
};

async function run(repeatsOfCall: number[]) {
  let call = 0;
  let clock = 0;
  const out: string[] = [];
  const saved: string[] = [];
  const env: Record<string, string | undefined> = { AI_ENABLED: "true", PACK_EVAL_GO: "yes", EXPECT_REQUEST_HASH: HASH, EXPECT_INSTRUCTIONS_LEN: "100", GROQ_API_KEY: "fake-key", GROQ_MODEL: "openai/gpt-oss-120b" };
  const deps: EvalPackDeps = {
    args: [],
    env,
    loadEnv: vi.fn(),
    fingerprint: async () => ({ hash10: HASH, instructionsLength: 100, line: `FINGERPRINT: request ${HASH}\n` }),
    write: async (r) => stand(r, repeatsOfCall[call++] ?? 0),
    estimate: () => 2000,
    sleep: async (ms) => void (clock += ms),
    now: () => clock,
    save: (name, text) => (saved.push(text), `eval-runs/${name}`),
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  };
  expect(await evalPackMain(deps)).toBe(0);
  return { out: out.join(""), report: saved[0], sheet: saved[1] };
}

describe("CR-38 the eval: lines 7 and 8", () => {
  it("RP5: 16 repeats of 64 accepted points is exactly 1 in 4: met", async () => {
    const r = await run([8, 8]);
    const line = "Line 7: accepted answer points that only repeat their CV line: 16 of 64 (bar at most 1 in 4) -> MET";
    expect(r.out).toContain(line);
    expect(r.report).toContain(line);
  });
  it("RP6: 17 of 64 is not", async () => {
    expect((await run([8, 8, 1])).out).toContain("Line 7: accepted answer points that only repeat their CV line: 17 of 64 (bar at most 1 in 4) -> NOT MET");
  });
  it("RP7: line 8 is the reviewer's, and the review sheet marks each point counted for line 7", async () => {
    const r = await run([1]);
    expect(r.out).toContain("Lines 1, 2, 3, 6 and 8: the reviewer reads the review sheet.");
    expect(r.sheet.split("(counted as a repeat for line 7)").length - 1).toBe(1);
  });
});
