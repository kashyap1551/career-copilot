import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

// CR-77: the README as the owner asked for it: proper, updated, not too in-depth, written like a person. Written BEFORE the README changed. The style, by hand from docs/rounds/CR-77.md:
//   at most 120 lines (about one and a half screens); the name; one plain sentence; the links; ONE picture (a still under 300 KB, with alt text); How it works; What I'm proud of; Built with; Run it locally (3 or 4 commands in one code block);
//   Status and limits; a footer line. No marketing words, no emoji headings, no badges, no table of contents. Every link resolves. What was cut lives in docs/HOW-IT-WORKS.md.
// Two old tests keep their owner-approved sentences in place (the Live line, the demo line, "The business side"), so those stay and are part of the order below.
// SHOWCASE-1 (the owner's round and yes, 2026-12-14): a "What is new in this version" section after the first picture, and exactly TWO pictures, the showcase ones, each under 1 MB (they are PNGs at twice the screen's size).
// The reviewer's round of 2026-12-14: a third picture, the framed mockup, first (a JPEG the reviewer placed there, under 200 KB).

const readme = readFileSync("README.md", "utf8");
const lines = readme.split("\n");
const headings = lines.filter((l) => l.startsWith("## "));
const OWN = ["https://career-copilot-theta-seven.vercel.app", "https://github.com/kashyap1551/career-copilot", "https://github.com/affaan-m/ECC", "http://localhost:3000"];

describe("CR-77: the README's style", () => {
  it("RS1: 40 to 120 lines (the round: about one and a half screens, 120 at most)", () => {
    expect(lines.length - (readme.endsWith("\n") ? 1 : 0)).toBeLessThanOrEqual(120);
    expect(lines.length).toBeGreaterThanOrEqual(40); // the round says "roughly 60 to 110"; the hard limit is 120. Lines of a README are long, so 49 of them are one and a half screens
  });
  it("RS2: it opens with the name, and ends with the owner's footer line", () => {
    expect(lines[0]).toBe("# Career Co-pilot");
    expect(lines.filter((l) => l.trim() !== "").at(-1)).toBe("Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.");
  });
  it("RS3: the sections, in the order of the style (the business side stays, for its own test)", () => {
    expect(headings).toEqual(["## What is new in this version", "## How it works", "## What I'm proud of", "## Built with", "## Run it locally", "## Status and limits", "## The business side"]);
  });
  it("RS4: every link resolves: a relative one to a file that exists, an absolute one to one of ours", () => {
    const targets = [...readme.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).concat([...readme.matchAll(/(?<![(\w])https?:\/\/[^\s)`]+/g)].map((m) => m[0].replace(/[.,;:]+$/, "")));
    expect(targets.length).toBeGreaterThan(5);
    for (const t of targets) {
      if (/^https?:/.test(t)) expect(OWN.some((own) => t === own || t === `${own}.git` || t.startsWith(`${own}/`) || t.startsWith(`${own}:`)), t).toBe(true);
      else expect(existsSync(join(dirname("README.md"), t.split("#")[0])), t).toBe(true);
    }
    for (const live of ["https://career-copilot-theta-seven.vercel.app", "https://career-copilot-theta-seven.vercel.app/demo", "https://career-copilot-theta-seven.vercel.app/plans"]) expect(readme, live).toContain(live);
  });
  it("RS5: exactly the mockup and the two showcase pictures, with alt text, that exist and are stills under 1 MB (the mockup under 200 KB)", () => {
    const pictures = [...readme.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)];
    expect(pictures.map((m) => m[2])).toEqual(["docs/pictures/showcase/mockup.jpg", "docs/pictures/showcase/desktop-hero.png", "docs/pictures/showcase/desktop-new.png"]);
    expect(statSync("docs/pictures/showcase/mockup.jpg").size).toBeLessThan(200 * 1024);
    expect(readme).not.toMatch(/<img\b/i);
    for (const [, alt, path] of pictures) {
      expect(alt.trim().length).toBeGreaterThan(20);
      expect(existsSync(path)).toBe(true);
      expect(statSync(path).size).toBeLessThan(1024 * 1024);
    }
  });
  it("RS6: the tone: no marketing words, no emoji, no badges, no table of contents, no list of files", () => {
    expect(readme).not.toMatch(/revolutionary|seamless|powerful|cutting[- ]edge|game[- ]chang|blazing|supercharge|unlock/i);
    expect(readme.replace(/[©®™]/g, "")).not.toMatch(/\p{Extended_Pictographic}/u); // © is a letter of the credit, not an emoji
    expect(readme).not.toMatch(/shields\.io|badge\.svg|table of contents/i);
    expect(lines.filter((l) => /^\s*[-*] `[\w./-]+\.(ts|tsx|md)`/.test(l))).toEqual([]);
  });
  it("RS7: Run it locally is one code block of 3 or 4 commands, and holds no key", () => {
    const part = readme.slice(readme.indexOf("## Run it locally"));
    const block = part.split("```")[1].split("\n").slice(1).filter((l) => l.trim() !== "");
    expect(block.length).toBeGreaterThanOrEqual(3);
    expect(block.length).toBeLessThanOrEqual(4);
    expect(readme).not.toMatch(/gsk_|sk-or-|sk-[A-Za-z0-9]{10}|(KEY|CODE)=\S{8}/);
  });
  it("RS8: what was cut lives in docs/HOW-IT-WORKS.md, and the README links it", () => {
    expect(readme).toContain("(docs/HOW-IT-WORKS.md)");
    const doc = readFileSync("docs/HOW-IT-WORKS.md", "utf8");
    for (const heading of ["## What you get", "## How the AI is used, and how it is checked", "## Privacy", "## Checked on the live site, and what it costs", "## Tests", "## Docs", "## Credits"]) expect(doc, heading).toContain(heading);
    expect(doc).toContain("2 of 4 must-haves met"); // the picture of the result is there, with its words
  });
  it("RS9: the sentences the owner approved stay, word for word", () => {
    expect(lines).toContain("- **Live:** https://career-copilot-theta-seven.vercel.app (reading your own text needs an access code)");
    expect(lines).toContain("- **Demo with invented data; its results were prepared in advance, no AI is used there, and nothing you do there is sent:** https://career-copilot-theta-seven.vercel.app/demo");
  });
});
