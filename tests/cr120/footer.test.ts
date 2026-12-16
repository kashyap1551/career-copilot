import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SiteFooter from "@/app/SiteFooter";
import { DEMO2_ACCESS } from "@/lib/v2/demo/wording";

// CR-120 part 3 (docs/rounds/CR-120.md, bars F1 to F3). The words and the address are the round's own, letter for letter.
const ABOUT = "https://chinmaykashyap.com/work/career-copilot";

describe("CR-120 the footer and the demo's access sentence", () => {
  const html = renderToStaticMarkup(createElement(SiteFooter));
  const text = html.replace(/<[^>]*>/g, "");

  it("F1a: the footer says 'Built by Chinmay Kashyap · About this project', and 'About this project' links to the page of the project", () => {
    expect(text).toContain("Built by Chinmay Kashyap · About this project");
    const anchors = [...html.matchAll(/<a\b[^>]*>([^<]*)<\/a>/g)];
    const about = anchors.filter((m) => m[1] === "About this project");
    expect(about).toHaveLength(1);
    expect(about[0][0]).toContain(`href="${ABOUT}"`);
  });
  it("F1b: the feedback link is still there, with the same address and words, and the footer is one footer with exactly two links and nothing that runs", () => {
    expect(html.match(/<footer\b/g)).toHaveLength(1);
    expect(html.match(/<a\b/g)).toHaveLength(2);
    expect(html).toContain('href="mailto:chinmay@chinmaykashyap.com?subject=Career%20Co-pilot%20feedback"');
    expect(text).toContain("Send feedback");
    for (const w of ["<script", "<img", "<form", "<iframe", "target="]) expect(html.includes(w), w).toBe(false);
  });
  it("F1c: the about link carries no referrer or opener to the other site", () => {
    expect(html).toMatch(/href="https:\/\/chinmaykashyap\.com\/work\/career-copilot"[^>]*rel="noopener noreferrer"|rel="noopener noreferrer"[^>]*href="https:\/\/chinmaykashyap\.com\/work\/career-copilot"/);
  });
  it("F2: the demo's access sentence is the round's own words, and the old sentence is nowhere in the code", () => {
    expect(DEMO2_ACCESS).toBe("Reading your own text needs the access code. It is on Chinmay's CV, or ask at contact@chinmaykashyap.com.");
    expect(readFileSync("lib/v2/demo/wording.ts", "utf8")).not.toContain("given on request");
  });
  it("F3: the two sentences are listed APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026; the line about the label is DRAFT", () => {
    const list = readFileSync("docs/v2/DRAFT-SENTENCES.md", "utf8");
    const row = (id: string) => list.split("\n").find((l) => l.startsWith(`| ${id} |`)) ?? "";
    const ids = [...list.matchAll(/^\| (L\d+) \|.*Built by Chinmay Kashyap/gm)].map((m) => m[1]);
    expect(ids).toHaveLength(1);
    expect(row(ids[0])).toContain("APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026");
    const access = [...list.matchAll(/^\| (L\d+) \|.*needs the access code\. It is on Chinmay's CV/gm)].map((m) => m[1]);
    expect(access).toHaveLength(1);
    expect(row(access[0])).toContain("APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026");
    // CR-121: L55 (reworded) and L56 to L58 are approved by the reviewer (an AI), at the owner's request, 16 Dec 2026
    const why = [...list.matchAll(/^\| (L\d+) \| By the count this would be Stretch, but a must-have language is missing, so it is Long shot\./gm)].map((m) => m[1]);
    expect(why).toEqual(["L55"]);
    for (const id of ["L55", "L56", "L57", "L58"]) {
      expect(row(id)).toContain("APPROVED by the reviewer (an AI), at the owner's request, 16 Dec 2026");
      expect(row(id)).not.toMatch(/\| DRAFT \|$/);
    }
  });
});
