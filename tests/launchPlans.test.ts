import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PlansPage from "@/app/plans/page";

// CR-31 D: the plans page. Planned prices; nothing is for sale. A static page: no field, no form, no request.

const html = renderToStaticMarkup(createElement(PlansPage));
const items = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'"));
const headings = (level: number) => [...html.matchAll(new RegExp(`<h${level}[^>]*>([\\s\\S]*?)</h${level}>`, "g"))].map((m) => m[1]);

describe("CR-31 /plans", () => {
  it("PL1: the title, then the owner's line that nothing is for sale", () => {
    expect(headings(1)).toEqual(["Plans"]);
    expect(html).toContain("Planned prices. Nothing is for sale; this page shows how the product could earn money.");
    expect(html.indexOf("Nothing is for sale")).toBeLessThan(html.indexOf("<h2"));
  });

  it("PL2: two columns: Free and the complete bundle at €9 per ad, planned", () => {
    expect(headings(2)).toEqual(["Free", "Complete bundle"]);
    expect(html).toContain("€9 per ad (planned)");
    expect(items).toEqual([
      "Fit report with your CV line as proof",
      "What to learn across your saved ads",
      "CV bullets for an ad",
      "Interview pack", // CR-32: built
      "A CV tailored to the ad",
      "A cover letter in English or German",
      "A short brief on the company",
      "A mock interview",
      "Hiring manager finder: likely hiring managers at the company, and a work email where a data provider has one", // CR-36: planned
      "Application workflow: reminders, and follow-up emails drafted for you to send", // CR-36: planned
    ]);
  });

  it("PL3: nothing to fill in or press, and the only links lead back into the site", () => {
    expect(html).not.toMatch(/<form|<input|<button|<textarea|<select/);
    expect([...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1])).toEqual(["/", "/demo"]);
    const src = readFileSync("app/plans/page.tsx", "utf8");
    for (const w of ['"use client"', "fetch(", "useEffect", "useState"]) expect(src).not.toContain(w);
  });

  it("PL4: the first screen's footer links to it", () => {
    const page = readFileSync("app/page.tsx", "utf8");
    const footer = page.slice(page.indexOf("<footer"), page.indexOf("</footer>"));
    expect(footer).toContain('href="/plans"');
    expect(footer).toContain("prefetch={false}");
  });
});
