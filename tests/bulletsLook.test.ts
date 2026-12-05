import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import BulletsView, { BulletsBody } from "@/app/BulletsView";
import type { BulletsPhase } from "@/app/bullets";
import type { Job } from "@/lib/engine/types";
import { BULLETS_TITLE, REPORT_COPIED } from "@/lib/saved/messages";

// CR-12 B3: the bullets block in the ST-8 look, with the card, buttons and disclosure pattern of the roadmap report (app/RoadmapReportView.tsx). Written BEFORE
// the restyle. The words are guarded elsewhere (tests/bulletsView.test.ts, unchanged); this file reads only classes and attributes. Invented text only.
//
// HAND-WORKED EXPECTATIONS
//  LK1  closed: one button, "btn btn-primary" (it sends text to the AI: the ST-7a rule), aria-expanded="false".
//  LK2  waiting: one button, "btn btn-primary", disabled.
//  LK3  shown: the first button is "btn btn-secondary", aria-expanded="true", and its aria-controls is the id of the card; the card is a section with the
//       class "card" and the title as its name; the title is a heading of level 2 with "section-title"; the second button (copy) is "btn btn-secondary".
//  LK4  the status line is always there in the shown state (one role="status"), empty before a copy, and holds "Copied." after one.
//  LK5  a failure is drawn like the page's other errors ("callout callout-error"); the tick message like the CV box's ("error-text").
//  LK6  the view has no colour class of its own (no "zinc-", no "dark:"): light and dark come from the shared tokens.
//  LK7  the block (also its one-line states) has the class "bullets-block", which on a wide screen gets the width of the "What the AI read" card.

const body = (phase: BulletsPhase, copyStatus: "idle" | "copied" | "failed" = "idle") =>
  renderToStaticMarkup(createElement(BulletsBody, { phase, copyStatus, onPress: () => {}, onHide: () => {}, onCopy: () => {} }));
const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? "";
const tags = (html: string, name: string): string[] => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "g"))].map((m) => String(m[0]));
const SHOWN: BulletsPhase = { kind: "shown", bullets: [{ pair: 1, line: 4, text: "Kept the books", source: "from your CV line 4" }], dropped: 0 };

describe("CR-12 B3: the look of the bullets block", () => {
  it("LK1: closed: a primary button that says it is not open", () => {
    const buttons = tags(body({ kind: "idle" }), "button");
    expect(buttons).toHaveLength(1);
    expect(attr(buttons[0], "class")).toBe("btn btn-primary");
    expect(attr(buttons[0], "aria-expanded")).toBe("false");
  });

  it("LK2: waiting: the same button, disabled", () => {
    const buttons = tags(body({ kind: "waiting" }), "button");
    expect(buttons).toHaveLength(1);
    expect(attr(buttons[0], "class")).toBe("btn btn-primary");
    expect(buttons[0]).toContain('disabled=""');
  });

  it("LK3: shown: a quiet Hide button above a card with a heading", () => {
    const html = body(SHOWN);
    const [hide, copy] = tags(html, "button");
    expect(attr(hide, "class")).toBe("btn btn-secondary");
    expect(attr(hide, "aria-expanded")).toBe("true");
    const card = tags(html, "section").find((s) => attr(s, "aria-label") === BULLETS_TITLE)!;
    expect(attr(card, "class")!.split(" ")).toContain("card");
    expect(attr(card, "id")).toBeTruthy();
    expect(attr(hide, "aria-controls")).toBe(attr(card, "id"));
    expect(html.indexOf(hide)).toBeLessThan(html.indexOf(card));
    const heading = tags(html, "p").find((p) => attr(p, "role") === "heading")!;
    expect([attr(heading, "aria-level"), attr(heading, "class")]).toEqual(["2", "section-title"]);
    expect(attr(copy, "class")).toBe("btn btn-secondary");
  });

  it("LK4: the status line is there before the copy, empty, and says it after", () => {
    const status = (html: string) => [...html.matchAll(/<div[^>]*role="status"[^>]*>([\s\S]*?)<\/div>/g)].map((m) => m[1]);
    expect(status(body(SHOWN))).toEqual([""]);
    const after = status(body(SHOWN, "copied"));
    expect(after).toHaveLength(1);
    expect(after[0]).toContain(REPORT_COPIED);
  });

  it("LK5: a failure and the tick message look like the page's other ones", () => {
    const failed = tags(body({ kind: "failed", line: "x" }), "p")[0];
    expect(attr(failed, "class")!.split(" ")).toEqual(expect.arrayContaining(["callout", "callout-error"]));
    const tick = tags(body({ kind: "tick" }), "p")[0];
    expect(attr(tick, "class")!.split(" ")).toContain("error-text");
  });

  it("LK6: no colour of its own", () => {
    const src = readFileSync("app/BulletsView.tsx", "utf8");
    expect(src).not.toContain("zinc-");
    expect(src).not.toContain("dark:");
  });

  it("LK7: the block has its own class, with the width of the card under it on a wide screen", () => {
    expect(body({ kind: "idle" })).toMatch(/^<div class="bullets-block[ "]/);
    expect(body(SHOWN)).toMatch(/^<div class="bullets-block[ "]/);
    const nothing = renderToStaticMarkup(createElement(BulletsView, { job: { title: "T", requirements: [], constraints: { languages: [], location: null, remote: null, minYears: null, startDate: null, otherConditions: [] } } as unknown as Job, built: null }));
    expect(nothing).toContain("bullets-block");
    expect(readFileSync("app/globals.css", "utf8")).toMatch(/\.read-card,\s*\.report-full > \.bullets-block \{/); // CR-31: the full report has its own box
  });
});
