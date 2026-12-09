import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PackBody from "@/app/PackBody";
import { packAsText, type PackData } from "@/app/packText";
import * as words from "@/lib/shell/packWording";
import { answer, L3, point, question, REQUEST } from "./support/packWorld";

// CR-35: the reviewer's two changes to the pack's words, and README.md's demo line (CR-73: the demo is version 2's and has no CV bullets or interview packs, so the line says "its results"; DRAFT). Every sentence below is typed by hand from the reviewer's wording
// and docs/CR-32-CHANGED-SENTENCES.md section 3, for a count of 1 and of 2; none is read from the code.

const ONE = [
  "Only 1 question passed the checks (a full pack has at least 8).",
  "Only 1 question for the employer passed the checks (a full pack has 3).",
  "Only 1 “why me” point passed the checks (a full pack has at least 3).",
  "1 requirement of the ad was left out: one pack takes at most 12.",
  "1 line of your CV was left out: one pack takes at most 30.",
  "1 item was dropped by the checks:",
];
const TWO = [
  "Only 2 questions passed the checks (a full pack has at least 8).",
  "Only 2 questions for the employer passed the checks (a full pack has 3).",
  "Only 2 “why me” points passed the checks (a full pack has at least 3).",
  "2 requirements of the ad were left out: one pack takes at most 12.",
  "2 lines of your CV were left out: one pack takes at most 30.",
  "2 items were dropped by the checks:",
];

const said = (n: 1 | 2) => [
  words.packFewQuestions(n),
  words.packFewAsk(n),
  words.packFewWhy(n),
  words.packLeftOutRequirements(n),
  words.packLeftOutLines(n),
  words.packDroppedHead(n),
];

const times = <T>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));
const data = (n: 1 | 2): PackData => ({
  request: REQUEST,
  leftOut: { requirements: n, lines: n },
  pack: answer({
    questions: times(n, (i) => question(`How do you write query ${i}?`)),
    ask: times(n, (i) => `What does week ${i} look like?`),
    whyMe: times(n, () => point("You wrote SQL queries.", 3, L3)),
  }),
  dropped: times(n, () => ({ part: "point" as const, reason: "bad-citation" as const })),
});

const screen = (d: PackData) =>
  renderToStaticMarkup(createElement(PackBody, { title: "Report Analyst, Imaginary Harbour Ltd", data: d, label: words.PACK_LABEL, gapNone: words.PACK_GAP_NONE }))
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
const file = (d: PackData) => packAsText("Report Analyst, Imaginary Harbour Ltd", d, words.PACK_LABEL, words.PACK_GAP_NONE).split("\n");

describe("CR-35 every sentence with a count reads right for 1 and for 2", () => {
  it("CL1: the sentences themselves", () => {
    expect(said(1)).toEqual(ONE);
    expect(said(2)).toEqual(TWO);
  });
  it("CL2: on the screen", () => {
    for (const sentence of ONE) expect(screen(data(1))).toContain(sentence);
    for (const sentence of TWO) expect(screen(data(2))).toContain(sentence);
  });
  it("CL3: in the downloaded file, each on its own line", () => {
    for (const sentence of ONE) expect(file(data(1))).toContain(sentence);
    for (const sentence of TWO) expect(file(data(2))).toContain(sentence);
  });
});

describe("CR-35 the other words", () => {
  it("CL4: the pack that fails in code says it could not be made", () => {
    expect(words.PACK_FAILED).toBe("The interview pack could not be made.");
  });
  it("CL5: README.md's demo line says the results were prepared in advance, and is otherwise as it was", () => {
    expect(readFileSync("README.md", "utf8").split("\n")).toContain(
      "- **Demo with invented data; its results were prepared in advance, no AI is used there, and nothing you do there is sent:** https://career-copilot-theta-seven.vercel.app/demo",
    );
  });
});
