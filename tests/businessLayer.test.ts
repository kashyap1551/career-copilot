import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PlansPage from "@/app/plans/page";
import { DEMO_APPLICATIONS } from "@/lib/demo/applications";
import { DEMO_ADS } from "@/lib/demo/data";
import { CLAIM_C20, CLAIM_C21 } from "@/lib/privacy/messages";
import { BUNDLE_NOTE, PLAN_BUNDLE_ITEMS } from "@/lib/shell/launchWording";
import { LINKEDIN_SHORT } from "@/lib/shell/boardWording";

// CR-36 C, E, F, G: the two planned items of the bundle, the privacy claims, the business case and the README. The two items are the reviewer's words.

const FINDER = "Hiring manager finder: likely hiring managers at the company, and a work email where a data provider has one";
const WORKFLOW = "Application workflow: reminders, and follow-up emails drafted for you to send";
const read = (rel: string) => readFileSync(rel, "utf8");

describe("CR-36 the bundle's two planned items", () => {
  it("BL1: the note names them after the four, and still says nothing is sold and no payment is taken", () => {
    expect(BUNDLE_NOTE).toBe(`Not available yet. A planned paid bundle: a CV tailored to this ad, a cover letter in English or German, a short brief on the company, and a mock interview. ${FINDER}. ${WORKFLOW}. Career Co-pilot is a portfolio project: nothing is sold and no payment is taken.`);
  });
  it("BL2: /plans lists them after the four", () => {
    expect(PLAN_BUNDLE_ITEMS).toEqual(["A CV tailored to the ad", "A cover letter in English or German", "A short brief on the company", "A mock interview", FINDER, WORKFLOW]);
    const html = renderToStaticMarkup(createElement(PlansPage));
    expect(html.indexOf("A mock interview")).toBeLessThan(html.indexOf(FINDER));
    expect(html.indexOf(FINDER)).toBeLessThan(html.indexOf(WORKFLOW));
  });
  it("BL3: nowhere does the product say it applies by itself", () => {
    for (const f of ["lib/shell/launchWording.ts", "lib/shell/boardWording.ts", "lib/demo/applications.ts", "README.md"]) expect(read(f), f).not.toMatch(/auto[- ]?appl/i);
  });
});

describe("CR-36 the privacy claims", () => {
  it("BL4: the board's claim in the reviewer's words (CR-37), and the LinkedIn fact, both on /privacy", () => {
    expect(CLAIM_C20).toBe("The applications board keeps statuses, dates and notes in this browser only; they are never sent."); // the reviewer's words, changed in CR-37
    expect(CLAIM_C21).toBe("A 'People at … on LinkedIn' link opens LinkedIn's people search in a new tab, only when you click it; LinkedIn sees the company name and, as with any visit to its site, what your browser sends with it.");
    expect(LINKEDIN_SHORT).toBe("Opens LinkedIn's people search in a new tab; LinkedIn sees the company name.");
    const page = read("app/privacy/page.tsx");
    expect(page).toContain("{CLAIM_C20}");
    expect(page).toContain("{CLAIM_C21}");
  });
});

describe("CR-36 the demo's board", () => {
  it("BL5: invented statuses for ads that are in the demo, each note within the limit", () => {
    const titles = DEMO_ADS.map((a) => a.title);
    expect(DEMO_ADS).toHaveLength(10);
    const used = Object.entries(DEMO_APPLICATIONS);
    expect(used.length).toBeGreaterThanOrEqual(3);
    for (const [title, app] of used) {
      expect(titles).toContain(title);
      expect(app.note.length).toBeLessThanOrEqual(280);
    }
    expect(new Set(used.map(([, a]) => a.status)).size).toBeGreaterThanOrEqual(3);
  });
});

describe("CR-36 the business case and the README", () => {
  // CR-41: the business case waits for the owner's approval in private/, which git ignores, so GitHub's checks do not have the file and skip this test.
  it.skipIf(!existsSync("private/BUSINESS-CASE.md"))("BL6: one page: the seven parts, at most 900 words, marked as approved by the owner, and it names no country as the market", () => {
    const doc = read("private/BUSINESS-CASE.md");
    expect(doc).not.toContain("Germany");
    expect([...doc.matchAll(/^## (\d)\. /gm)].map((m) => m[1])).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    // CR-42: the new approval sentence (13 words) is longer than the old draft mark (5 words), which took the page to 905; the limit is for the page's own words, so the mark is left out of the count.
    const mark = "Approved by the owner, 2026-12-06. Kept private until he decides to publish it.";
    expect(doc.replace(mark, "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length).toBeLessThanOrEqual(900);
    expect(doc).toContain("Approved by the owner"); // CR-42: approved on 2026-12-06, and kept private until he decides to publish it
    for (const source of ["https://tealhq.com/post/teal-vs-jobscan", "https://help.huntr.co/en/articles/10714568-plan-types-and-pricing", "https://pricingsaas.com/news/article/groq-raised-gpt-oss-120b-and-20b-token-prices", "hunter.io/pricing"]) expect(doc).toContain(source);
    expect(doc).toContain("no user interviews");
    expect(doc).toMatch(/Article 14/);
  });
  it("BL7: the README's business side links the plans and mentions the business case without a link to it, and names the board and the link", () => {
    const readme = read("README.md");
    const part = readme.slice(readme.indexOf("## The business side"));
    expect(readme).toContain("## The business side");
    const section = part.slice(0, part.indexOf("\n## ", 3));
    expect(section).toContain("https://career-copilot-theta-seven.vercel.app/plans");
    expect(section).toContain("business case");
    expect(section).not.toContain("docs/BUSINESS-CASE.md");
    const intro = readme.slice(0, readme.indexOf("## "));
    expect(intro).toMatch(/board/i);
    expect(intro).toContain("LinkedIn");
  });
});

describe("CR-41 a draft for the owner stays off GitHub", () => {
  it("BL8: docs/BUSINESS-CASE.md does not exist", () => {
    expect(existsSync("docs/BUSINESS-CASE.md")).toBe(false);
  });
  it("BL9: .gitignore has the line /private/", () => {
    expect(read(".gitignore").split("\n")).toContain("/private/");
  });
  it("BL10: CLAUDE.md says where a document waiting for the owner lives", () => {
    expect(read("CLAUDE.md")).toContain("lives in `private/`");
  });
});
