// CR-132 (part 5), written before the changes to app/v2/ResultView.tsx. Findings F2, F5, F10, F29, F41, F47 (docs/rounds/CR-129-issues.md).
// WORKED BY HAND from tests/v2live/standIns.ts, report A (liveReport): must-haves R1 met, R2 missing (a language), R3 partly, R5 met. So: the step of the day is "ask" about R2
// (a missing language comes first); the "met" tile jumps to R1, "partly" to R3, "missing" to R2.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ResultView from "@/app/v2/ResultView";
import * as H from "@/lib/v2/live/resultHelpWording";
import { NEXT_STEP, NEXT_TITLE } from "@/lib/v2/live/nextStepWording";
import type { LiveReport } from "@/lib/v2/live/pipeline";
import { MIN_JUDGED, THRESHOLD } from "@/lib/v2/verdict";
import { liveReport } from "../../e2e/v2liveMaterial";
import { words } from "../v2live/pageText";

const html = (report: LiveReport, cv?: { file: string | null; first: string }) => renderToStaticMarkup(createElement(ResultView, { report, onAgain: () => {}, cv }));
const text = (report: LiveReport, cv?: { file: string | null; first: string }) => words(createElement(ResultView, { report, onAgain: () => {}, cv })).replace(/\n/g, " ");

describe("CR-132: what the result now says", () => {
  it("RS1: the step of the day is about the missing language, in the ad's own words", async () => {
    const report = await liveReport();
    const r2 = report.rows.find((r) => r.id === "R2")!;
    expect(text(report)).toContain(NEXT_TITLE);
    expect(text(report)).toContain(NEXT_STEP.ask(r2.quote).replace(/“|”/g, (q) => q));
  });
  it("RS2: each count tile jumps to the first must-have it counts, and every row can be jumped to", async () => {
    const page = html(await liveReport());
    for (const [card, id] of [["met", "R1"], ["partly", "R3"], ["missing", "R2"]]) {
      expect(page, card).toMatch(new RegExp(`<button[^>]*data-card="${card}"[^>]*data-to="req-${id}"`)); // a button, not a link: the data-flow inventory counts every link
      expect(page).toContain(`id="req-${id}"`);
    }
  });
  it("RS3: a count of nothing cannot be pressed", async () => {
    const a = await liveReport();
    const report = { ...a, rows: a.rows.map((r) => (r.id === "R3" ? { ...r, status: "met" as const } : r)), verdict: { ...a.verdict, mustMet: 3, mustPartly: 0 } };
    expect(html(report)).not.toMatch(/<button[^>]*data-card="partly"/);
  });
  it("RS4: must-haves stand first, then nice to have, then tasks, each in the ad's order", async () => {
    const a = await liveReport();
    const [first, ...rest] = a.rows;
    const task = { ...first, id: "R90", group: "task" as const, quote: "invented task" };
    const nice = { ...first, id: "R91", group: "nice" as const, quote: "invented plus" };
    const order = [...html({ ...a, rows: [task, nice, first, ...rest] }).matchAll(/id="req-(R\d+)"/g)].map((m) => m[1]);
    expect(order.slice(-2)).toEqual(["R91", "R90"]);
    expect(order[0]).toBe("R1");
  });
  it("RS5: the result says which CV it is: the file and how it begins", async () => {
    const report = await liveReport();
    expect(text(report, { file: "client-two.docx", first: "Client Two" })).toContain("CV checked: client-two.docx, which begins “Client Two”.");
    expect(text(report, { file: null, first: "Client Two" })).toContain("CV checked: the text that begins “Client Two”.");
    expect(text(report, { file: null, first: "x".repeat(80) })).toContain(`“${"x".repeat(60)}…”`);
    expect(text(report)).not.toContain("CV checked");
  });
  it("RS6: the words are explained, with the thresholds the code really uses", async () => {
    expect([THRESHOLD.strong, THRESHOLD.good, THRESHOLD.stretch, MIN_JUDGED]).toEqual([(17 / 20) * 100, (13 / 20) * 100, (8 / 20) * 100, 3]);
    const page = text(await liveReport());
    for (const line of [H.WORDS_TITLE, ...H.WORDS_LINES]) expect(page).toContain(line);
    expect(H.WORDS_LINES.join(" ")).toContain("17 in 20");
    expect(H.WORDS_LINES.join(" ")).toContain("13 in 20");
    expect(H.WORDS_LINES.join(" ")).toContain("8 in 20");
  });
});
