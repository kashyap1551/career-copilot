import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import UncitedLines from "@/app/UncitedLines";
import { notReadMessage, partProgress, tooManyPartsMessage, UNCITED_HOW, uncitedIntro } from "@/lib/cv/partMessages";

// EC-7 parts B3 and B4: the DRAFT words, the list under the confirm box, and the page wiring (checked as source: no browser). Invented lines.

const code = (rel: string) =>
  readFileSync(join(process.cwd(), rel), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
const LINES = ["Boat shed helper", "sail mending, rope splicing, hull sanding, deck oiling, knot tying, tide reading", "Swept the shed"];

describe("EC-7: the DRAFT words", () => {
  it("PW1: progress", () => {
    expect(partProgress(2, 3)).toBe("Reading part 2 of 3... A long CV is read in parts, so this can take a minute or more.");
  });

  it("PW2: lines that were not read", () => {
    expect(notReadMessage(2, 3, 55, 96)).toBe(
      "Only part of your CV was read: lines 55 to 96 were not read (reading stopped at part 2 of 3). The skills shown come only from the lines before them. Nothing is tried again by itself. To read the whole CV again, wait a minute, then press 'Send for reading'.",
    );
    expect(notReadMessage(3, 3, 96, 96)).toContain("line 96 was not read (reading stopped at part 3 of 3)");
  });

  it("PW3: the list lines with no skill: one, two, three", () => {
    expect(uncitedIntro([4])).toBe("This line looks like a list of skills, but no skill was taken from it: line 4.");
    expect(uncitedIntro([4, 9])).toBe("These lines look like lists of skills, but no skill was taken from them: lines 4 and 9.");
    expect(uncitedIntro([4, 9, 12])).toBe("These lines look like lists of skills, but no skill was taken from them: lines 4, 9 and 12.");
  });

  it("PW4: how to get them, and that the new reading replaces this one", () => {
    expect(UNCITED_HOW).toBe(
      "Reading the same text again normally gives the same result. To get skills from these lines, paste only them into the CV box and press 'Send for reading'. That new reading holds only what it finds in the pasted lines, and it replaces the reading on this page.",
    );
  });
});

describe("EC-7c: a CV that would need too many parts", () => {
  it("PW9: the DRAFT words", () => {
    expect(tooManyPartsMessage(11)).toBe(
      "This CV is too long to read in one go: it would need 11 parts, and the most is 10. Nothing was sent. Shorten it and press 'Send for reading' again.",
    );
  });

  it("PW10: the CV box shows them", () => {
    const box = code("app/CvBox.tsx");
    expect(box).toContain('failure?.kind === "too-many-parts"');
    expect(box).toContain("setError(tooManyPartsMessage(outcome.parts))");
  });
});

describe("EC-7: the list under the confirm box", () => {
  it("PW5: nothing to name draws nothing", () => {
    expect(renderToStaticMarkup(createElement(UncitedLines, { lines: LINES, numbers: [] }))).toBe("");
  });

  it("PW6: the line number, the line's own text and the advice", () => {
    const html = renderToStaticMarkup(createElement(UncitedLines, { lines: LINES, numbers: [2] }));
    expect(html).toContain("This line looks like a list of skills");
    expect(html).toContain("2: sail mending, rope splicing");
    expect(html).toContain("replaces the reading on this page");
    expect(html).not.toContain("Swept the shed");
  });
});

describe("EC-7: the wiring", () => {
  const box = code("app/CvBox.tsx");
  const page = code("app/page.tsx");

  it("PW7: the CV box reads through the shared function, builds each request with cvBody, and asks before every later part", () => {
    expect(box).toContain("readCvInParts(");
    expect(box).toContain('postJson("/api/cv", cvBody(part, firstLine), { source: "cv" })');
    expect(box).toContain("mayContinue: () => boxRef.current !== null && readConsent()");
    expect(box).toContain("partProgress(");
    expect(box).toContain("notReadMessage(");
  });

  it("PW8: the page draws the list right after the confirm box, without the lines that were not read", () => {
    const confirm = page.indexOf("<ConfirmBox");
    const uncited = page.indexOf("<UncitedLines");
    const save = page.indexOf("<SaveProfileButton");
    expect(confirm).toBeGreaterThan(0);
    expect(uncited).toBeGreaterThan(confirm);
    expect(save).toBeGreaterThan(uncited);
    // EC-7c (approved by the owner): the removed items go too, so a line whose skills the cap cut is not named.
    expect(page).toContain("uncitedListLines(cvRead.lines, cvRead.result.skills, cvRead.unreadFrom, cvRead.result.removed)");
  });
});
