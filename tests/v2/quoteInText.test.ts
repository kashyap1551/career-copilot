import { describe, expect, it } from "vitest";
import { quoteInText } from "@/lib/v2/quoteInText";

// CR-44 part E: is a quote the AI gave really in the ad or in the CV line? The texts are invented. Both sides are normalised: capitals, spaces, curly
// quotes and dashes do not matter, and neither do brackets, colons, commas and full stops (a PDF can lose them). A quote may have gaps marked with "…" or
// "..."; every part must be in the text, in order. An empty or very short quote is never in.

describe("CR-44 quoteInText", () => {
  const text = "Technical: Python and SQL basics, Git and GitHub, automated testing (pytest, Selenium).";

  it("QT1: a quote that is in the text is in, whatever its capitals and spacing", () => {
    expect(quoteInText("python and sql basics", text)).toBe(true);
    expect(quoteInText("Git   and\nGitHub", text)).toBe(true);
  });

  it("QT2: brackets, colons and commas the PDF lost do not matter", () => {
    expect(quoteInText("automated testing pytest Selenium", text)).toBe(true);
    expect(quoteInText("Technical Python and SQL basics", text)).toBe(true);
    expect(quoteInText("automated testing (pytest, Selenium)", "automated testing pytest, Selenium)")).toBe(true);
  });

  it("QT3: curly quotes and dashes are plain ones", () => {
    expect(quoteInText("you’re a “self-starter”", 'You\'re a "self–starter" who')).toBe(true);
  });

  it("QT4: words that are not in the text are not in, and a word is not a part of another word's quote", () => {
    expect(quoteInText("Python and Rust basics", text)).toBe(false);
    expect(quoteInText("experience with Kubernetes", text)).toBe(false);
    expect(quoteInText("Pytho", text)).toBe(false); // half a word is not a word
    expect(quoteInText("SQL basic", text)).toBe(false);
  });

  it("QT5: gaps: every part must be in, and in order", () => {
    expect(quoteInText("Python … Selenium", text)).toBe(true);
    expect(quoteInText("Python ... Selenium", text)).toBe(true);
    expect(quoteInText("Selenium … Python", text)).toBe(false);
    expect(quoteInText("Python … Rust", text)).toBe(false);
  });

  it("QT6: an empty quote, or one without a letter or a digit, or a very short one, is never in", () => {
    expect(quoteInText("", text)).toBe(false);
    expect(quoteInText("   ", text)).toBe(false);
    expect(quoteInText("(),.", text)).toBe(false);
    expect(quoteInText("on", text)).toBe(false);
    expect(quoteInText("C", "C and C++")).toBe(false);
  });

  it("QT7: German letters and ß are kept", () => {
    expect(quoteInText("Berufserfahrung in der Logistik", "Mind. 2 Jahre Berufserfahrung in der Logistik, gern in Großprojekten")).toBe(true);
    expect(quoteInText("in Großprojekten", "gern in Großprojekten")).toBe(true);
    expect(quoteInText("in Grossprojekten", "gern in Großprojekten")).toBe(false);
  });
});
