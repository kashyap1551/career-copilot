import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import BundleOffer, { BundleBody } from "@/app/BundleOffer";
import { profileReport } from "@/app/fitReport";
import ReportShell from "@/app/ReportShell";
import { skills } from "@/fixtures/skills";
import * as words from "@/lib/shell/launchWording";
import { A_INTAKE_PARTLY, A_WOUND_MET, EXCEL, job, person, SQL, UNLISTED, WOUND } from "./support/evidenceFixtures";

// CR-31 A and C: the summary card and the bundle button, drawn without a browser. Invented material; expectations by hand.

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
const code = (path: string) => readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");

const report = profileReport(job(), person(), skills, UNLISTED, { answers: [A_WOUND_MET, A_INTAKE_PARTLY] });
const shell = (r = report) => renderToStaticMarkup(createElement(ReportShell, { title: "Ward Assistant, Brindle Clinic", report: r, source: "cv", resetOn: r } as unknown as Parameters<typeof ReportShell>[0], createElement("p", null, "THE FULL REPORT")));

describe("CR-31 the short report", () => {
  it("SR1: first only the card and the two buttons: title, fit label, 2 of 4 must-haves, the met ones with their CV lines, the missing ones", () => {
    const html = shell();
    const t = text(html);
    expect(t).toContain(`${words.SUMMARY_TITLE} Ward Assistant, Brindle Clinic Fit: ${report.fitLabel} 2 of 4 must-haves met`);
    expect(t).toContain(`${words.SUMMARY_MET} "${SQL.quote}" CV line 2 "${WOUND.quote}" CV line 3 ${words.SUMMARY_MISSING} "${EXCEL.quote}"`);
    expect(t).toContain('"You can run patient intake." Partly, CV line 4');
    expect(t).toContain("Could not judge: 0 must-haves, 1 nice-to-have.");
    expect(t).not.toContain("THE FULL REPORT");
    expect(html).toMatch(new RegExp(`<button[^>]*aria-expanded="false"[^>]*>${words.SEE_FULL_REPORT}</button>`));
    expect(html).toContain(words.BUNDLE_BUTTON);
    expect(html).not.toContain("Not available yet");
  });

  it("SR2: with nothing met or nothing missing the card says so", () => {
    const none = shell({ ...report, picks: [] });
    expect(text(none)).toContain(`${words.SUMMARY_MET} ${words.SUMMARY_NONE_MET} ${words.SUMMARY_MISSING} ${words.SUMMARY_NONE_MISSING}`);
  });

  it("SR3: both pages draw the full report inside the short one, and it is the same ReportView as before", () => {
    for (const file of ["app/page.tsx", "app/demo/page.tsx"]) {
      const src = code(file);
      const from = src.indexOf("<ReportShell");
      const to = src.indexOf("</ReportShell>");
      expect(from, file).toBeGreaterThan(0);
      expect(src.slice(from, to), file).toContain("<ReportView");
      expect(src.slice(from, to), file).toContain("resetOn={");
    }
  });
});

describe("CR-31 the bundle button sells nothing", () => {
  const body = (open: boolean) => renderToStaticMarkup(createElement(BundleBody, { open, onPress: () => {} }));

  it("BO1: closed: one button and no note", () => {
    const html = renderToStaticMarkup(createElement(BundleOffer));
    expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>Complete bundle for this ad: €9<\/button>/);
    expect(text(html)).toBe("Complete bundle for this ad: €9");
  });

  it("BO2: open: the owner's words and the one link to the plans, no form, no field, no dialog", () => {
    const html = body(true);
    expect(text(html)).toContain(
      "Not available yet. A planned paid bundle: a CV tailored to this ad, a cover letter in English or German, a short brief on the company, and a mock interview. Hiring manager finder: likely hiring managers at the company, and a work email where a data provider has one. Application workflow: reminders, and follow-up emails drafted for you to send. Career Co-pilot is a portfolio project: nothing is sold and no payment is taken.",
    );
    expect([...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2]])).toEqual([["/plans", "See the plans"]]);
    expect(html).not.toMatch(/<form|<input|<dialog|<textarea|<select/);
  });

  it("BO3: nothing in the file can send, open a window or keep anything", () => {
    const src = code("app/BundleOffer.tsx");
    for (const w of ["fetch(", "postJson", "XMLHttpRequest", "sendBeacon", "window.", "alert(", "<form", "<dialog", "Storage", "indexedDB", "cookie", "useEffect", "http"]) {
      expect(src, w).not.toContain(w);
    }
    expect(src).toContain("prefetch={false}");
  });
});
