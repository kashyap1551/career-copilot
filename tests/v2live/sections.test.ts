import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SiteSections from "@/app/v2/SiteSections";
import { EXAMPLE } from "@/fixtures/example-row";
import { exampleRow } from "@/lib/v2/live/example";
import { contrast } from "@/scripts/contrast";
import { words } from "./pageText";

// CR-67 B: the three sections below the tool on "/". Written BEFORE they were built. Every expected word and value is WRITTEN BY HAND from the round (docs/rounds/CR-67.md): none is read from the code.
//  - "Proof, not a score": one example row, marked as an example, built by code from an invented fixture (fixtures/example-row.ts);
//  - "Your CV stays yours": only sentences the owner already approved, checked word for word against the two records of approval in docs/v2/;
//  - the last "Check my fit".

const draw = () => createElement(SiteSections, { onCheck: () => {} });
const html = () => renderToStaticMarkup(draw()).replaceAll("&#x27;", "'");
// one section's words, a line for each piece (no section holds another)
const section = (name: "proof" | "privacy" | "last"): string[] => {
  const found = new RegExp(`<section[^>]*data-section="${name}"[\\s\\S]*?</section>`).exec(html());
  expect(found, `the section "${name}"`).not.toBeNull();
  return words(createElement("div", { dangerouslySetInnerHTML: { __html: found![0] } })).trim().split("\n");
};

const MARK = "Example: the job line and the CV line are made up.";

describe("CR-67 B1: 'Proof, not a score', an example row that is plainly an example", () => {
  it("S1: the three sections, in this order", () => {
    expect([...html().matchAll(/data-section="([a-z]+)"/g)].map((m) => m[1])).toEqual(["proof", "privacy", "last"]);
  });
  it("S2: the heading, the approved line, the mark, then the row with its CV line", () => {
    expect(section("proof")).toEqual([
      "Proof, not a score",
      "The CV lines shown with a match are your own, word for word.",
      MARK,
      "Must-have",
      "Met",
      "Weekly reporting in SQL",
      "Your CV lines",
      "L2:",
      "Wrote the weekly sales report for three shops in SQL",
    ]);
  });
  it("S3: the mark stands in the same card as the row, as its caption", () => {
    expect(html()).toMatch(new RegExp(`<figure[^>]*><figcaption[^>]*>${MARK}</figcaption><ul[^>]*><li class="live-row" data-status="met"`));
  });
  it("S4: the row is the code's answer to the fixture: met, with the cited line, and no reason (no AI wrote one)", () => {
    expect(exampleRow()).toMatchObject({ status: "met", reason: "", reasonBy: null, lines: [{ id: "L2", text: "Wrote the weekly sales report for three shops in SQL" }], hints: [] });
  });
  it("S5: the same code refuses an example whose line does not hold the quote, so the page cannot show a met without proof", () => {
    const wrong = { ...EXAMPLE, answer: { results: [{ ...EXAMPLE.answer.results[0], lines: ["L1"] }] } };
    expect(exampleRow(wrong)).toMatchObject({ status: "unconfirmed", lines: [] });
  });
  it("S6: no word of the fixture is typed into the page's files", () => {
    const files = ["app/v2/SiteSections.tsx", "app/v2/V2Live.tsx", "lib/v2/live/example.ts"].map((f) => readFileSync(f, "utf8"));
    for (const file of files) for (const text of ["Weekly reporting in SQL", "three shops", "made-up bakery"]) expect(file.includes(text), text).toBe(false);
  });
});

// The approved sentences: every table row of the two records whose LAST column says APPROVED and a date. GO-LIVE-WORDING.md: the sentence is the first column. DRAFT-SENTENCES.md: the privacy rows P and J,
// where it is the second.
const rows = (file: string) =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .map((l) => l.slice(1, -1).split("|").map((c) => c.trim()))
    .filter((c) => /^APPROVED(:| \d{4}-\d{2}-\d{2})/.test(c.at(-1)!));
const APPROVED = new Set([
  ...rows("docs/v2/GO-LIVE-WORDING.md").map((c) => c[0]),
  ...rows("docs/v2/DRAFT-SENTENCES.md").filter((c) => /^[PJ]\d+[a-d]?$/.test(c[0])).map((c) => c[1]),
]);

describe("CR-67 B2: 'Your CV stays yours', approved sentences only", () => {
  it("S7: the approved list is read: it holds sentences from both records and not a DRAFT one", () => {
    expect(APPROVED.size).toBeGreaterThan(60);
    expect(APPROVED.has("The file is read on your device. Your CV is not sent until you press “Check my fit”.")).toBe(true);
    expect(APPROVED.has("Our server code keeps nothing from a check: no database, no file, no cache. The result is shown on the screen and is not saved.")).toBe(true);
    expect(APPROVED.has("The file is read on your device. Nothing is sent until you press “Check my fit”.")).toBe(false); // the sentence that was replaced
  });
  it("S8: under the heading, every sentence is on the approved list, word for word", () => {
    const [heading, ...sentences] = section("privacy");
    expect(heading).toBe("Your CV stays yours");
    expect(sentences.length).toBeGreaterThan(0);
    expect(sentences.filter((s) => !APPROVED.has(s)), "not on the approved list").toEqual([]);
  });
  it("S9: they say the file is read on the device, where the text goes, Zero Data Retention, and that this site stores nothing", () => {
    expect(section("privacy").slice(1)).toEqual([
      "The file is read on your device. Your CV is not sent until you press “Check my fit”.",
      "When you press “Check my fit”, your CV lines and the job ad are sent to OpenRouter and on to the company that runs the AI model. Each request asks for no data collection and for Zero Data Retention. Nothing is stored on this site's server.",
      // CR-69 B1: the approved P2 sentence, and the way to the privacy page
      "Before that, an automatic check takes email addresses, most phone numbers and some web links out of your CV lines. It can miss some formats, and it does not remove your name or address. Our server checks the lines again and refuses them if it still finds one. The job ad is not cleaned: an email address or phone number in it is sent as it is.",
      "Open the privacy page in a new tab",
    ]);
  });
  it("S9b: CR-69: the link leads to /privacy, in a new tab, so a CV already pasted is not lost; P2 and the link's words are both on the approved list", () => {
    expect(html()).toMatch(/<a[^>]*target="_blank"[^>]*href="\/privacy"[^>]*>Open the privacy page in a new tab<\/a>|<a[^>]*href="\/privacy"[^>]*target="_blank"[^>]*>Open the privacy page in a new tab<\/a>/);
    expect(APPROVED.has("Before that, an automatic check takes email addresses, most phone numbers and some web links out of your CV lines. It can miss some formats, and it does not remove your name or address. Our server checks the lines again and refuses them if it still finds one. The job ad is not cleaned: an email address or phone number in it is sent as it is.")).toBe(true);
    expect(APPROVED.has("Open the privacy page in a new tab")).toBe(true);
  });
});

describe("CR-67 B3: the last 'Check my fit'", () => {
  it("S10: a heading and one button", () => {
    expect(section("last")).toEqual(["Check your fit before you apply", "Check my fit"]);
    expect(html()).toMatch(/<button type="button"[^>]*>Check my fit<\/button>/);
  });
});

// CR-67 C: contrast. The sections are the dark website (docs/design/new-direction/DEPTH.md), the same in light and in dark, so every mode must give the same colours. A see-through colour is laid over its
// ground by hand, as in tests/depthContrast.test.ts. The grounds: the night itself, and the night under one glow at its middle.
const css = readFileSync("app/globals.css", "utf8");
const parse = (v: string) => {
  const hex = /^#([0-9a-f]{6})$/i.exec(v.trim());
  if (hex) return { rgb: [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)), a: 1 };
  const rgb = /^rgb\((\d+) (\d+) (\d+)(?: \/ ([0-9.]+))?\)$/.exec(v.trim());
  if (!rgb) throw new Error(`not a colour this test reads: "${v}"`);
  return { rgb: [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])], a: rgb[4] === undefined ? 1 : Number(rgb[4]) };
};
const over = (top: string, under: string): string => {
  const t = parse(top);
  const u = parse(under);
  return `#${t.rgb.map((x, i) => Math.round(x * t.a + u.rgb[i] * (1 - t.a)).toString(16).padStart(2, "0")).join("")}`;
};
const vars = (body: string): Record<string, string> => Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*((?:#[0-9a-fA-F]{6}|rgb\([^)]*\)))\s*;/g)].map((m) => [m[1], m[2]]));
const light = vars([...css.matchAll(/^:root \{([^}]*)\}/gm)].map((m) => m[1]).join("\n"));
const MODES = [
  ["light", light],
  ["dark", { ...light, ...vars(/^:root\[data-theme="dark"\] \{([^}]*)\}/m.exec(css)![1]) }],
  ["dark by the system", { ...light, ...vars(/:root:not\(\[data-theme="light"\]\) \{([^}]*)\}/.exec(css)![1]) }],
] as const;
const at = (fg: string, bg: string, min: number, what: string) => expect(contrast(over(fg, bg), bg), `${what}: ${over(fg, bg)} on ${bg}`).toBeGreaterThanOrEqual(min);

describe("CR-67 C: contrast on the new cards, light and dark", () => {
  it("S11: the card's heading and words, the mark, and the row's words and status pill, 4.5 to 1", () => {
    for (const [mode, t] of MODES) {
      for (const ground of [t["site-ground"], over(t["site-glow"], t["site-ground"])]) {
        const card = over(t["site-glass"], ground);
        const row = over(t["site-row"], card);
        for (const ink of ["site-ink", "site-muted", "site-title-end"]) at(t[ink], card, 4.5, `${mode} ${ink} on a card`);
        for (const ink of ["site-ink", "site-muted"]) at(t[ink], row, 4.5, `${mode} ${ink} on the row`);
        at(t["site-met"], over(t["site-met-soft"], row), 4.5, `${mode} the word "Met"`);
        at(t["site-accent"], ground, 3, `${mode} the focus ring`);
      }
    }
  });
  it("S12: the footer under the sections: its link and words on the night", () => {
    for (const [mode, t] of MODES) for (const ink of ["site-muted", "site-accent"]) at(t[ink], t["site-ground"], 4.5, `${mode} ${ink} in the footer`);
  });
  it("S13: the page is drawn with those colours, and the cards do not blur (two glass layers at most on a screen)", () => {
    expect(css).toMatch(/\.v2-night \{[^}]*background: var\(--site-ground\)/);
    expect(css).toMatch(/\.v2-glass-card \{[^}]*background: var\(--site-glass\)/);
    expect(css).not.toMatch(/\.v2-glass-card[^{]*\{[^}]*backdrop-filter/);
    for (const [name, value] of [["surface", "site-row"], ["ink", "site-ink"], ["muted", "site-muted"], ["ink-secondary", "site-muted"], ["success", "site-met"], ["success-soft", "site-met-soft"]]) {
      expect(css, name).toMatch(new RegExp(`\\.v2-night \\{[^}]*--${name}: var\\(--${value}\\)`));
    }
  });
});
