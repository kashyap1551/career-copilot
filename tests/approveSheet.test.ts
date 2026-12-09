import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildSheet, draftRows, questionsOf } from "../scripts/approveSheet";

// CR-83: `npm run approve-sheet` writes private/approve.html, one file with every DRAFT row of docs/WORDS-TO-APPROVE.md where it shows, for the owner to approve or change. Written BEFORE the code. Hand work:
//  - a made-up word list below: a table with four rows, two of them with the same number (like L32), and one row that is approved on record; two bullets under "Also waiting: longer texts". The DRAFT rows are
//    numbers 7 (one sentence), 8 (two sentences, as L32 has three), and 9 (a bullet with a quoted sentence); number 10 is a bullet with no quote (its words are the bullet's own).
//  - the copied line is the owner's example from the round: "CAREER approved: 1-40, 42. Change: 41 "new words"." and each answer to a question follows as "Q1: ...".

const LIST = [
  "# Words to approve",
  "",
  "| No | Words, exactly | Where it shows |",
  "|---|---|---|",
  "| L7 | Pick a job ad. | `/demo`, the three steps |",
  "| L8 | See where you stand. | `/demo`, the three steps |",
  "| L8 | Read the proof under each requirement. | `/demo`, the three steps |",
  "| L6 | An approved sentence that is not waiting. | `/demo`, somewhere |",
  "",
  "## Also waiting: longer texts",
  "",
  '- **L9**, at the top of [CASE-STUDY.md](CASE-STUDY.md): "This tells the story of version 1."',
  "- **L10**, the new words of [README.md](../README.md), word for word in [rounds/CR-77-report.md](rounds/CR-77-report.md).",
].join("\n");
const APPROVED = ["An approved sentence that is not waiting."];

describe("CR-83: the rows", () => {
  it("AS1: a row is DRAFT unless its words are approved on record; rows of one number stand together; the bullets are rows too", () => {
    const rows = draftRows(LIST, APPROVED);
    expect(rows.map((r) => [r.n, r.sentences])).toEqual([
      [7, ["Pick a job ad."]],
      [8, ["See where you stand.", "Read the proof under each requirement."]],
      [9, ["This tells the story of version 1."]],
      [10, ["the new words of README.md, word for word in rounds/CR-77-report.md."]],
    ]);
    expect(rows.map((r) => r.no)).toEqual(["L7", "L8", "L9", "L10"]);
  });
  it("AS2: the questions are the numbered lines of the top block of the case study file, each with what it changes", () => {
    const top = ["# Case study", "", "> **For the owner only.**", ">", "> 1. Has anyone outside tried it? (yes / no) Changes: the first line.", "> 2. Is it fine to say so? (yes / no) Changes: one sentence, and another.", "", "## The problem", "1. Not a question."].join("\n");
    expect(questionsOf(top)).toEqual([
      { n: 1, text: "Has anyone outside tried it? (yes / no)", changes: "the first line." },
      { n: 2, text: "Is it fine to say so? (yes / no)", changes: "one sentence, and another." },
    ]);
    expect(questionsOf("")).toEqual([]);
  });
});

describe("CR-83: the sheet", () => {
  const sentencesOf = (html: string) => [...html.matchAll(/<p class="sentence">([^<]*)<\/p>/g)].map((m) => m[1]);
  it("AS3: every DRAFT sentence stands once, and no approved sentence stands as one; context is greyed", async () => {
    const { html } = await buildSheet(LIST, { approved: APPROVED, questions: "" });
    expect(sentencesOf(html)).toEqual(["Pick a job ad.", "See where you stand.", "Read the proof under each requirement.", "This tells the story of version 1.", "the new words of README.md, word for word in rounds/CR-77-report.md."]);
    expect(html).not.toContain("An approved sentence that is not waiting.");
    expect(html.match(/data-row="/g)).toHaveLength(4); // L8 is one row with two sentences
    expect(html).toContain('class="ctx"');
  });
  it("AS4: the real list: every DRAFT row of docs/WORDS-TO-APPROVE.md once, counted here by a different rule", async () => {
    const list = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8");
    const tableRows = list.split("\n").filter((l) => /^\| L\d+ \|/.test(l)).length;
    const bullets = list.split("\n").filter((l) => /^- \*\*L\d+\*\*/.test(l)).length;
    const numbers = new Set([...list.matchAll(/^(?:\| |- \*\*)L(\d+)\b/gm)].map((m) => m[1]));
    const { html } = await buildSheet(list, { questions: "" });
    expect(sentencesOf(html)).toHaveLength(tableRows + bullets);
    expect(new Set(sentencesOf(html)).size, "no sentence twice").toBe(tableRows + bullets);
    expect([...html.matchAll(/data-row="(\d+)"/g)].map((m) => m[1]).sort()).toEqual([...numbers].sort());
    // the sentences that stand in the sheet are none of the approved ones on record
    const record = readFileSync("docs/v2/DRAFT-SENTENCES.md", "utf8").split("\n").filter((l) => l.startsWith("|") && /\| (APPROVED[^|]*|existing[^|]*)\|$/.test(l));
    const approved = new Set(record.map((l) => l.split("|")[2].trim()).filter(Boolean));
    expect(sentencesOf(html).filter((s) => approved.has(s.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#39;", "'")))).toEqual([]);
  });
  it("AS5: where a sentence shows, the sentence before and after it stand beside it (by hand, from the order of the demo's own page)", async () => {
    // CR-84: the owner approved these rows, so the real list is empty now; the list as it stood on 2026-12-09, before he approved it, is kept as a file
    const list = readFileSync("tests/support/words-to-approve-before-cr84.md", "utf8");
    const { items } = await buildSheet(list, { approved: [], questions: "" }); // none of it is approved on record then
    const of = (no: string) => items.find((i) => i.no === no)!;
    expect(of("L29")).toMatchObject({ group: "The demo", before: "", after: "These results were prepared in advance and are part of this page. No AI is used here. Code checked every proof line and counted each verdict." });
    expect(of("L30")).toMatchObject({ before: "Ten job ads, already checked", after: "Pick a job ad." });
    expect(of("L32")).toMatchObject({ sentences: ["Pick a job ad.", "See where you stand.", "Read the proof under each requirement."], before: expect.stringContaining("These results were prepared"), after: "The invented CV, line by line" });
    expect(of("L45")).toMatchObject({ group: "A result" });
    expect(of("L45").before).toMatch(/Checked against your CV, line by line\.$/);
    expect(of("L40").group).toBe("When a check fails");
    expect(of("L27").group).toBe("Longer texts");
    // no row is lost to a group that has no name
    expect(items.filter((i) => !i.group)).toEqual([]);
  });
  it("AS6: the questions come last, each with a small box for the answer", async () => {
    const top = "> 1. Has anyone outside tried it? (yes / no) Changes: the first line.\n> 2. Is it fine? (yes / no) Changes: a sentence.";
    const { html } = await buildSheet(LIST, { approved: APPROVED, questions: top });
    expect(html.lastIndexOf('data-group="Questions"')).toBeGreaterThan(html.lastIndexOf('data-row="10"'));
    expect(html.match(/data-q="/g)).toHaveLength(2);
    expect(html).toContain("Has anyone outside tried it? (yes / no)");
    expect(html).toContain("Changes: the first line.");
  });
  it("AS7: it asks for nothing outside itself, remembers ticks in local storage, and works light and dark", async () => {
    const { html } = await buildSheet(LIST, { approved: APPROVED, questions: "" });
    expect(html).not.toMatch(/https?:|\/\/[a-z]/i);
    expect(html).not.toMatch(/<link\b|<img\b|@import|url\(| src=| href=/i);
    expect(html.match(/<script/g)).toHaveLength(1);
    expect(html).toContain("localStorage");
    expect(html).toContain("color-scheme");
    expect(html).toContain("prefers-color-scheme:dark");
    expect(html).toContain('id="reset"');
    expect(html).toContain("Start over");
    expect(html).toContain("Copy for the reviewer");
    expect(html).toContain("#out[hidden]{display:none}"); // the box for the copied line stays shut until there is a line
    expect(html).not.toContain("`"); // no markdown in what the owner reads
    expect(html).toMatch(/<p class="where">No\. 9 \(L9\)\. At the top of CASE-STUDY\.md\./); // a "where" starts with a capital
    expect(html).toContain("Approve all 2 on this page"); // the made-up list's two demo rows (7 and 8) stand on one screen, the demo's
  });
});

// the plain JavaScript the page runs, loaded as it is
const client = readFileSync("scripts/approveSheet/client.js", "utf8");
const { copyText, hash, ranges, restore } = new Function(`${client}\nreturn { copyText, hash, ranges, restore };`)() as {
  copyText: (state: Record<string, { s: string; t?: string }>, answers?: Record<string, string>) => { text: string; missing: number[] };
  hash: (text: string) => string;
  ranges: (numbers: number[]) => string;
  restore: (saved: unknown, rows: { n: number; h: string }[]) => { state: Record<string, { s: string; t?: string }>; dropped: number };
};

describe("CR-83: the line for the reviewer", () => {
  it("AS8: the owner's example, word for word: 1 to 40 and 42 approved, 41 changed", () => {
    const state: Record<string, { s: string; t?: string }> = {};
    for (let n = 1; n <= 40; n++) state[n] = { s: "a" };
    state[42] = { s: "a" };
    state[41] = { s: "c", t: "new words" };
    expect(copyText(state).text).toBe('CAREER approved: 1-40, 42. Change: 41 "new words".');
  });
  it("AS9: numbers that follow each other run together, others stand apart", () => {
    expect(ranges([29, 30, 31, 32, 38, 40, 41, 43])).toBe("29-32, 38, 40-41, 43");
    expect(ranges([5])).toBe("5");
  });
  it("AS10: the answers to the questions follow, as Q1: ..., and stand alone when nothing is ticked", () => {
    expect(copyText({ 29: { s: "a" }, 30: { s: "a" }, 32: { s: "a" } }, { 1: "yes", 3: "no, only friends" }).text).toBe("CAREER approved: 29-30, 32. Q1: yes. Q3: no, only friends.");
    expect(copyText({}, { 2: "a few words" }).text).toBe("CAREER Q2: a few words.");
    expect(copyText({}, {}).text).toBe("");
    expect(copyText({}, { 1: "   " }).text).toBe(""); // an empty answer is no answer
  });
  it("AS11: new words are one line, trimmed, in quotes (a quote inside is escaped); a change with no words gives no line and names its number", () => {
    expect(copyText({ 33: { s: "c", t: '  two\n lines "quoted"  ' } }).text).toBe('CAREER Change: 33 "two lines \\"quoted\\"".');
    expect(copyText({ 33: { s: "c", t: "" }, 34: { s: "a" } })).toEqual({ text: "", missing: [33] });
  });
  it("AS12: a tick is kept only for a sentence that is still the same; the others are let go and counted", () => {
    const rows = [{ n: 29, h: hash("Ten job ads, already checked") }, { n: 30, h: hash("These results were prepared") }];
    const saved = { 29: { s: "a", h: hash("Ten job ads, already checked") }, 30: { s: "c", t: "mine", h: hash("An older sentence") }, 99: { s: "a", h: "x" } };
    expect(restore(saved, rows)).toEqual({ state: { 29: { s: "a" } }, dropped: 2 });
    expect(restore(null, rows)).toEqual({ state: {}, dropped: 0 });
    expect(restore([], rows)).toEqual({ state: {}, dropped: 0 });
  });
});
