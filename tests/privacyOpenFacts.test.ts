import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Fact } from "@/lib/privacy/facts";
import { HEADING_NOT_CONFIRMED, HEADING_PROCESSORS, NOT_CONFIRMED_POINTER } from "@/lib/privacy/messages";

// CR-16: the "Not confirmed yet" section of /privacy and the line that points to it are shown only while at least one fact is open. The page is
// rendered to markup here, with invented facts in place of lib/privacy/facts.ts, and once with the real ones. Written BEFORE the page was changed.
//
// HAND-WORKED EXPECTATIONS
//  O1  one confirmed and one open invented fact: eight <h2>, the last is HEADING_NOT_CONFIRMED; the open fact's sentence is a list item, shown once;
//      NOT_CONFIRMED_POINTER is shown once, under HEADING_PROCESSORS (before the next heading); the confirmed fact is shown.
//  O2  one confirmed invented fact, none open: seven <h2>, none is HEADING_NOT_CONFIRMED; no pointer, no list, and the words "Not confirmed yet" are
//      nowhere on the page; the confirmed fact is shown.
//  O3  the real facts (since CR-16 none is open): as O2, seven headings, no pointer, no list.
//
// COUNTS: this file has 3 tests (O1, O2, O3).

const CONFIRMED_FACT: Fact = { id: "X1", status: "confirmed", kind: "observed", words: "An invented confirmed fact.", source: "an invented source", date: "2026-01-01" };
const OPEN_FACT: Fact = { id: "X2", status: "not-confirmed", words: "Not confirmed yet: an invented open point.", source: "", date: "" };

async function pageWith(facts: Fact[] | null): Promise<{ html: string; headings: string[] }> {
  vi.resetModules();
  if (facts) vi.doMock("@/lib/privacy/facts", () => ({ FACTS: facts, COOKIE_FACT_IDS: [] }));
  const { default: PrivacyPage } = await import("@/app/privacy/page");
  const html = renderToStaticMarkup(createElement(PrivacyPage))
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
  return { html, headings: [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((m) => m[1]) };
}
const times = (html: string, text: string) => html.split(text).length - 1;

afterEach(() => {
  vi.doUnmock("@/lib/privacy/facts");
  vi.resetModules();
});

describe("the open facts on /privacy (CR-16)", () => {
  it("O1: with an open fact, the section and the line pointing to it are shown, each once", async () => {
    const { html, headings } = await pageWith([CONFIRMED_FACT, OPEN_FACT]);
    expect(headings.length).toBe(8);
    expect(headings.at(-1)).toBe(HEADING_NOT_CONFIRMED);
    expect(html).toContain(`<li>${OPEN_FACT.words}</li>`);
    expect(times(html, OPEN_FACT.words)).toBe(1);
    expect(times(html, NOT_CONFIRMED_POINTER)).toBe(1);
    const processors = html.slice(html.indexOf(`>${HEADING_PROCESSORS}</h2>`));
    expect(processors.slice(0, processors.indexOf("</section>"))).toContain(NOT_CONFIRMED_POINTER);
    expect(html).toContain(CONFIRMED_FACT.words);
  });

  it("O2: with no open fact, there is no empty section and no line pointing to it", async () => {
    const { html, headings } = await pageWith([CONFIRMED_FACT]);
    expect(headings.length).toBe(7);
    expect(headings).not.toContain(HEADING_NOT_CONFIRMED);
    expect(html).not.toContain(NOT_CONFIRMED_POINTER);
    expect(html).not.toContain(HEADING_NOT_CONFIRMED);
    expect(html).not.toContain("<ul");
    expect(html).toContain(CONFIRMED_FACT.words);
  });

  it("O3: the page with the real facts has neither, because none is open", async () => {
    const { html, headings } = await pageWith(null);
    expect(headings.length).toBe(7);
    expect(headings).not.toContain(HEADING_NOT_CONFIRMED);
    expect(html).not.toContain(NOT_CONFIRMED_POINTER);
    expect(html).not.toContain("<ul");
  });
});
