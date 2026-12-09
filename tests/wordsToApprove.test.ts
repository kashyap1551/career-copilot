import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXAMPLE } from "@/fixtures/example-row";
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
};
const APPROVED_MADE = ["LIVE_CV_TOO_LONG", "LIVE_VERDICT_LINE", "LIVE_DROPPED", "LIVE_HEADLINE"]; // GO-LIVE-WORDING.md and L3
const NOT_WORDS = ["linkMessage"]; // picks one of the sentences above

const strings = (value: unknown): string[] =>
  typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];

const files = [L, J, P] as Record<string, unknown>[];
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
    for (const [name, words] of Object.entries(MADE)) expect(listed.has(words), name).toBe(true);
    expect(L.LIVE_AD_OVER(7)).toBe(MADE.LIVE_AD_OVER.replace("{n}", "7"));
    expect(J.LINK_LEFT_OUT(["company", "benefits", "legal", "scam"])).toBe(MADE.LINK_LEFT_OUT);
  });
  it("A3: nothing on the list is approved already, and all of it is still in the code, word for word", () => {
    expect(waiting.length).toBeGreaterThan(0);
    expect(waiting.filter((w) => approved.has(w.words))).toEqual([]);
    const inCode = new Set([...fixed, ...Object.values(MADE)]);
    expect(waiting.filter((w) => !inCode.has(w.words))).toEqual([]);
  });
  it("A4: each has its number and says where it shows; every L-number still DRAFT in the record is there", () => {
    expect(waiting.filter((w) => !w.where)).toEqual([]);
    const draft = rows("docs/v2/DRAFT-SENTENCES.md").filter((c) => /^L\d+$/.test(c[0]) && c.at(-1) === "DRAFT").map((c) => c[0]);
    expect([...new Set(waiting.map((w) => w.no))]).toEqual(draft);
  });
});
