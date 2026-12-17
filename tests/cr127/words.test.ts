import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import SiteFooter from "@/app/SiteFooter";
import Hero from "@/app/v2/Hero";
import * as accessMessages from "@/lib/ai/accessMessages";
import { FOOTER_BUILDING } from "@/lib/shell/footer";
import { ACCESS_CONTACT_ADDRESS, ACCESS_CONTACT_HREF } from "@/lib/shell/feedback";
import { DEMO2_ACCESS } from "@/lib/v2/demo/wording";
import { LIVE_HERO_CODES } from "@/lib/v2/live/wording";

// CR-127 (UX-1, docs/rounds/CR-127.md). The sentences are the round's own, letter for letter, approved by the reviewer (an AI), at the owner's request, 17 Dec 2026. Chinmay's CV is no longer named as the place
// of the code anywhere in the product; the code is asked for at the address, which is a mailto link.
const CODE = "Needs an access code. Ask for one at contact@chinmaykashyap.com.";
const HERO_NOTE = "The demo needs no code. Checking your own CV needs an access code. Ask for one at contact@chinmaykashyap.com.";

const asked = vi.hoisted(() => ({ source: "ad" as string }));
vi.mock("@/app/accessFetch", () => ({
  getAccessUi: () => ({ source: asked.source, message: null }),
  readAccessCode: () => null,
  subscribeAccess: () => () => {},
  submitTypedCode: () => false,
  forgetTypedCode: () => {},
}));

const plain = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&#x27;/g, "'");
const count = (text: string, part: string) => text.split(part).length - 1;
const walk = (dir: string, out: string[] = []): string[] => {
  for (const name of readdirSync(dir)) {
    if (["node_modules", ".next", ".git"].includes(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
};
const links = (html: string) => [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]);

describe("CR-127: the access-code wording", () => {
  it("W1: the code sentence is the same wherever the site says where the code is (the code box, the demo)", () => {
    expect(accessMessages.ACCESS_NOTE).toBe(CODE);
    expect(DEMO2_ACCESS).toBe(CODE);
  });
  it("W2: the hero's note is the round's own words", () => {
    expect(LIVE_HERO_CODES).toBe(HERO_NOTE);
  });
  it("W3: no word of the product says the code is on Chinmay's CV: code, README, stored words, docs of the front page", () => {
    const files = [...walk("app"), ...walk("lib"), ...walk("e2e"), "README.md", "docs/HANDOFF.md"].filter((f) => /\.(tsx?|json|md|txt|css)$/.test(f) && !/\.(test|e2e)\.tsx?$/.test(f) && f !== "e2e/v2live.e2e.ts");
    const found = files.filter((f) => /(on|is on|from) Chinmay(['’]|&apos;|&#x27;)s CV|Chinmay(['’]|&apos;|&#x27;)s CV/i.test(readFileSync(f, "utf8")));
    expect(found).toEqual([]);
  });
  it("W4: 'CV' is in no access-code text: every word of lib/ai/accessMessages.ts, the demo's access sentence, and each of the five code boxes", async () => {
    const texts = (Object.values(accessMessages) as unknown[]).filter((v): v is string => typeof v === "string");
    expect(texts.length).toBeGreaterThan(8);
    for (const t of [...texts, DEMO2_ACCESS]) expect(t, t).not.toMatch(/\bCV\b/i);
    const { default: AccessBox } = await import("@/app/AccessBox");
    for (const source of ["cv", "ad", "check", "bullets", "pack"] as const) {
      asked.source = source;
      const text = plain(renderToStaticMarkup(createElement(AccessBox, { source })));
      expect(text, source).not.toMatch(/\bChinmay\b/);
      expect(text, source).toContain(CODE);
    }
  });
  it("W5: each code box shows the sentence once, with the address as the one mailto link; the other words are the old ones", async () => {
    const { default: AccessBox } = await import("@/app/AccessBox");
    for (const source of ["cv", "ad", "check", "bullets", "pack"] as const) {
      asked.source = source;
      const html = renderToStaticMarkup(createElement(AccessBox, { source }));
      expect(count(plain(html), CODE), source).toBe(1);
      expect(links(html), source).toEqual([[ACCESS_CONTACT_HREF, ACCESS_CONTACT_ADDRESS]]);
    }
  });
});

describe("CR-127: the hero", () => {
  const html = renderToStaticMarkup(createElement(Hero, { onCheck: () => {} }));
  it("H1: both buttons are in ONE row, the note is under the row, and nothing stands under a single button", () => {
    expect(count(html, 'class="v2-hero-actions')).toBe(1);
    const row = html.slice(html.indexOf('class="v2-hero-actions'), html.indexOf('class="v2-hero-notes'));
    expect([...row.matchAll(/btn-hero/g)]).toHaveLength(2);
    expect(row).not.toMatch(/<p\b/); // no caption inside the row
    expect(html.indexOf('class="v2-hero-notes')).toBeGreaterThan(html.indexOf('class="v2-hero-actions'));
  });
  it("H2: the note is the hero note once, with the address as one mailto link; the old sentence is gone", () => {
    const text = plain(html);
    expect(count(text, HERO_NOTE)).toBe(1);
    expect(links(html.slice(html.indexOf('class="v2-hero-notes')))).toEqual([[ACCESS_CONTACT_HREF, ACCESS_CONTACT_ADDRESS]]);
    expect(text).not.toContain("Check my fit reads your own CV");
    expect(text).not.toMatch(/Chinmay/);
  });
  it("H3: 'Still being built' is once under the hero note and once in the footer, and the sentence is typed in one file only", () => {
    expect(count(plain(html), FOOTER_BUILDING)).toBe(1);
    expect(plain(html).indexOf(FOOTER_BUILDING)).toBeGreaterThan(plain(html).indexOf(HERO_NOTE));
    expect(count(plain(renderToStaticMarkup(createElement(SiteFooter))), FOOTER_BUILDING)).toBe(1);
    const typed = [...walk("app"), ...walk("lib")].filter((f) => /\.tsx?$/.test(f) && readFileSync(f, "utf8").includes("Still being built"));
    expect(typed).toEqual([join("lib", "shell", "footer.ts")]);
  });
});

describe("CR-127: the record of sentences", () => {
  it("R1: the two sentences are APPROVED rows, and nothing waits on the list of words to approve", () => {
    const record = readFileSync("docs/v2/DRAFT-SENTENCES.md", "utf8").split("\n");
    const APPROVED = "APPROVED by the reviewer (an AI), at the owner's request, 17 Dec 2026";
    for (const words of [CODE, HERO_NOTE]) {
      const row = record.find((l) => l.includes(`| ${words} |`)) ?? "";
      expect(row, words).not.toBe("");
      expect(row.endsWith(`| ${APPROVED} |`), words).toBe(true);
    }
    const waiting = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8").split("\n").filter((l) => /^\| L\d+ \|/.test(l));
    expect(waiting).toEqual([]);
  });
});
