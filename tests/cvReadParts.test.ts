import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { skills } from "@/fixtures/skills";
import { capMessage } from "@/lib/cv/capMessage";
import { MAX_PARTS, PART_GAP_MS } from "@/lib/cv/parts";
import { cvBody, readCvInParts } from "@/lib/cv/readParts";
import { fromCv, MAX_SKILLS, type CvBuildResult } from "@/lib/engine/fromCv";

// EC-7 part B2: the one function that reads a CV in parts, used by the page and by the baseline script. The reader is a fake that runs the real
// checking code (fromCv) on an invented answer; the timers are fake. Invented lines made up here.
//
// HAND-WORKED EXPECTATIONS, written BEFORE lib/cv/readParts.ts existed:
//   three list lines of 20 pieces each are three parts (20 + 20 is over 30), starting at lines 1, 2 and 3.
//   the second part is asked for exactly 25,000 ms after the first answered, the third 25,000 ms after the second.
//   repeats across parts are one skill, the first one; they are counted as repeats.
//   100 + 55 different skills: 150 kept (all 100 and the first 50 of the second part), 5 left out as "too-many", and capMessage says 5.
//   a part that fails ends the reading: what was read stays, lines from the failed part's first line to the last are "not read", no retry.

// Two letters for a number: 0 "aa", 1 "ab", ... 26 "ba". (Numbers in more than one piece would make a line no list: EC-7c.)
const letters = (i: number) => String.fromCharCode(97 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26));
const list = (n: number, tag: string) => Array.from({ length: n }, (_, i) => `${tag}${letters(i)}`).join(", ");
const THREE = [list(20, "zqa"), list(20, "zqb"), list(20, "zqc")];

type Item = { name: string; line: number };
// The invented names carry three letters: a quote needs a real word of at least 3 letters (lib/engine/quoteMatch.ts).
// The fake reader: what the "AI" names for a part, checked by the real fromCv against that part's lines and numbers.
function reader(answers: Item[][], fail: Record<number, unknown> = {}) {
  const calls: { lines: string[]; firstLine: number; at: number }[] = [];
  const read = async (lines: string[], firstLine: number): Promise<CvBuildResult> => {
    const n = calls.push({ lines, firstLine, at: Date.now() });
    if (n in fail) throw fail[n];
    const items = answers[n - 1] ?? [];
    return fromCv({ skills: items.map((i) => ({ ...i, quote: lines[i.line - firstLine] ?? "none here" })) }, lines, skills, firstLine);
  };
  return { read, calls };
}
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
});
afterEach(() => vi.useRealTimers());

async function finish<T>(p: Promise<T>): Promise<T> {
  await vi.advanceTimersByTimeAsync(10 * PART_GAP_MS);
  return p;
}

describe("EC-7 B2: reading in parts", () => {
  it("RP1: a one-part CV: one call with all lines from line 1, no wait, the answer comes back untouched, and the request is today's", async () => {
    const lines = ["Wrote SQL queries", "Skills: SQL, welding"];
    const answer: CvBuildResult & { usage: number } = { ...fromCv({ skills: [{ name: "SQL", line: 1, quote: "Wrote SQL queries" }] }, lines, skills), usage: 7 };
    const bodies: string[] = [];
    const progress: number[][] = [];
    const o = await readCvInParts(lines, {
      skills, sleep,
      onPart: (part, total) => progress.push([part, total]),
      read: async (part, firstLine) => {
        bodies.push(JSON.stringify(cvBody(part, firstLine)));
        return answer;
      },
    });
    expect(bodies).toEqual([JSON.stringify({ lines })]);
    expect(o.result).toBe(answer);
    expect(o.failure).toBeNull();
    expect(o.parts).toBe(1);
    expect(progress).toEqual([[1, 1]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("RP2: a later part's request names its first line; the first part's does not", () => {
    expect(JSON.stringify(cvBody(["a"], 1))).toBe('{"lines":["a"]}');
    expect(JSON.stringify(cvBody(["a"], 41))).toBe('{"lines":["a"],"firstLine":41}');
  });

  it("RP3: three parts, one after another, 25,000 ms apart, with progress and global line numbers", async () => {
    const f = reader([[{ name: "zqaaa", line: 1 }], [{ name: "zqbaa", line: 2 }], [{ name: "zqcaa", line: 3 }]]);
    const progress: number[][] = [];
    const p = readCvInParts(THREE, { skills, sleep, read: f.read, onPart: (part, total) => progress.push([part, total]) });
    await vi.advanceTimersByTimeAsync(0);
    expect(f.calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(24_999);
    expect(f.calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(f.calls).toHaveLength(2);
    const o = await finish(p);
    expect(f.calls.map((c) => [c.firstLine, c.lines, c.at])).toEqual([[1, [THREE[0]], 0], [2, [THREE[1]], 25_000], [3, [THREE[2]], 50_000]]);
    expect(o.result?.skills.map((s) => [s.name, s.line])).toEqual([["zqaaa", 1], ["zqbaa", 2], ["zqcaa", 3]]);
    expect(o.result?.unlisted.map((u) => u.id)).toEqual(["new:zqaaa", "new:zqbaa", "new:zqcaa"]);
    expect(o.answers).toHaveLength(3);
    expect(o.failure).toBeNull();
    expect(progress).toEqual([[1, 3], [2, 3], [3, 3]]);
  });

  it("RP4: a skill named again in a later part is one skill, the first, and is counted as a repeat; two spellings of a listed skill too", async () => {
    const f = reader([
      [{ name: "Rope splicing", line: 1 }, { name: "SQL", line: 1 }],
      [{ name: "rope splicing", line: 2 }],
      [{ name: "SQL skills", line: 3 }, { name: "zqcaa", line: 3 }],
    ]);
    const o = await finish(readCvInParts(THREE, { skills, sleep, read: f.read }));
    expect(o.result?.skills.map((s) => [s.name, s.line])).toEqual([["Rope splicing", 1], ["SQL", 1], ["zqcaa", 3]]);
    expect(o.result?.duplicates).toBe(2);
    expect(o.result?.removed).toEqual([]);
  });

  // AM33: the cap is 150. 100 + 55 different skills are 5 over it. In two letters: the 50th of the second part is "bx", the five after it by, bz, ca, cb, cc.
  it("RP5: the skill cap applies after the merge, and the existing message names what was left out", async () => {
    const two = [list(100, "zra"), list(55, "zrb")];
    const names = (tag: string, n: number, line: number) => Array.from({ length: n }, (_, i) => ({ name: `${tag}${letters(i)}`, line }));
    const f = reader([names("zra", 100, 1), names("zrb", 55, 2)]);
    const o = await finish(readCvInParts(two, { skills, sleep, read: f.read }));
    const left = ["zrbby", "zrbbz", "zrbca", "zrbcb", "zrbcc"];
    expect(o.result?.skills).toHaveLength(MAX_SKILLS);
    expect(o.result?.skills[MAX_SKILLS - 1].name).toBe("zrbbx");
    expect(o.result?.removed.map((r) => [r.name, r.line, r.why])).toEqual(left.map((n) => [n, 2, "too-many"]));
    expect(o.result?.unlisted).toHaveLength(MAX_SKILLS);
    expect(capMessage(o.result!.removed)).toContain(`5 more skills than the ${MAX_SKILLS} we keep. These were left out: ${left.join(", ")}.`);
  });

  it("RP6: a skill a part left out at its own cap, but another part kept, is not reported as left out; one left out twice is named once", async () => {
    const part = (skillsKept: string[], cut: string[], line: number): CvBuildResult => ({
      skills: skillsKept.map((n) => ({ name: n, skillId: `new:${n}`, listed: false, line, quote: n, label: "named" })),
      removed: cut.map((n) => ({ name: n, line, quote: n, why: "too-many" })),
      duplicates: 0,
      unlisted: [],
    });
    const answers = [part(["sa"], ["sx"], 1), part(["sb"], ["sa", "sx"], 2), part([], [], 3)];
    let n = 0;
    const o = await finish(readCvInParts(THREE, { skills, sleep, read: async () => answers[n++] }));
    expect(o.result?.removed.map((r) => [r.name, r.why])).toEqual([["sx", "too-many"]]);
  });

  it("RP7: the middle part fails: the first part stays, lines 2 to 3 are not read, nothing is tried again and no third part is asked for", async () => {
    const f = reader([[{ name: "zqaaa", line: 1 }]], { 2: new Error("boom") });
    const o = await finish(readCvInParts(THREE, { skills, sleep, read: f.read }));
    expect(f.calls).toHaveLength(2);
    expect(o.result?.skills.map((s) => s.name)).toEqual(["zqaaa"]);
    expect(o.failure).toMatchObject({ kind: "failed", part: 2, from: 2, to: 3 });
    expect(o.parts).toBe(3);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("RP8: a 429 on part 2: the same, and the error with its status is handed back", async () => {
    const busy = Object.assign(new Error("busy"), { status: 429 });
    const f = reader([[{ name: "zqaaa", line: 1 }]], { 2: busy });
    const o = await finish(readCvInParts(THREE, { skills, sleep, read: f.read }));
    expect(f.calls).toHaveLength(2);
    expect(o.failure?.kind === "failed" && o.failure.error).toBe(busy);
    expect(o.answers).toHaveLength(1);
  });

  it("RP9: the first part fails: there is no result, all lines are not read, one call", async () => {
    const f = reader([], { 1: new Error("boom") });
    const o = await finish(readCvInParts(THREE, { skills, sleep, read: f.read }));
    expect(f.calls).toHaveLength(1);
    expect(o.result).toBeNull();
    expect(o.failure).toMatchObject({ part: 1, from: 1, to: 3 });
  });

  it("RP10: told to stop before part 2 (after the wait): part 2 is never asked for", async () => {
    const f = reader([[{ name: "zqaaa", line: 1 }]]);
    let allowed = true;
    const p = readCvInParts(THREE, { skills, sleep, read: f.read, mayContinue: () => allowed });
    await vi.advanceTimersByTimeAsync(1000);
    allowed = false;
    const o = await finish(p);
    expect(f.calls).toHaveLength(1);
    expect(o.failure).toMatchObject({ kind: "stopped", part: 2, from: 2, to: 3 });
    expect(o.result?.skills).toHaveLength(1);
  });

  it("RP11: a part that cites a line of another part is not believed", async () => {
    const f = reader([[], [{ name: "zqaaa", line: 1 }], []]);
    const o = await finish(readCvInParts(THREE, { skills, sleep, read: f.read }));
    expect(o.result?.skills).toEqual([]);
    expect(o.result?.removed.map((r) => [r.line, r.why])).toEqual([[1, "line-out-of-range"]]);
  });

  // EC-7c item 3: each of these lines has 20 pieces, so each is a part of its own. 10 lines: 10 parts. 11 lines: 11 parts, one too many.
  const long = (n: number) => Array.from({ length: n }, (_, i) => list(20, `zp${String.fromCharCode(97 + i)}`));

  it("RP12: 10 parts are read", async () => {
    expect(MAX_PARTS).toBe(10);
    const f = reader([]);
    const p = readCvInParts(long(10), { skills, sleep, read: f.read });
    await vi.advanceTimersByTimeAsync(20 * PART_GAP_MS);
    const o = await p;
    expect(f.calls).toHaveLength(10);
    expect(o.parts).toBe(10);
    expect(o.failure).toBeNull();
  });

  it("RP13: 11 parts: nothing is read at all: no call, no wait, no progress; the number of parts is handed back", async () => {
    const f = reader([]);
    const progress: number[] = [];
    const o = await readCvInParts(long(11), { skills, sleep, read: f.read, onPart: (part) => progress.push(part) });
    expect(f.calls).toEqual([]);
    expect(progress).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
    expect(o.parts).toBe(11);
    expect(o.result).toBeNull();
    expect(o.failure).toMatchObject({ kind: "too-many-parts", from: 1, to: 11 });
  });
});
