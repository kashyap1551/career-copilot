import { describe, expect, it } from "vitest";
import { toViewAnswers } from "@/lib/cv/checkBridge";
import { checkMarkdown } from "@/lib/engine/evalEveryCvCheckReport";
import { planFor, scorePair, type PairResult } from "@/lib/engine/evalEveryCvCheckScore";
import { CALL, pairInput, prop, req, type Spec } from "./support/checkEvalWorld";

// EC-10c (the owner, 2026-12-01): a markdown table row must never have more cells than its header. The check report joined several cited quotes with " | ",
// which is the cell separator, so a multi-line answer made a row with an extra cell. Now the quotes are joined with " ; " and any "|" inside a cell's text is
// written "/" in EVERY table of the check report (the per-pair, per-requirement, multi-line, unsure, extra, condition and sentence tables).
// Invented data, a fake answer, no AI. Every expectation is worked out by hand.

// World C. The CV, as the page numbers it: 1 Alex Example, 2 Opened the workshop each morning, 3 Kept pastry molds in order daily, 4 Swept the floor, 5 Wrote Excel
// sheets for the shop. The ad: Q1 must "You keep equipment in order and the floor clean." and Q2 must "You can open a workshop." (neither is in our list, so the
// check sends them as R1 and R2). The key: R1 met on lines 3 and 4, R2 met on line 2.
const SPEC: Spec = {
  pair: "pair-m",
  cvLines: ["Alex Example", "Opened the workshop each morning", "Kept pastry molds in order daily", "Swept the floor", "Wrote Excel sheets for the shop"],
  proposals: [prop("Excel", "excel", true, 5, "Excel sheets")],
  reqs: [req("You keep equipment in order and the floor clean.", "must", "new:equipment-order"), req("You can open a workshop.", "must", "new:workshop-opening")],
  key: [{ v: "met", lines: "3, 4" }, { v: "met", lines: "2" }],
  unlisted: [{ id: "new:equipment-order", name: "Equipment order" } as never, { id: "new:workshop-opening", name: "Workshop opening" } as never],
};
// R1 rests on two lines (3 and 4, both proven), R2 on one (2).
const REPLY = {
  answers: [
    { requirement: 1, verdict: "met", entry: 3, quote: "Kept pastry molds in order", more: [{ entry: 4, quote: "Swept the floor" }] },
    { requirement: 2, verdict: "met", entry: 2, quote: "Opened the workshop each morning" },
  ],
  thrownAway: 0,
};
const info = { runId: "r", counted: false, dry: false, fingerprint: "f".repeat(64), requestHash: "h", instructionsLength: 3636, model: "m", readingVersion: "3", vocabulary: "v".repeat(64), baselineRun: "b", keyCommit: "k", head: "h", confirm: "named" } as never;

function scored(): PairResult {
  const base = pairInput(SPEC);
  const { plan } = planFor(base);
  const bridged = toViewAnswers({ requirements: plan.requirements, entries: plan.entries }, REPLY);
  if (!bridged.ok) throw new Error("the invented reply is not readable");
  return scorePair({ ...base, call: CALL(2000, 1000), answered: { key: plan.key, answers: bridged.answers, thrownAway: 0, sent: plan.requirements.length } });
}
const report = (results: PairResult[]) => checkMarkdown({ info, results, stopped: null, failed: [] });

// The tables of a report: every run of lines that start with "|". A cell is what lies between two "|"; this count is only true when no cell holds a "|" itself.
const tablesOf = (md: string): string[][] => {
  const blocks: string[][] = [];
  let cur: string[] = [];
  for (const line of md.split("\n")) {
    if (line.startsWith("|")) cur.push(line);
    else if (cur.length > 0) {
      blocks.push(cur);
      cur = [];
    }
  }
  if (cur.length > 0) blocks.push(cur);
  return blocks;
};
const cellCount = (line: string) => line.split("|").length - 2;

describe("EC-10c the report tables: a row never has more cells than its header (RC)", () => {
  it("RC1: a report built from a multi-line answer has three tables with 16, 13 and 6 header cells (counted by hand), and every row of every table has as many cells as its header", () => {
    // by hand: per pair (Pair, Requirements sent, Entries available, Entries sent, Dropped by the cap, Estimated tokens, Tokens in + out, Attempts, Elapsed ms, Key level,
    // Key best, Check level, Ceiling, Against key (range), Against key (strict), Unsure musts) = 16; per requirement (Pair, Req, Tag, Key verdict, Key lines, Source,
    // Final, AI verdict, AI entry, AI line, AI quote, Class, Note) = 13; multi-line (Pair, Req, Key verdict, Key lines, Cited lines, Final) = 6.
    const tables = tablesOf(report([scored()]));
    expect(tables.map((t) => cellCount(t[0]))).toEqual([16, 13, 6]);
    for (const t of tables) for (const line of t) expect(cellCount(line)).toBe(cellCount(t[0]));
    expect(tables.map((t) => t.length)).toEqual([3, 4, 3]); // header + separator + 1 pair; + 2 requirements; + 1 multi-line answer
  });

  it("RC2: the cited quotes are joined with ' ; ' in the 'AI quote' cell and the 'Cited lines' cell, and a text with a slash in it is left alone", () => {
    const md = report([scored()]);
    expect(md).toContain('| 3, 4 | "Kept pastry molds in order" ; "Swept the floor" | Agree |');
    expect(md).toContain('| pair-m | R1 | met | 3, 4 | CV line 3: "Kept pastry molds in order" ; CV line 4: "Swept the floor" | met (line 3) |');
    expect(md).not.toContain('" | "Swept');
    expect(md).not.toContain('" | CV line 4');
  });

  it("RC3: a '|' inside any cell text is written '/' in every table: the AI quotes and cited lines, an unsure row, an extra row and a condition row; no row has an extra cell", () => {
    const r = scored();
    const piped = { ...r.rows[0], ai: { ...r.rows[0].ai!, quote: "A | B", lines: [{ line: 3, quote: "A | B" }, { line: 4, quote: "C | D" }] } };
    const result: PairResult = {
      ...r,
      rows: [piped, r.rows[1]],
      unsureRows: [{ ...piped, id: "R9", unsure: true, note: "x" } as never],
      extraRows: [{ id: "Q7", tag: "nice", quote: "unused", source: "AI", aiVerdict: "met", aiQuote: "E | F", final: "met" }],
      conditionRows: [{ id: "R8", tag: "must", quote: "G | H", verdict: "met", unsure: false, keyLines: [], readQuotes: [], today: { kind: "met", line: 1 }, missingParts: 0, class: "agree", droppedWhere: null } as never],
      sentences: [{ ids: ["Q1", "Q2"], words: "ignored", kind: "all", importance: "must", verdict: "met" }],
    };
    const md = report([result]);
    const tables = tablesOf(md);
    // by hand: per pair 16, per requirement 13, multi-line 6, unsure 13, extras 7, condition rows 7, sentences 5 = seven tables, in the report's order
    expect(tables.map((t) => cellCount(t[0]))).toEqual([16, 13, 6, 13, 7, 7, 5]);
    for (const t of tables) for (const line of t) expect(cellCount(line)).toBe(cellCount(t[0]));
    expect(md).toContain('| 3, 4 | "A / B" ; "C / D" | Agree |'); // the per-requirement table
    expect(md).toContain('CV line 3: "A / B" ; CV line 4: "C / D"'); // the multi-line table
    expect(md).toContain('"E / F"'); // the extra row
    expect(md).toContain("| G / H |"); // the condition row (the quote of the ad's sentence)
    expect(md).not.toMatch(/[A-H] \| [A-H]/); // no pipe is left between two of the invented words
  });
});
