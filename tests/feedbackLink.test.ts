import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SiteFooter from "@/app/SiteFooter";
import { FACTS } from "@/lib/privacy/facts";
import * as messages from "@/lib/privacy/messages";
import { FEEDBACK_ADDRESS, FEEDBACK_HREF, FEEDBACK_SUBJECT, LINK_FEEDBACK } from "@/lib/shell/feedback";

// CR-42 (docs/rounds/CR-42.md part B): the "Send feedback" link in the footer of every page. No AI call, no network: the footer is rendered to a string.
//
// HAND-WORKED EXPECTATIONS
//  The address and the subject are the ones the round gives, letter for letter: mailto:chinmay@chinmaykashyap.com?subject=Career%20Co-pilot%20feedback
//  The footer holds ONE <footer>, ONE <a>, that address, the words "Send feedback", and nothing else (no script, no image, no form).
//  The link is in the root layout (app/layout.tsx), after {children}, so the home page, /demo (and /demo/applications) and /privacy all have it, and no
//  page draws a second one. No file of app/ types "mailto:": only lib/shell/feedback.ts holds the address.
//  The privacy sentence (CLAIM_C22) is the round's own words, and it stands on /privacy once, under "What leaves your browser, and when", after C21.
//  "No other privacy sentence changed": the hash of every string constant of lib/privacy/messages.ts except CLAIM_C22, and of FACTS, was taken from the
//  committed files BEFORE this round's change (main db47475), not from the code under test.

const ROOT = process.cwd();
const read = (rel: string) => readFileSync(join(ROOT, rel), "utf8");
const walk = (dir: string): string[] =>
  readdirSync(join(ROOT, dir)).flatMap((n) => {
    const rel = `${dir}/${n}`;
    return statSync(join(ROOT, rel)).isDirectory() ? walk(rel) : [rel];
  });
const sha = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 16);

describe("CR-42 the feedback link", () => {
  it("FB1: the address, the subject and the link are exactly the ones the round gives", () => {
    expect(FEEDBACK_ADDRESS).toBe("chinmay@chinmaykashyap.com");
    expect(FEEDBACK_SUBJECT).toBe("Career%20Co-pilot%20feedback");
    expect(FEEDBACK_HREF).toBe("mailto:chinmay@chinmaykashyap.com?subject=Career%20Co-pilot%20feedback");
    expect(LINK_FEEDBACK).toBe("Send feedback");
  });

  it("FB2: the footer is one footer with the feedback link and the words 'Send feedback' (CR-120 added one more link and its words: tests/cr120/footer.test.ts), and nothing that runs", () => {
    const html = renderToStaticMarkup(createElement(SiteFooter));
    expect(html.match(/<footer\b/g)).toHaveLength(1);
    expect(html.match(/<a\b/g)).toHaveLength(2); // CR-120: was 1
    expect(html).toContain('href="mailto:chinmay@chinmaykashyap.com?subject=Career%20Co-pilot%20feedback"');
    expect(html.replace(/<[^>]*>/g, "").trim()).toBe("Send feedbackBuilt by Chinmay Kashyap · About this projectStill being built: this is an early version, and more features are on the way."); // CR-120: was "Send feedback"; CR-123: and the "Still being built" sentence
    for (const w of ["<script", "<img", "<form", "<iframe", "target="]) expect(html.includes(w), w).toBe(false);
  });

  it("FB3: it is drawn by the root layout after the page, so the home page, the demo and /privacy all have it, and no page draws its own", () => {
    const layout = read("app/layout.tsx");
    expect(layout).toContain('import SiteFooter from "./SiteFooter";');
    expect(layout.indexOf("{children}")).toBeGreaterThan(0);
    expect(layout.indexOf("<SiteFooter />")).toBeGreaterThan(layout.indexOf("{children}"));
    expect(layout.indexOf("<SiteFooter />")).toBeLessThan(layout.indexOf("</body>"));
    for (const page of ["app/page.tsx", "app/demo/page.tsx", "app/privacy/page.tsx"]) expect(existsSync(join(ROOT, page)), page).toBe(true);
    const own = walk("app").filter((f) => /\.tsx?$/.test(f) && f !== "app/layout.tsx" && f !== "app/SiteFooter.tsx");
    expect(own.filter((f) => read(f).includes("SiteFooter")), "no other file draws it").toEqual([]);
    expect(own.filter((f) => read(f).includes("<html")), "no other root layout").toEqual([]);
    const mailto = [...walk("app"), ...walk("lib")].filter((f) => /\.tsx?$/.test(f) && read(f).includes("mailto:"));
    expect(mailto, "only lib/shell/feedback.ts types the address").toEqual(["lib/shell/feedback.ts"]);
  });

  it("FB4: the new privacy sentence is the round's own words, and /privacy shows it once, under 'What leaves your browser, and when', after C21", () => {
    expect(messages.CLAIM_C22).toBe("Send feedback opens your own email app with a message to the owner's address; nothing is sent until you send it yourself, and the owner reads it in his own mailbox.");
    const page = read("app/privacy/page.tsx");
    expect(page.split("{CLAIM_C22}")).toHaveLength(2);
    const leaves = page.indexOf("{HEADING_LEAVES}");
    const stored = page.indexOf("{HEADING_STORED}");
    expect(page.indexOf("{CLAIM_C22}")).toBeGreaterThan(page.indexOf("{CLAIM_C21}"));
    expect(page.indexOf("{CLAIM_C22}")).toBeGreaterThan(leaves);
    expect(page.indexOf("{CLAIM_C22}")).toBeLessThan(stored);
  });

  it("FB5: no other privacy sentence changed: every other constant of messages.ts and every fact is what main db47475 had", () => {
    const strings = Object.entries(messages)
      .filter(([k, v]) => typeof v === "string" && k !== "CLAIM_C22")
      .sort(([a], [b]) => (a < b ? -1 : 1));
    expect(strings).toHaveLength(46); // 45 sentences and labels, and WORDING_APPROVED_ON
    expect(sha(JSON.stringify(strings))).toBe("21cfea3f15ff4798");
    expect(sha(JSON.stringify(FACTS))).toBe("160aee098d6ff55f");
    expect(messages.WORDING_APPROVED_ON).toBe("2026-12-05");
  });
});
