import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fileToText } from "@/lib/cv/fileToText";
import { V2_CV_FILE_LIMIT } from "@/lib/v2/live/cvFile";

// CR-62 C: with the switch on, a CV file is turned away by version 2's own limit, in version 2's words. Written before the code. Invented text only.
// HAND-WORKED: a line is 99 characters of made-up words and a full stop, 100 in all; the full stop keeps it apart from the next line. The page counts the sum of the lines, without the line breaks:
//   80 lines          = 8,000 characters (a file of 8,079): taken
//   80 lines and "x"  = 8,001: "Too long: 8,001 of 8,000 characters."
//   125 lines         = 12,500 (a file of 12,624, over version 1's 12,000): version 2 says "Too long: 12,500 of 8,000 characters.", version 1 keeps its own sentence
//   80 lines, each after 80 spaces: a file of 14,000 or so, over version 1's limit, but the lines are 8,000: version 2 takes it
// A file whose text is over 48,000 characters, or a PDF of more than 20 pages, is not counted line by line: it gets one sentence without a count (DRAFT: version 1's sentence with version 2's number).

const line = "kept made-up records ".repeat(6).slice(0, 99) + ".";
const lines = (n: number) => Array.from({ length: n }, () => line).join("\n");
const txt = (body: string) => new File([body], "made-up.txt");
const UNCOUNTED = "This CV is too long. The limit is 20 pages or 8,000 characters.";
const V1_LONG = "This CV is too long. The limit is 12,000 characters.";
const refused = (message: string) => ({ ok: false, problem: "too-long", message });

// A PDF of `pages` empty pages, written by hand: pdf.js reads the page count before any text.
function emptyPdf(pages: number): File {
  const kids = Array.from({ length: pages }, (_, i) => `${3 + i} 0 R`).join(" ");
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", `<< /Type /Pages /Kids [${kids}] /Count ${pages} >>`, ...Array.from({ length: pages }, () => "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >>")];
  let body = "%PDF-1.4\n";
  const at = objects.map((o, i) => {
    const offset = body.length;
    body += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new File([body], "made-up.pdf");
}

describe("CR-62 C: version 2's file limit", () => {
  it("CF1: 8,000 characters of lines are taken, and the text is handed back as it is", async () => {
    expect(await fileToText(txt(lines(80)), V2_CV_FILE_LIMIT)).toEqual({ ok: true, text: lines(80) });
  });

  it("CF2: 8,001 are refused with version 2's sentence", async () => {
    expect(await fileToText(txt(`${lines(80)}\nx`), V2_CV_FILE_LIMIT)).toEqual(refused("Too long: 8,001 of 8,000 characters."));
  });

  it("CF3: over version 1's limit too, the sentence names 8,000 and the page's count; without the limit it is version 1's sentence", async () => {
    expect(await fileToText(txt(lines(125)), V2_CV_FILE_LIMIT)).toEqual(refused("Too long: 12,500 of 8,000 characters."));
    expect(await fileToText(txt(lines(125)))).toEqual(refused(V1_LONG));
  });

  it("CF4: version 1 is unchanged: 81 lines (8,100 characters) are taken without the limit", async () => {
    expect(await fileToText(txt(lines(81)))).toEqual({ ok: true, text: lines(81) });
  });

  it("CF5: a file over 12,000 characters whose lines are 8,000 is taken by version 2", async () => {
    const spaced = Array.from({ length: 80 }, () => `${" ".repeat(80)}${line}`).join("\n");
    expect((await fileToText(txt(spaced), V2_CV_FILE_LIMIT)).ok).toBe(true);
    expect(await fileToText(txt(spaced))).toEqual(refused(V1_LONG));
  });

  it("CF6: a very large text is not counted: one sentence, quickly", async () => {
    expect(await fileToText(txt("a".repeat(48_001)), V2_CV_FILE_LIMIT)).toEqual(refused(UNCOUNTED));
    expect(await fileToText(txt("a".repeat(5 * 1024 * 1024)), V2_CV_FILE_LIMIT)).toEqual(refused(UNCOUNTED));
  }, 5_000);

  it("CF7: a PDF of 21 pages: version 2 names 8,000, version 1 keeps 12,000", async () => {
    expect(await fileToText(emptyPdf(21), V2_CV_FILE_LIMIT)).toEqual(refused(UNCOUNTED));
    expect(await fileToText(emptyPdf(21))).toEqual(refused("This CV is too long. The limit is 20 pages or 12,000 characters."));
  });

  it("CF8: the version 2 page hands the limit to the file reader and counts with the same function; version 1's boxes hand none", () => {
    const read = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
    expect(read("app/v2/V2Live.tsx")).toContain("fileToText(file, V2_CV_FILE_LIMIT)");
    expect(read("app/v2/V2Live.tsx")).toContain("const sentChars = lineChars(lines);");
    for (const f of ["app/CvBox.tsx", "app/v2/V2Flow.tsx"]) expect(read(f), f).toContain("fileToText(file)");
  });
});
