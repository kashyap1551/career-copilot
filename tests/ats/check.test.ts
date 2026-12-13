import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findContactDetails, removeContactDetails } from "@/lib/cv/redact";
import { columnsByColumn } from "@/scripts/ats/fixtures";
import { buildPdf } from "@/scripts/ats/pdfWriter";
import { checkPdf } from "@/lib/v2/ats/check";
import { atsEnabled } from "@/lib/v2/ats/config";
import { AtsFileError, readPdf } from "@/lib/v2/ats/read";
import type { CheckId, PdfDoc, PdfItem, PdfPage } from "@/lib/v2/ats/types";
import * as W from "@/lib/v2/ats/wording";

// CR-89: single rules of the CV file check, on small documents written here. All expected values are by hand. Every name and address is invented.

const item = (str: string, y: number, x = 50, size = 10): PdfItem => ({ str, x, y, width: str.length * size * 0.5, size, eol: true });
const page = (items: PdfItem[], over: Partial<PdfPage> = {}): PdfPage => ({ width: 595, items, picture: false, drawing: false, fonts: [], links: [], ...over });
const doc = (...pages: PdfPage[]): PdfDoc => ({ pages });
const BASE = [
  item("Jane Sample", 790, 50, 22),
  item("jane.sample@example.com +49 30 0000000", 760),
  item("Experience", 720),
  item("Counted stock at an invented shop every month", 705),
  item("Education", 670),
  item("An invented degree from an invented school", 655),
  item("Skills", 620),
  item("Stock counting, spreadsheets", 605),
];
const check = (d: PdfDoc, id: CheckId) => checkPdf(d).checks.find((c) => c.id === id)!;
const withName = (name: string) => doc(page([item(name, 790, 50, 22), ...BASE.slice(1)]));

describe("CR-89: the name", () => {
  it("N1: two or three words pass, and the words after a separator are not the name", () => {
    for (const [read, name] of [
      ["Jane Sample", "Jane Sample"],
      ["Jane Q. Sample", "Jane Q. Sample"],
      ["Jane Sample | Data Assistant", "Jane Sample"],
      ["Jane Sample, Data Assistant", "Jane Sample"],
    ]) {
      expect(check(withName(read), "name"), read).toMatchObject({ status: "pass", found: [name] });
    }
  });
  it("N2: one word with a capital inside it, or letters apart, is a problem; one plain word is one to look at", () => {
    expect(check(withName("JaneSample"), "name").status).toBe("problem");
    expect(check(withName("J ANE S AMPLE T"), "name").status).toBe("problem"); // three single letters
    expect(check(withName("JANESAMPLE"), "name").status).toBe("look");
  });
  it("N3: a first and a last name on two lines of the same large size are one name", () => {
    const d = doc(page([item("Jane", 800, 50, 22), item("Sample", 775, 50, 22), ...BASE.slice(1)]));
    expect(check(d, "name")).toMatchObject({ status: "pass", found: ["Jane Sample"] });
  });
  it("N4: a title line such as “Curriculum Vitae” is not taken for the name", () => {
    const d = doc(page([item("Curriculum Vitae", 815, 50, 22), ...BASE.map((i) => (i.str === "Jane Sample" ? { ...i, size: 16 } : i))]));
    expect(check(d, "name").found).toEqual(["Jane Sample"]);
  });
  it("N5: a name the software reads late is one to look at", () => {
    const d = doc(page([...BASE.slice(1), BASE[0]]));
    expect(check(d, "name")).toMatchObject({ status: "look", found: ["Jane Sample"] });
  });
});

describe("CR-89: headings and contact details", () => {
  it("H1: German headings and a colon count", () => {
    const d = doc(page([BASE[0], BASE[1], item("Berufserfahrung:", 720), item("AUSBILDUNG", 670), item("Kenntnisse", 620)]));
    expect(check(d, "headings").status).toBe("pass");
  });
  it("H2: one missing is one to look at, and it is named", () => {
    const d = doc(page(BASE.filter((i) => i.str !== "Education")));
    expect(check(d, "headings")).toMatchObject({ status: "look", found: ["Experience", "Skills"] });
    expect(check(d, "headings").said).toContain("education");
  });
  it("C1: no phone number is one to look at; no email address is a problem", () => {
    const only = (line: string) => doc(page(BASE.map((i) => (i.y === 760 ? item(line, 760) : i))));
    expect(check(only("jane.sample@example.com"), "contact").status).toBe("look");
    expect(check(only("+49 30 0000000"), "contact").status).toBe("problem");
  });
  it("C2: an email address that is only behind a link is a problem, and the words say where it is", () => {
    const d = doc(page(BASE.map((i) => (i.y === 760 ? item("Email me +49 30 0000000", 760) : i)), { links: ["mailto:jane.sample@example.com"] }));
    expect(check(d, "contact").status).toBe("problem");
    expect(check(d, "contact").said).toBe(W.CONTACT_EMAIL_BEHIND_LINK);
  });
  it("C3: the finder of contact details finds what the remover removes, and the remover is as before", () => {
    const text = "jane.sample@example.com, +49 30 0000000, www.example.com/jane-sample 2019 - 2023";
    expect(findContactDetails(text)).toEqual({ emails: ["jane.sample@example.com"], phones: ["+49 30 0000000"], links: ["www.example.com/jane-sample"] });
    expect(removeContactDetails(text)).toBe("[email removed], [phone removed], [link removed] 2019 - 2023");
    expect(findContactDetails("https://www.example.com/a").links).toEqual(["https://www.example.com/a"]); // once, not twice
  });
});

describe("CR-89: order, columns and pictures", () => {
  it("O1: two columns written one after the other are one to look at, and the headings are found", async () => {
    const report = checkPdf(await readPdf(buildPdf([{ runs: columnsByColumn }])));
    expect(report.checks.find((c) => c.id === "order")).toMatchObject({ status: "look", said: W.ORDER_COLUMNS_WHOLE });
    expect(report.checks.find((c) => c.id === "headings")!.status).toBe("pass");
  });
  it("O2: dates at the right of job lines are not a column", () => {
    const jobs = [0, 1, 2, 3, 4].flatMap((i) => [item("Assistant at an invented shop", 500 - i * 30), item("2019 - 2020", 500 - i * 30, 430)]);
    expect(check(doc(page([...BASE, ...jobs])), "order").status).toBe("pass");
  });
  // found on a PDF printed by Chrome: a city of the same width at the right of each job line starts at the same place every time
  it("O4: a place at the right of each job line, with the job's text between, is not a column", () => {
    const jobs = [0, 1, 2, 3, 4].flatMap((i) => [
      item("Assistant at an invented shop", 560 - i * 45),
      item("Sampletown, Germany", 560 - i * 45, 430),
      item("Counted the stock and wrote it down every week", 545 - i * 45),
    ]);
    expect(check(doc(page([...BASE, ...jobs])), "order").status).toBe("pass");
  });
  it("O3: text that jumps back up the page twice is one to look at", () => {
    const [name, contact, exp, expLine, edu, eduLine, skills, skillsLine] = BASE;
    const d = doc(page([name, edu, eduLine, contact, skills, skillsLine, exp, expLine]));
    expect(check(d, "order")).toMatchObject({ status: "look", said: W.ORDER_JUMPS });
  });
  it("P1: one picture page among text pages is a problem, and the other checks still run", () => {
    const report = checkPdf(doc(page(BASE), page([], { picture: true })));
    expect(report.checks[0]).toMatchObject({ id: "text", status: "problem" });
    expect(report.checks[0].said).toContain("page 2");
    expect(report.checks.find((c) => c.id === "headings")!.status).toBe("pass");
  });
  it("P2: a photo on a page full of text is fine, and an empty last page is not counted", () => {
    expect(check(doc(page(BASE, { picture: true }), page([])), "text").status).toBe("pass");
  });
  it("P3: letters drawn as shapes (a drawing and no text) are a problem", () => {
    expect(check(doc(page([], { drawing: true })), "text").status).toBe("problem");
  });
  // added after a break check: without it, a wholly blank file could have passed with no test turning red
  it("P4: a file with no text at all is a problem, even with nothing painted, and the rest is not checked", () => {
    const report = checkPdf(doc(page([])));
    expect(report.checks[0]).toMatchObject({ id: "text", status: "problem", said: W.TEXT_NONE });
    expect(report.checks.slice(1).map((c) => c.status)).toEqual(Array(6).fill("skipped"));
    expect(check(doc(page([], { picture: true })), "text").said).toBe(W.TEXT_NONE);
  });
  it("U1: a bullet sign at the start of a line is not counted as an unreadable letter; signs inside words are", () => {
    const bullets = doc(page([...BASE, item("\uF0B7 Counted", 590), item("\uF0A7 Sorted", 575), item("\uF0B7", 560), item("Packed boxes", 560, 65)]));
    expect(check(bullets, "fonts").status).toBe("pass");
    expect(check(doc(page([...BASE, item("Coun\uFFFDed", 590)])), "fonts").status).toBe("look");
    expect(check(doc(page([...BASE, item("C\uE001\uE002\uE003\uE004\uE005d stock", 590)])), "fonts").status).toBe("problem");
  });
});

describe("CR-89: links", () => {
  it("L1: a link behind a word, with the address not written, is one to look at", () => {
    const d = doc(page(BASE, { links: ["https://www.example.com/portfolio"] }));
    expect(check(d, "links")).toMatchObject({ status: "look", found: ["https://www.example.com/portfolio"] });
    expect(check(d, "links").said).toBe(W.LINKS_BEHIND_WORDS);
  });
  it("L2: the written address and its link match with or without https, www and the last slash", () => {
    const d = doc(page([...BASE, item("www.example.com/jane-sample", 590)], { links: ["http://example.com/jane-sample/"] }));
    expect(check(d, "links").status).toBe("pass");
  });
});

describe("CR-89: files that cannot be read, and the switch", () => {
  const why = async (bytes: Uint8Array) => readPdf(bytes).then(() => "read", (e: unknown) => (e instanceof AtsFileError ? e.problem : "other"));
  it("R1: a damaged file and a file with too many pages say which", async () => {
    expect(await why(new TextEncoder().encode("this is not a real file"))).toBe("unreadable");
    expect(await why(buildPdf(Array.from({ length: 21 }, () => ({ runs: [{ text: "A", x: 50, y: 700 }] }))))).toBe("too-long");
  });
  it("S1: on only with both switches", () => {
    expect(atsEnabled({})).toBe(false);
    expect(atsEnabled({ ATS_ENABLED: "true" })).toBe(false);
    expect(atsEnabled({ V2_ENABLED: "true" })).toBe(false);
    expect(atsEnabled({ V2_ENABLED: "true", ATS_ENABLED: " True " })).toBe(true);
  });
  it("W1: every sentence of the screen is on the list to approve, and the file is not sent anywhere by the page", () => {
    const list = readFileSync("docs/ats/WORDS-TO-APPROVE.md", "utf8");
    const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
    expect(strings(W).filter((s) => !list.includes(s))).toEqual([]);
    for (const file of ["app/v2/ats/AtsCheck.tsx", "lib/v2/ats/read.ts", "lib/v2/ats/check.ts"]) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/fetch\(|postJson|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|console\./);
    }
  });
});
