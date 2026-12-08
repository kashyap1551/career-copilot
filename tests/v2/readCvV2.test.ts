import { describe, expect, it } from "vitest";
import { ReadAdError } from "@/lib/ai/errors";
import { CV_INSTRUCTIONS } from "@/lib/v2/prompts";
import { readCvV2, toLogical } from "@/lib/v2/readCvV2";
import type { CvRead } from "@/lib/v2/schemas";
import { V2_TASK_MODELS } from "@/lib/v2/models";

// CR-45 part 4: the v2 CV reading as the route runs it: lines in, a checked reading out. A stand-in model answers; no AI call, no network.
//
// HAND-WORKED: three lines "Sam Example" / "Skills" / "Technical: SQL, Git." become L1, L2, L3 (one line each: nothing wraps, the heading and the label stay apart).
// The stand-in answers skills SQL (cites L3, words are in L3) and Excel (cites L3; "Excel" is not in L3). So: 1 skill chip, 1 couldn't-confirm item.

const LINES = ["Sam Example", "Skills", "Technical: SQL, Git."];
const READ: CvRead = { location: null, languages: [], education: [], experience: [], projects: [], skills: [{ name: "SQL", group: "tool", lines: ["L3"] }, { name: "Excel", group: "tool", lines: ["L3"] }] };
const ok = (read: CvRead) => async (a: { model: { id: string }; system: string; prompt: string }) => {
  seen.push(a);
  return { data: read, usage: { inputTokens: 700, outputTokens: 300 }, limits: {}, seconds: 2, repaired: false };
};
const seen: { model: { id: string }; system: string; prompt: string }[] = [];

describe("CR-45 readCvV2", () => {
  it("R1: the lines get ids L1.., the model gets the frozen CV instructions and the numbered lines, and the answer is checked by code", async () => {
    seen.length = 0;
    const out = await readCvV2(LINES, { call: ok(READ) as never, now: new Date("2026-12-06T00:00:00Z") });
    expect(seen).toHaveLength(1);
    expect(seen[0].system).toBe(CV_INSTRUCTIONS);
    expect(seen[0].prompt).toContain("L1: Sam Example\nL2: Skills\nL3: Technical: SQL, Git.");
    expect(seen[0].model.id).toBe(V2_TASK_MODELS.cv.id);
    expect(out.cv.skills.map((s) => s.text)).toEqual(["SQL"]);
    expect(out.cv.unconfirmed.map((u) => [u.item.text, u.reason])).toEqual([["Excel", "words-not-in-lines"]]);
    expect(out.lines.map((l) => l.id)).toEqual(["L1", "L2", "L3"]);
    expect(out.tokens).toBe(1000);
  });

  it("R2: toLogical: one logical line for each text, nothing joined or changed (the browser already made the logical lines)", () => {
    expect(toLogical(["a b", "c"])).toEqual([{ id: "L1", text: "a b", from: [1] }, { id: "L2", text: "c", from: [2] }]);
  });

  it("R3: a failed call becomes the existing plain messages: 429 busy, other status a problem with the status, no status 'not in the expected shape'", async () => {
    const fail = (status: number | undefined) => async () => {
      throw Object.assign(new Error("x"), { status });
    };
    await expect(readCvV2(LINES, { call: fail(429) as never })).rejects.toMatchObject({ status: 429, message: "The AI service is busy right now. Please try again in a minute." });
    await expect(readCvV2(LINES, { call: fail(503) as never })).rejects.toMatchObject({ status: 502, message: "The AI service had a problem (status 503). Please try again." });
    await expect(readCvV2(LINES, { call: fail(undefined) as never })).rejects.toMatchObject({ status: 502, message: "The AI answered, but not in the expected shape. Please try again." });
    await expect(readCvV2(LINES, { call: fail(429) as never })).rejects.toBeInstanceOf(ReadAdError);
  });

  it("R4: no retry here: a failed call is asked once (a real call is never repeated behind the person's back)", async () => {
    let n = 0;
    await readCvV2(LINES, {
      call: (async () => {
        n++;
        throw Object.assign(new Error("x"), { status: 429, retryAfterMs: 5000 });
      }) as never,
    }).catch(() => undefined);
    expect(n).toBe(1);
  });
});
