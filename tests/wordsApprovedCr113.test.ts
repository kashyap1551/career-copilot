import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// CR-113: the reviewer (an AI) approved words at the owner's request on 16 Dec 2026: L47 to L52, H18, I21 to I24, A64 (S131 to S133 are the same sentences as L51, L52, A64). I25 (the new interview
// instruction, hash d748a5f7ec) is NOT approved. Written BEFORE the lists changed. The record must say "reviewer (an AI), at the owner's request", never the owner's own approval.
const read = (f: string) => readFileSync(f, "utf8");
const rows = (f: string) =>
  read(f)
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .map((l) => l.slice(1, -1).split("|").map((c) => c.trim()));
const PHRASE = "approved by the reviewer (an AI), at the owner's request, 16 Dec 2026";

describe("CR-113: the approvals of 16 Dec 2026 are on record, in the reviewer's name", () => {
  it("W1: L47 to L52 are APPROVED rows of the record, off the list, and none of them says the owner approved", () => {
    const record = rows("docs/v2/DRAFT-SENTENCES.md").filter((c) => /^L(4[7-9]|5[0-2])$/.test(c[0]));
    expect(record.map((c) => c[0]).sort()).toEqual(["L47", "L48", "L49", "L50", "L51", "L52"]);
    for (const c of record) {
      expect(c.at(-1), c[0]).toMatch(/^APPROVED 2026-12-16, reviewer \(an AI\), at the owner's request$/);
    }
    const list = read("docs/WORDS-TO-APPROVE.md");
    expect(list).not.toMatch(/^\| L(4[7-9]|5[0-2]) \|/m);
    expect(list).toContain(PHRASE);
  });
  it("W2: A64 and S131 to S133 are approved in the reviewer's name; H18 and I21 to I24 too", () => {
    expect(read("docs/ats/WORDS-TO-APPROVE.md")).toContain(PHRASE);
    expect(read("docs/ats/WORDS-TO-APPROVE.md").split("\n")[2]).not.toMatch(/A64 is DRAFT/);
    expect(read("docs/SWITCH-ON-WORDS.md")).toContain(PHRASE);
    expect(read("docs/interview/WORDS-TO-APPROVE.md")).toContain(PHRASE);
    expect(read("docs/market/WORDS-TO-APPROVE.md")).toContain(PHRASE);
    for (const line of read("docs/SWITCH-ON-WORDS.md").split("\n").filter((l) => /^\| S13[1-3] \|/.test(l))) expect(line).not.toMatch(/DRAFT/);
    const row = (file: string, no: string) => read(file).split("\n").find((l) => l.startsWith(`| ${no} |`))!;
    const tags: [string, string][] = [["I21", "Strength"], ["I22", "Partly"], ["I23", "Gap"], ["I24", "From your CV"]];
    for (const [no, words] of tags) expect(row("docs/interview/WORDS-TO-APPROVE.md", `${no} | ${words}`), no).toMatch(/approved 2026-12-16/);
    expect(row("docs/market/WORDS-TO-APPROVE.md", "H18")).toMatch(/approved 2026-12-16/);
    expect(row("docs/ats/WORDS-TO-APPROVE.md", "A64")).toMatch(/approved 2026-12-16/);
  });
  it("W3: I25 (the interview instruction, hash d748a5f7ec) and S130 stay DRAFT, waiting for the blind ratings of the CR-105b and CR-110 runs", () => {
    const i25 = read("docs/interview/WORDS-TO-APPROVE.md").split("\n").find((l) => l.startsWith("| I25 |"))!;
    expect(i25).toMatch(/DRAFT/);
    expect(i25).toMatch(/not approved/i);
    const s130 = read("docs/SWITCH-ON-WORDS.md").split("\n").find((l) => l.startsWith("**S130."))!;
    expect(s130).toMatch(/DRAFT/);
    expect(s130).toMatch(/NOT approved/);
    expect(read("docs/interview/WORDS-TO-APPROVE.md")).toMatch(/0 hints that claim more than the CV/);
  });
  it("W4: the code's own comments no longer call an approved sentence DRAFT", () => {
    const live = read("lib/v2/live/wording.ts").split("\n");
    for (const needle of ["LIVE_SHOW_FULL_LINE", "CR-106: the sentence under the counts", "CR-108 (F1)", "CR-108 (F5)"]) {
      const line = live.find((l) => l.includes(needle))!;
      expect(line, needle).toBeTruthy();
      expect(line, needle).not.toMatch(/\bDRAFT\b(?!-)/);
    }
    expect(read("lib/v2/market/wording.ts").split("\n").find((l) => l.includes("MARKET_FROM_CV"))).not.toMatch(/\bDRAFT\b(?!-)/);
    expect(read("lib/v2/interview/wording.ts").split("\n").find((l) => l.includes("CR-107: the tag under a question"))).not.toMatch(/\bDRAFT\b(?!-)/);
  });
});

describe("CR-113: the README says what is live", () => {
  const readme = read("README.md");
  it("R1: the diagram's intro is the owner's sentence, word for word", () => {
    expect(readme).toContain(
      "Blue boxes are the AI's steps. Green boxes are checks and counts by plain code. The Market view is switched off.\n",
    );
    expect(readme).not.toContain("Advice for the gaps, interview prep and the CV file check are switched off");
  });
  it("R2: no box and no bullet says that advice or interview prep is switched off; the Market view still is", () => {
    for (const line of readme.split("\n")) {
      if (/switched off/i.test(line)) expect(line, line).not.toMatch(/advice|interview prep/i);
    }
    expect(readme).toMatch(/Market view[^\n]*not shipped/);
    expect(readme).toMatch(/\*\*Advice for the gaps\*\*[^\n]*\blive\b/i);
    expect(readme).toMatch(/\*\*Interview prep\*\*[^\n]*\blive\b/i);
  });
  it("R3: the README still says the newer interview instruction is DRAFT, and stays within 120 lines", () => {
    expect(readme).toMatch(/newer instruction[^.]*DRAFT[^.]*not approved/);
    expect(readme.split("\n").length - 1).toBeLessThanOrEqual(120);
  });
});
