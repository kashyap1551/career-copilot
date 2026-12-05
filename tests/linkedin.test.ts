import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LinkedInOff, LinkedInPeople } from "@/app/LinkedIn";
import { linkedInPeopleUrl } from "@/lib/shell/linkedin";

// CR-36 D: the LinkedIn link. By hand: "&" is %26, a space %20, "ü" is %C3%BC and "ö" is %C3%B6 (their UTF-8 bytes), "+" is %2B, "#" is %23.

const BASE = "https://www.linkedin.com/search/results/people/?keywords=";
const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const SHORT = "Opens LinkedIn&#x27;s people search in a new tab; LinkedIn sees the company name.";

describe("CR-36 the LinkedIn link", () => {
  it("LI1: the address, with the company's name encoded", () => {
    expect(linkedInPeopleUrl("Müller & Söhne GmbH")).toBe(`${BASE}M%C3%BCller%20%26%20S%C3%B6hne%20GmbH`);
    expect(linkedInPeopleUrl("  A+B #1 ")).toBe(`${BASE}A%2BB%20%231`);
    expect(linkedInPeopleUrl("x&keywords=y?z")).toBe(`${BASE}x%26keywords%3Dy%3Fz`);
    expect(linkedInPeopleUrl("")).toBeNull();
    expect(linkedInPeopleUrl("   ")).toBeNull();
    expect(linkedInPeopleUrl(null)).toBeNull();
  });

  it("LI2: a plain link that opens a new tab and tells it nothing about the page, with the short line beside it", () => {
    const out = html(createElement(LinkedInPeople, { company: "Müller & Söhne GmbH" }));
    expect(out).toContain(`href="${BASE}M%C3%BCller%20%26%20S%C3%B6hne%20GmbH"`);
    expect(out).toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain(">People at Müller &amp; Söhne GmbH on LinkedIn</a>");
    expect(out).toContain(SHORT);
    expect(html(createElement(LinkedInPeople, { company: null }))).toBe("");
  });

  it("LI3: in the demo it is shown and off: no link at all", () => {
    const out = html(createElement(LinkedInOff, { company: "Corvane Tools Ltd" }));
    expect(out).toMatch(/<button[^>]*disabled=""[^>]*>People at Corvane Tools Ltd on LinkedIn<\/button>/);
    expect(out).toContain("In the live app this opens LinkedIn&#x27;s people search for the company. It is off in the demo, which sends nothing.");
    expect(out).not.toMatch(/<a |href/);
    expect(html(createElement(LinkedInOff, { company: "" }))).toBe("");
  });

  it("LI4: nothing opens or asks anything by itself: no window.open, no effect, no framework link that could fetch ahead", () => {
    for (const f of ["app/LinkedIn.tsx", "lib/shell/linkedin.ts"]) {
      const src = readFileSync(f, "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
      expect(src, f).not.toMatch(/window\.open|useEffect|next\/link|prefetch|fetch|onClick/);
    }
    expect(readFileSync("app/page.tsx", "utf8")).toContain("<LinkedInPeople company={result.job.company} />");
    expect(readFileSync("app/demo/page.tsx", "utf8")).toContain("<LinkedInOff company={shown.job.company} />");
    expect(readFileSync("app/demo/page.tsx", "utf8")).not.toContain("LinkedInPeople");
    expect(readFileSync("app/demo/applications/page.tsx", "utf8")).toContain("readOnly");
  });
});
