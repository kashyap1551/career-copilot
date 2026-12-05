import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PackBody from "@/app/PackBody";
import { PackButton, PackNotice, PackPanel, PackProvider } from "@/app/PackView";
import { packAsText, packFileName, type PackData } from "@/app/packText";
import { profileReport } from "@/app/fitReport";
import ReportShell from "@/app/ReportShell";
import { skills } from "@/fixtures/skills";
import type { PackBuild } from "@/lib/engine/packInput";
import { CLAIM_C19 } from "@/lib/privacy/messages";
import { BUNDLE_BUTTON, SEE_FULL_REPORT } from "@/lib/shell/launchWording";
import * as words from "@/lib/shell/packWording";
import { job, person, UNLISTED } from "./support/evidenceFixtures";
import { answer, L3, point, question, REQUEST } from "./support/packWorld";

// CR-32: the pack drawn without a browser, the downloaded text, and the buttons. Expectations by hand.

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const DATA: PackData = {
  request: REQUEST,
  leftOut: { requirements: 2, lines: 1 },
  pack: answer({
    questions: [question("How do you write SQL queries?")],
    gaps: [{ requirement: 2, advice: "Say that your CV does not show Power BI yet.", line: null, quote: null }],
    ask: ["What does a week look like?"],
    whyMe: [point("You wrote SQL queries.", 3, L3)],
  }),
  dropped: [{ part: "point", reason: "bad-citation" }, { part: "ask", reason: "new-name" }, { part: "point", reason: "bad-citation" }],
};
const body = (data: PackData = DATA) => renderToStaticMarkup(createElement(PackBody, { title: "Report Analyst, Imaginary Harbour Ltd", data, label: words.PACK_LABEL, gapNone: words.PACK_GAP_NONE }));

describe("CR-32 the pack on screen", () => {
  it("PV1: the title, the label, the question with its point beside the quoted CV line", () => {
    const t = text(body());
    expect(t).toContain(`${words.PACK_TITLE} ${words.PACK_LABEL} ${words.PACK_QUESTIONS} How do you write SQL queries? Speak about the weekly report. CV line 3: "Wrote SQL queries"`);
  });
  it("PV2: each must-have that is missing or partly met, in the ad's words, with its advice or the plain line", () => {
    expect(text(body())).toContain(`${words.PACK_GAPS} “You know Power BI.” Say that your CV does not show Power BI yet. “You present figures.” ${words.PACK_GAP_NONE}`);
    const none = body({ ...DATA, request: { ...REQUEST, requirements: [REQUEST.requirements[0]] }, pack: answer() });
    expect(text(none)).toContain(`${words.PACK_GAPS} ${words.PACK_NO_GAPS}`);
  });
  it("PV3: the employer questions and 'why me' with its line; a short section says how many passed", () => {
    const t = text(body());
    expect(t).toContain(`${words.PACK_ASK} What does a week look like? ${words.packFewAsk(1)} ${words.PACK_WHY} You wrote SQL queries. CV line 3: "${L3}" ${words.packFewWhy(1)}`);
    expect(t).toContain(words.packFewQuestions(1));
    expect(text(body({ ...DATA, pack: answer() }))).toContain(`${words.PACK_QUESTIONS} ${words.PACK_SECTION_EMPTY}`);
  });
  it("PV4: what a cap left out and what the checks dropped are said, with the reasons counted", () => {
    expect(text(body())).toContain(
      "2 requirements of the ad were left out: one pack takes at most 12. 1 line of your CV was left out: one pack takes at most 30. 3 items were dropped by the checks: 2: the quoted words are not on the cited CV line 1: a name that is in neither your CV lines nor the ad",
    );
    expect(text(body({ ...DATA, dropped: [], leftOut: { requirements: 0, lines: 0 } }))).not.toMatch(/dropped|left out/);
  });
  it("PV5: one button, the download; no form and no field", () => {
    const html = body();
    expect([...html.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1])).toEqual([words.PACK_DOWNLOAD]);
    expect(html).not.toMatch(/<form|<input|<textarea/);
  });
});

describe("CR-32 the file", () => {
  it("PV6: the whole text, by hand", () => {
    expect(packAsText("Report Analyst, Imaginary Harbour Ltd", DATA, words.PACK_LABEL, words.PACK_GAP_NONE)).toBe(
      [
        "Interview pack: Report Analyst, Imaginary Harbour Ltd",
        words.PACK_LABEL,
        "",
        words.PACK_QUESTIONS,
        "1. How do you write SQL queries?",
        "   - Speak about the weekly report.",
        '     CV line 3: "Wrote SQL queries"',
        words.packFewQuestions(1),
        "",
        words.PACK_GAPS,
        "- You know Power BI.",
        "  Say that your CV does not show Power BI yet.",
        "- You present figures.",
        `  ${words.PACK_GAP_NONE}`,
        "",
        words.PACK_ASK,
        "- What does a week look like?",
        words.packFewAsk(1),
        "",
        words.PACK_WHY,
        "- You wrote SQL queries.",
        `  CV line 3: "${L3}"`,
        words.packFewWhy(1),
        "",
        words.packLeftOutRequirements(2),
        words.packLeftOutLines(1),
        words.packDroppedHead(3),
        "- 2: the quoted words are not on the cited CV line",
        "- 1: a name that is in neither your CV lines nor the ad",
        "",
      ].join("\n"),
    );
  });
  it("PV7: the file's name is made of the ad's title, in plain letters", () => {
    expect(packFileName("Report Analyst, Data/BI (m/w/d)")).toBe("interview-pack-report-analyst-data-bi-m-w-d.txt");
    expect(packFileName("Bürokraft für Maßnahmen")).toBe("interview-pack-burokraft-fur-massnahmen.txt");
    expect(packFileName("  ")).toBe("interview-pack.txt");
    expect(packFileName("x".repeat(200)).length).toBeLessThanOrEqual(80);
  });
});

describe("CR-32 the buttons on the short report", () => {
  const ready: PackBuild = { kind: "ready", request: REQUEST, leftOut: { requirements: 0, lines: 0 } };
  const inProvider = (input: PackBuild, ...children: React.ReactNode[]) =>
    renderToStaticMarkup(createElement(PackProvider, { input, title: "T", resetKey: "0" } as unknown as Parameters<typeof PackProvider>[0], ...children));

  it("PV8: the notice is the short line, the full claim under Details and the privacy link in a new tab", () => {
    const html = inProvider(ready, createElement(PackNotice));
    expect(text(html)).toBe(`${words.PACK_SHORT} Details ${CLAIM_C19.replace(/'/g, "'")} Open the privacy page in a new tab`);
    expect(html).toMatch(/<a [^>]*target="_blank"[^>]*>/);
    expect(html).toContain('href="/privacy"');
  });
  it("PV9: the button is a main button and says it is closed; the panel is empty before a press", () => {
    const html = inProvider(ready, createElement(PackButton, { place: "summary" }), createElement(PackPanel));
    expect(html).toMatch(new RegExp(`<button class="btn btn-primary" aria-expanded="false" aria-controls="[^"]+">${words.PACK_BUTTON}</button>`));
    expect(text(html)).toBe(words.PACK_BUTTON);
  });
  it("PV10: with nothing to make a pack from there is no button, no notice and no panel", () => {
    expect(inProvider({ kind: "nothing" }, createElement(PackNotice), createElement(PackButton, { place: "report" }), createElement(PackPanel))).toBe("");
  });
  it("PV11: on the short report: the card, the notice, 'See full report' and the pack button as the two main buttons, then the quieter bundle button, then the pack", () => {
    const report = profileReport(job(), person(), skills, UNLISTED);
    const html = renderToStaticMarkup(
      createElement(ReportShell, { title: "T", report, source: "cv", resetOn: report, notice: createElement("p", null, "NOTICE"), main: createElement("button", { className: "btn btn-primary" }, "PACK"), panel: createElement("p", null, "PANEL") } as unknown as Parameters<typeof ReportShell>[0], createElement("p", null, "FULL")),
    );
    expect(html).toMatch(new RegExp(`<button class="btn btn-primary"[^>]*>${SEE_FULL_REPORT}</button><button class="btn btn-primary">PACK</button>`));
    expect(html).toMatch(new RegExp(`<button class="btn btn-secondary[^"]*"[^>]*>${BUNDLE_BUTTON}</button>`));
    const t = text(html);
    const order = ["In short", "NOTICE", SEE_FULL_REPORT, "PACK", BUNDLE_BUTTON, "PANEL"].map((w) => t.indexOf(w));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order.every((i) => i >= 0)).toBe(true);
  });
  it("PV12: the page and the full report both have the button; the full report's stands below the CV bullets", () => {
    const page = readFileSync("app/page.tsx", "utf8");
    expect(page).toContain('<PackButton place="summary" />');
    expect(page.indexOf('<PackButton place="report" />')).toBeGreaterThan(page.indexOf("<BulletsView"));
    expect(page.indexOf('<PackButton place="report" />')).toBeLessThan(page.indexOf("What the AI read</h2>"));
  });
});
