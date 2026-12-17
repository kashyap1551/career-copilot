import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import SiteFooter from "@/app/SiteFooter";
import Hero from "@/app/v2/Hero";

// CR-123 (docs/rounds/CR-123.md, bars S1 to S4). The three sentences are the round's own, letter for letter, approved by the reviewer (an AI), at the owner's request, 17 Dec 2026.
const BUILDING = "Still being built: this is an early version, and more features are on the way.";
const TWO_BUTTONS = "The demo needs no code. Checking your own CV needs an access code. Ask for one at contact@chinmaykashyap.com."; // CR-127: reworded (L63)
const CODE_NOTE = "Needs an access code. Ask for one at contact@chinmaykashyap.com."; // CR-127: reworded (L62)

const asked = vi.hoisted(() => ({ source: "cv" as string }));
vi.mock("@/app/accessFetch", () => ({
  getAccessUi: () => ({ source: asked.source, message: null }), // a "no" from the server for this source: the box is drawn
  readAccessCode: () => null,
  subscribeAccess: () => () => {},
  submitTypedCode: () => false,
  forgetTypedCode: () => {},
}));

const count = (text: string, part: string) => text.split(part).length - 1;
const plain = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&#x27;/g, "'");

describe("CR-123 the three sentences", () => {
  it("S1: the footer holds the 'Still being built' sentence once, after the two parts it had, and adds no link", () => {
    const html = renderToStaticMarkup(createElement(SiteFooter));
    const text = plain(html);
    expect(count(text, BUILDING)).toBe(1);
    expect(text.indexOf(BUILDING)).toBeGreaterThan(text.indexOf("About this project"));
    expect(html.match(/<a\b/g)).toHaveLength(2);
    expect(html.match(/<footer\b/g)).toHaveLength(1);
  });

  it("S2: the hero holds, after its two buttons, the demo-and-code line and then the 'Still being built' sentence, each once", () => {
    const html = renderToStaticMarkup(createElement(Hero, { onCheck: () => {} }));
    const text = plain(html);
    const after = text.slice(text.indexOf("Try the demo"));
    expect(count(text, TWO_BUTTONS)).toBe(1);
    expect(count(text, BUILDING)).toBe(1);
    expect(after.indexOf(TWO_BUTTONS)).toBeGreaterThan(-1);
    expect(after.indexOf(BUILDING)).toBeGreaterThan(after.indexOf(TWO_BUTTONS));
    // under the buttons, not above them
    expect(html.indexOf("The demo needs no code.")).toBeGreaterThan(html.indexOf('class="v2-hero-actions'));
  });

  it("S3: the only access-code field of app/ is the one in app/AccessBox.tsx, and each of its five sources shows the sentence once, exactly", async () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.tsx?$/.test(name)) files.push(path);
      }
    };
    walk("app");
    const withPassword = files.filter((f) => /type="password"/.test(readFileSync(f, "utf8")));
    expect(withPassword).toEqual([join("app", "AccessBox.tsx")]);
    const { default: AccessBox } = await import("@/app/AccessBox");
    for (const source of ["cv", "ad", "check", "bullets", "pack"] as const) {
      asked.source = source;
      const html = renderToStaticMarkup(createElement(AccessBox, { source }));
      expect(html, source).toContain('type="password"');
      expect(count(plain(html), CODE_NOTE), source).toBe(1);
    }
    const { ACCESS_NOTE } = await import("@/lib/ai/accessMessages");
    expect(ACCESS_NOTE).toBe(CODE_NOTE);
  });

  it("S4: the three sentences are APPROVED rows in the record of sentences, and nothing waits on the list of words to approve", () => {
    const record = readFileSync("docs/v2/DRAFT-SENTENCES.md", "utf8").split("\n");
    const APPROVED = "APPROVED by the reviewer (an AI), at the owner's request, 17 Dec 2026";
    for (const [no, words] of [["L59", BUILDING], ["L60", "Try the demo needs no code. Check my fit reads your own CV and job ad, and needs the access code."], ["L61", "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com."]]) {
      const row = record.find((l) => l.startsWith(`| ${no} |`)) ?? "";
      expect(row, no).toContain(`| ${words} |`);
      expect(row.endsWith(`| ${APPROVED} |`), no).toBe(true);
    }
    const waiting = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8").split("\n").filter((l) => /^\| L\d+ \|/.test(l));
    expect(waiting).toEqual([]);
  });
});
