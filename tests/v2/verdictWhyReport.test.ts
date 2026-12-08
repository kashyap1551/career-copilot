import { describe, expect, it } from "vitest";
import { buildPairWhy, renderVerdicts } from "@/lib/v2/verdictWhyReport";

// CR-49 part B: the two verdict tables and the explanation of each wrong verdict. Pure; ids and statuses only.
//
// HAND-WORKED (rule of lib/v2/verdict.ts; Strong 85, Good 65, Stretch 40 of the judged must-haves, half-points: met 2, partly 1):
//  Pair P99. The key has 4 requirements: r1 must tool met, r2 must tool missing, r3 must tool missing, r4 nice tool met. Key side: musts 3, judged 3, met 1, missing 2, points 2 of 6 = 33.3%
//   -> Long shot (under 40); judged 4 (the nice counts to the judged).
//  The model's reading found r1, r2, r3 (not r4) and said met, met, met: musts 3, judged 3, points 6 of 6 = 100.0% -> Strong. Distance Long shot -> Strong = 3 levels.
//  Flip r2 alone (met -> missing): points 4 of 6 = 66.7% -> Good (at least 65): Strong -> Good, moves. Flip r3 alone: the same. Flip both: points 2 of 6 -> Long shot, changed 2.
//  The key's r4 is not in the model's reading: "found by the key only" 1 (r4).
//  Pair P98: key and model both Stretch (one must met, one partly, one missing; the key's statuses are the same): the verdict is right, no explanation.

const must = (id: string, status: "met" | "partly" | "missing" | "cant_tell") => ({ id, group: "must" as const, type: "tool" as const, status });

describe("CR-49 B: buildPairWhy and renderVerdicts", () => {
  const p99 = buildPairWhy({
    pair: "P99",
    scoredKeyLevel: "Long shot",
    scoredAiLevel: "Strong",
    keyRows: [must("r1", "met"), must("r2", "missing"), must("r3", "missing"), { id: "r4", group: "nice", type: "tool", status: "met" }],
    aiRows: [
      { id: "r1", group: "must", type: "tool", ai: "met", key: "met" },
      { id: "r2", group: "must", type: "tool", ai: "met", key: "missing" },
      { id: "r3", group: "must", type: "tool", ai: "met", key: "missing" },
    ],
  });
  const p98 = buildPairWhy({
    pair: "P98",
    scoredKeyLevel: "Stretch",
    scoredAiLevel: "Stretch",
    keyRows: [must("r1", "met"), must("r2", "partly"), must("r3", "missing")],
    aiRows: [
      { id: "r1", group: "must", type: "tool", ai: "met", key: "met" },
      { id: "r2", group: "must", type: "tool", ai: "partly", key: "partly" },
      { id: "r3", group: "must", type: "tool", ai: "missing", key: "missing" },
    ],
  });

  it("B1: the levels, from the scorer and from the statuses, and the distance", () => {
    expect(p99).toMatchObject({ keyFromStatuses: "Long shot", scoredKeyLevel: "Long shot", aiLevel: "Strong", distance: 3, same: false });
    expect(p98).toMatchObject({ keyFromStatuses: "Stretch", aiLevel: "Stretch", distance: 0, same: true });
  });

  it("B2: the counts of both sides, the flips and the key-only rows", () => {
    expect(p99.key).toMatchObject({ mustJudged: 3, mustMet: 1, mustMissing: 2, points: 2, full: 6, level: "Long shot" });
    expect(p99.ai).toMatchObject({ mustJudged: 3, mustMet: 3, points: 6, full: 6, level: "Strong" });
    expect(p99.flips.map((f) => [f.id, f.before, f.after, f.moves])).toEqual([["r2", "Strong", "Good", true], ["r3", "Strong", "Good", true]]);
    expect(p99.all).toEqual({ level: "Long shot", changed: 2 });
    expect(p99.keyOnly).toEqual([{ id: "r4", group: "nice", type: "tool", status: "met" }]);
  });

  it("B3: the scorer's level and the level from the statuses must be the same code path's answer: a pair where they differ is shown as a warning", () => {
    const odd = buildPairWhy({ pair: "P97", scoredKeyLevel: "Good", scoredAiLevel: "Stretch", keyRows: [must("r1", "met"), must("r2", "partly"), must("r3", "missing")], aiRows: [] });
    expect(odd.warning).toMatch(/does not match/);
    expect(p99.warning).toBeNull();
  });

  it("B4: the text: the side-by-side table, the summary line, and an explanation only for the wrong pairs; no quote anywhere", () => {
    const text = renderVerdicts({ model: "qwen/qwen3.8-27b", pairs: [p98, p99] });
    expect(text).toContain("| P99 | Long shot | Long shot | Strong | no | 3 |");
    expect(text).toContain("| P98 | Stretch | Stretch | Stretch | yes | 0 |");
    expect(text).toContain("The verdict from the key's statuses gives the key's level in 2 of 2 pairs");
    expect(text).toContain("it differs in 1 (P99), of which 1 are higher than the key's and 0 lower");
    expect(text).toContain("### P99");
    expect(text).not.toContain("### P98");
    expect(text).toContain("| r2 | must | tool | met | missing | Strong → Good | yes |");
    expect(text).toContain("Found by the key only (not in the model's reading; its status is the key's): r4 (nice, tool, met).");
    expect(text).toContain("Strong: 100.0% of the judged must-haves is at least 85");
    expect(text).toContain("Long shot: 33.3% of the judged must-haves is under 40");
    expect(text).not.toMatch(/«|»|"/);
  });
});
