import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import DemoSplit from "@/app/v2/DemoSplit";
import ResultView from "@/app/v2/ResultView";
import { DEMO_CV_LINES } from "@/lib/demo/data";
import type { AtsReport } from "@/lib/v2/ats/types";
import demoAts from "@/lib/v2/demo/atsReport.json";
import { buildDemoChecks } from "@/lib/v2/demo/results";
import { typoReport } from "../../e2e/v2liveMaterial";

// CR-83: the screens a DRAFT sentence shows on, drawn by the app's own components from invented data (the demo's ten checks, a made-up check with two misspellings and one must-have that could not be judged). Each
// screen is the list of its text, in the order a visitor reads it, so the sheet can show the sentence before and after a DRAFT sentence. No AI, no network, nothing is read from a file of the owner.

export type Screen = { group: string; visible: string[]; aloud: string[] };

const ENTITIES: Record<string, string> = { "&#x27;": "'", "&quot;": '"', "&lt;": "<", "&gt;": ">", "&amp;": "&" };

/** The text of a drawn component, one entry for each piece of text; what is only read aloud (labels, picture descriptions, titles) apart. */
export function linesOf(markup: string): { visible: string[]; aloud: string[] } {
  const clean = markup.replaceAll("<!-- -->", "");
  const aloud = [...clean.matchAll(/\b(?:aria-label|alt|title)="([^"]*)"/g)].map((m) => m[1]);
  const visible = clean
    .replace(/<[^>]+>/g, "\n")
    .replace(/&#x27;|&quot;|&lt;|&gt;|&amp;/g, (e) => ENTITIES[e])
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !/^L\d+:$/.test(line)); // "L3:" is the number of a CV line, not words
  return { visible, aloud: aloud.map((line) => line.replace(/&#x27;|&quot;|&lt;|&gt;|&amp;/g, (e) => ENTITIES[e])) };
}

export async function screens(): Promise<Screen[]> {
  // CR-120: the demo also draws the CV file check, and, for an ad that has them, advice and questions: the sheet draws the first ad with empty ones, so that the words around them are on the screen
  const checks = await buildDemoChecks();
  const empty = { title: checks[0].title ?? "", plan: { items: [], rejected: 0 }, prep: { items: [], asked: 0, dropped: 0, rejected: 0 } };
  const demo = linesOf(renderToStaticMarkup(createElement(DemoSplit, { checks, cv: DEMO_CV_LINES, ats: demoAts as AtsReport, after: checks.map((_, i) => (i === 0 ? empty : null)) })));
  // a result with two possible typos and one must-have that could not be judged, so that the notes that show only then are drawn
  const base = await typoReport();
  const rows = base.rows.map((r) => (r.status === "met" && r.lines.length > 0 ? { ...r, typo: r.typo ?? "Exel" } : r));
  if (rows.filter((r) => r.typo !== undefined).length < 2) throw new Error("the sample result for the sheet needs two rows with a misspelling");
  const sample = { ...base, rows, verdict: { ...base.verdict, mustJudged: base.verdict.mustJudged - 1 } };
  const result = linesOf(renderToStaticMarkup(createElement(ResultView, { report: sample, onAgain: () => {} })));
  return [
    { group: "The demo", ...demo },
    { group: "A result", ...result },
  ];
}
