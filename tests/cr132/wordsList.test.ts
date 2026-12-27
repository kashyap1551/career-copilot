// CR-132 and CR-133: the guard of tests/wordsToApprove.test.ts, for the night's own list: every sentence of the night's word files is on docs/WORDS-TO-APPROVE-1227.md word for word, nothing else is,
// and every N-number marked DRAFT in the record is there. Sentences made from a word or a number: one example each, typed by hand.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as R from "@/lib/v2/ats/repairWording";
import * as DH from "@/lib/v2/demo/helpWording";
import * as F from "@/lib/v2/live/frontWording";
import * as N from "@/lib/v2/live/nextStepWording";
import * as H from "@/lib/v2/live/resultHelpWording";
import * as RN from "@/lib/v2/live/rowNoteWording";

const rows = (file: string) =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter((l) => /^\| N\d+ \|/.test(l))
    .map((l) => l.slice(1, -1).split("|").map((c) => c.trim()));

const strings = (value: unknown): string[] =>
  typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];

const made = [
  ...(["apply", "ask", "sharpen", "state", "missing", "none"] as const).map((kind) => N.NEXT_STEP[kind]("…")),
  N.JUNIOR_YEARS(5),
  H.CV_CHECKED("cv.pdf", "Jane Sample"),
  H.CV_CHECKED(null, "Jane Sample"),
  R.COMPARED("cv.pdf"),
  R.BETTER("Reading order"),
  R.WORSE("Fonts"),
  R.LEFT("Links"),
  RN.YEARS_SHORT("5 years of experience"), // CR-137
];
const inCode = new Set([...[R, DH, F, N, H, RN].flatMap((m) => strings(Object.values(m))), ...made]);

describe("CR-132: the night's words and their list", () => {
  const list = rows("docs/WORDS-TO-APPROVE-1227.md");
  it("WL1: word for word, both ways", () => {
    const listed = new Set(list.map((c) => c[1]));
    expect([...inCode].filter((s) => !listed.has(s))).toEqual([]);
    expect([...listed].filter((s) => !inCode.has(s))).toEqual([]);
    expect(list.filter((c) => !c[2])).toEqual([]);
  });
  it("WL2: the record marks the same numbers DRAFT", () => {
    const draft = rows("docs/v2/DRAFT-SENTENCES.md").filter((c) => c.at(-1) === "DRAFT").map((c) => c[0]);
    expect(draft).toHaveLength(40); // 36, and N37 to N40 of CR-137
    expect([...new Set(list.map((c) => c[0]))]).toEqual(draft);
  });
});
