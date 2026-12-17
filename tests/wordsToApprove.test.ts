import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXAMPLE } from "@/fixtures/example-row";
import * as D from "@/lib/v2/demo/wording";
import * as J from "@/lib/joblink/messages";
import * as P from "@/lib/privacy/messagesV2";
import { NOT_FOUND_ON_CV } from "@/lib/v2/cantTellRule";
import { VAGUE_REASON } from "@/lib/v2/concreteRule";
import { LANGUAGE_BELOW_REASON } from "@/lib/v2/languageRule";
import { CREDITS_USED_UP } from "@/lib/v2/live/config";
import * as L from "@/lib/v2/live/wording";
import { HOURS_PARTLY_REASON, LOGISTICS_REASONS } from "@/lib/v2/logisticsRule";
import { QUALITY_REASON } from "@/lib/v2/qualityRule";

// CR-70 C: docs/WORDS-TO-APPROVE.md holds every sentence a visitor can see that the owner has not approved. The rule here does not trust a "DRAFT" comment in the code: every sentence of version 2's wording
// files must be EITHER on record as approved (docs/v2/GO-LIVE-WORDING.md or DRAFT-SENTENCES.md) OR on the list. So a new or changed sentence fails this test until it is listed. A sentence typed straight
// into a page is not in these files; the stored words of the pages (e2e/text-baseline.json) catch that.
// CR-72: the owner approved L17 to L26, so the list's table may be empty; a sentence made from a number or a list may be on record or on the list, like every other.

const rows = (file: string) =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .map((l) => l.slice(1, -1).split("|").map((c) => c.trim()));

// every cell of a row whose last column records an approval, and its parts where one cell holds several sentences ("A / B")
const approved = new Set(
  [...rows("docs/v2/GO-LIVE-WORDING.md"), ...rows("docs/v2/DRAFT-SENTENCES.md")]
    .filter((c) => /^(APPROVED|existing)/.test(c.at(-1)!))
    .flatMap((c) => c.slice(0, -1))
    .map((cell) => cell.replace(/\s*\(CR-[^)]*\)$/, ""))
    .flatMap((cell) => [cell, ...cell.split(/ \/ |; |, (?=[A-Z])/)]),
);

const waiting = rows("docs/WORDS-TO-APPROVE.md")
  .filter((c) => /^L\d+$/.test(c[0]))
  .map(([no, words, where]) => ({ no, words, where }));
const listed = new Set(waiting.map((w) => w.words));

// a sentence made from a number or a list: one example of each, by hand. A new one has to be added here, so it cannot slip past.
const MADE: Record<string, string> = {
  LIVE_AD_OVER: "It is {n} characters over.",
  LINK_LEFT_OUT: "To fit the limit, we left out: about the company, benefits, equal-opportunity and legal text, scam warnings. The requirements and tasks are kept.",
  DEMO2_MUSTS: "{n} of {m} must-haves met", // CR-73
  LIVE_TYPO_NOTE: "Your CV spells this “Mircosoft Excel”. Check the spelling before you send it.", // CR-75 (forced by A2: a new made sentence needs its example)
  LIVE_TYPOS: "2 possible typos in your CV.", // CR-75
  LIVE_UNJUDGED: "1 must-have could not be judged.", // CR-81
  DEMO2_LINE: "3 of 4 must-haves met, 1 partly", // CR-81
  LIVE_BLOCKER_WHY: "By the count this would be Stretch, but a must-have language is missing, so it is Long shot.", // CR-120, reworded in CR-121 (approved; the example of the made sentence)
};
const APPROVED_MADE = ["LIVE_CV_TOO_LONG", "LIVE_VERDICT_LINE", "LIVE_DROPPED", "LIVE_HEADLINE"]; // GO-LIVE-WORDING.md and L3
const NOT_WORDS = ["linkMessage"]; // picks one of the sentences above

const strings = (value: unknown): string[] =>
  typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];

const files = [L, J, P, D] as Record<string, unknown>[]; // CR-73: the demo's words too
const fixed = [
  ...files.flatMap((m) => Object.entries(m).filter(([k]) => k !== "V2_WORDING_APPROVED_ON" && k !== "LIVE_CARD_WORD").flatMap(([, v]) => strings(v))),
  ...[NOT_FOUND_ON_CV, VAGUE_REASON, LANGUAGE_BELOW_REASON, CREDITS_USED_UP, HOURS_PARTLY_REASON, QUALITY_REASON],
  ...strings(LOGISTICS_REASONS),
  EXAMPLE.requirement.quote,
  EXAMPLE.lines[1].text,
];
const functions = files.flatMap((m) => Object.entries(m).filter(([k, v]) => typeof v === "function" && !NOT_WORDS.includes(k)).map(([k]) => k));

describe("CR-70 C: the words still to approve, in one list", () => {
  it("A1: every fixed sentence is approved on record or on the list", () => {
    expect(fixed.filter((s) => !approved.has(s) && !listed.has(s))).toEqual([]);
  });
  it("A2: so is every sentence made from a number or a list", () => {
    expect(functions.filter((f) => !APPROVED_MADE.includes(f) && !(f in MADE))).toEqual([]);
    for (const [name, words] of Object.entries(MADE)) expect(listed.has(words) || approved.has(words), name).toBe(true);
    expect(L.LIVE_AD_OVER(7)).toBe(MADE.LIVE_AD_OVER.replace("{n}", "7"));
    expect(J.LINK_LEFT_OUT(["company", "benefits", "legal", "scam"])).toBe(MADE.LINK_LEFT_OUT);
    expect(D.DEMO2_MUSTS(3, 4)).toBe(MADE.DEMO2_MUSTS.replace("{n}", "3").replace("{m}", "4"));
    expect(L.LIVE_TYPO_NOTE("Mircosoft Excel")).toBe(MADE.LIVE_TYPO_NOTE);
    expect(L.LIVE_TYPOS(2)).toBe(MADE.LIVE_TYPOS);
    expect(L.LIVE_UNJUDGED(1)).toBe(MADE.LIVE_UNJUDGED);
    expect(D.DEMO2_LINE({ mustMet: 3, mustPartly: 1, mustJudged: 4, mustTotal: 4 })).toBe(MADE.DEMO2_LINE);
    expect(L.LIVE_BLOCKER_WHY("Stretch", { language: true, logistics: false })).toBe(MADE.LIVE_BLOCKER_WHY); // CR-120
  });
  it("A3: nothing on the list is approved already, and all of it is still in the code, word for word", () => {
    expect(rows("docs/WORDS-TO-APPROVE.md")[0]).toEqual(["No", "Words, exactly", "Where it shows"]); // the table is still there to be read
    expect(waiting.filter((w) => approved.has(w.words))).toEqual([]);
    const inCode = new Set([...fixed, ...Object.values(MADE)]);
    expect(waiting.filter((w) => !inCode.has(w.words))).toEqual([]);
  });
  it("A4: each has its number and says where it shows; every L-number still DRAFT in the record is there", () => {
    expect(waiting.filter((w) => !w.where)).toEqual([]);
    const draft = rows("docs/v2/DRAFT-SENTENCES.md").filter((c) => /^L\d+$/.test(c[0]) && c.at(-1) === "DRAFT").map((c) => c[0]);
    expect([...new Set(waiting.map((w) => w.no))]).toEqual(draft);
  });
  // typed from docs/WORDS-TO-APPROVE.md as it stood when the owner approved it (2026-12-09, CR-72)
  it("A5: L17 to L26 are on record as approved on 2026-12-09, as written, and off the list", () => {
    const words: [string, string][] = [
      ["L17", "Example: the job line and the CV line are made up."],
      ["L18", "Your CV stays yours"],
      ["L19", "Check your fit before you apply"],
      ["L20", "Weekly reporting in SQL / Wrote the weekly sales report for three shops in SQL"],
      ["L21", "This doesn't look like a job ad. Check the text in the box before you run the check."],
      ["L22", "No must-have requirements were found in this text, so there is nothing to count. Check that it is the job ad, with its requirements."],
      ["L23", "It is {n} characters over."],
      ["L24", "To fit the limit, we left out: about the company, benefits, equal-opportunity and legal text, scam warnings. The requirements and tasks are kept."],
      ["L25", "Too general to check against your CV: it names no skill, tool, language or document."],
      ["L26", "Not available."],
    ];
    const record = rows("docs/v2/DRAFT-SENTENCES.md").filter((c) => /^L(1[7-9]|2[0-6])$/.test(c[0]));
    expect(record.map((c) => [c[0], c[1], c.at(-1)])).toEqual(words.map(([no, said]) => [no, said, "APPROVED 2026-12-09"]));
    expect(waiting.filter((w) => words.some(([no]) => no === w.no))).toEqual([]);
  });

  // CR-84: the owner's answers from the approval sheet (2026-12-09). Typed by hand from the round: L29 to L38, L40 to L43, L45, L46, and the four longer texts L27, L28, L39, L44 ("approved all for the rest").
  it("A6: L27 to L46 are on record as approved by the owner on 2026-12-09, from the approval sheet, and off the list; no number is both DRAFT and approved", () => {
    const numbers = [27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46].map((n) => `L${n}`);
    const record = rows("docs/v2/DRAFT-SENTENCES.md").filter((c) => /^L\d+$/.test(c[0]));
    for (const no of numbers) {
      const states = record.filter((c) => c[0] === no).map((c) => c.at(-1));
      expect(states.length, no).toBeGreaterThan(0);
      expect(states.every((s) => s === "APPROVED 2026-12-09, owner, approval sheet"), no).toBe(true);
    }
    expect(waiting.filter((w) => numbers.includes(w.no))).toEqual([]);
    // the rule for every number, not only these: a number with one APPROVED row has no DRAFT row, and a number on the list is not approved on record
    for (const no of new Set(record.map((c) => c[0]))) {
      const states = record.filter((c) => c[0] === no).map((c) => c.at(-1)!);
      expect(states.some((s) => s === "DRAFT") && states.some((s) => /^APPROVED/.test(s)), `${no} is both DRAFT and approved`).toBe(false);
    }
    for (const w of waiting) expect(record.filter((c) => c[0] === w.no && /^APPROVED/.test(c.at(-1)!)), `${w.no} is on the list and approved`).toEqual([]);
  });
  it("A7: no word file of the demo or the live result says DRAFT for the sentences the owner approved", () => {
    for (const file of ["lib/v2/demo/wording.ts", "lib/v2/demo/data.ts", "lib/v2/live/wording.ts", "docs/v2/DEMO-WORDS.md"]) {
      const text = readFileSync(file, "utf8");
      const lines = text.split("\n").filter((l) => /\bDRAFT\b/.test(l) && /\bL(29|3\d|4[0-6])\b|docs\/v2\/DEMO-WORDS|all DRAFT/.test(l));
      expect(lines, file).toEqual([]);
    }
    expect(readFileSync("lib/v2/demo/data.ts", "utf8")).not.toMatch(/DRAFT until the owner approves it \(docs\/v2\/DEMO-WORDS/);
    expect(readFileSync("docs/v2/DEMO-WORDS.md", "utf8").split("\n")[0]).not.toMatch(/DRAFT/);
  });
});
