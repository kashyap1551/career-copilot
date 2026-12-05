import { describe, expect, it } from "vitest";
import { skills } from "@/fixtures/skills";
import { checkPack, type PackReason } from "@/lib/engine/packCheck";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";
import { PACK_REASON_WORDS } from "@/lib/shell/packWording";
import { answer, GERMAN, L4, point, question, REQUEST } from "./support/packWorld";

// CR-38: check P12. An answer point, an advice for what is missing or a "why me" that uses a praise or trait word is dropped, unless that word stands on
// the CV line it cites or in the ad's words (title, company, requirements). The words are the CR-38 prompt's list, English and German; a word's own forms
// (strong, strongly; zuverlässig, zuverlässige) are the same word, another word of the same root (reliable, reliability) is not. Invented material, every
// verdict by hand.

const run = (a: Partial<PackAnswer>, request: PackRequest = REQUEST) => checkPack(answer(a), request, skills);
// One point alone, inside a good question.
const verdict = (p: ReturnType<typeof point>, request: PackRequest = REQUEST): PackReason | "ok" => {
  const out = run({ questions: [question("How do you write SQL queries?", [p])] }, request);
  return out.pack.questions.length === 1 ? "ok" : out.dropped[0].reason;
};
const en = (text: string) => verdict(point(text)); // cites line 3: "Wrote SQL queries for the weekly report"
const de = (text: string, request: PackRequest = GERMAN) => {
  const out = checkPack(answer({ questions: [question("Wie gehst du mit den Abfragen um?", [point(text, 2, "Abfragen in SQL")])] }), request, skills);
  return out.pack.questions.length === 1 ? "ok" : out.dropped[0].reason;
};

describe("CR-38 P12: praise the CV line does not show", () => {
  it("PR1: each English word of the list drops a point", () => {
    for (const text of [
      "Say that you are strong with queries.",
      "Say that you wrote excellent queries.",
      "Say that your queries were outstanding.",
      "Say that you have a proven way with queries.",
      "Say that you are reliable with queries.",
      "Speak about your reliability with queries.",
      "Show your attention to detail with queries.",
      "Say that you are detail-oriented with queries.",
      "Say that you are motivated to write queries.",
      "Speak about your motivation for queries.",
      "Say that you are passionate about queries.",
      "Say that you are a fast learner with queries.",
      "Say that you are hard-working with queries.",
    ]) expect(en(text), text).toBe("praise");
  });

  it("PR2: the same word written another way: a capital, a long hyphen, no hyphen, its own forms", () => {
    for (const text of ["Strong queries are your point.", "Say that you are detail‑oriented with queries.", "Say that you are detail oriented with queries.", "Say that you are hardworking with queries.", "Say that you worked reliably on the queries.", "Say that you are strongly interested in queries.", "Speak about your attention‑to‑detail with queries."]) expect(en(text), text).toBe("praise");
  });

  it("PR3: each German word of the list drops a point, also with an ending", () => {
    for (const text of [
      "Sag, dass du bei den Abfragen stark bist.",
      "Sprich über deine starken Abfragen mit SQL.",
      "Sag, dass die Abfragen hervorragend sind.",
      "Sag, dass die Abfragen ausgezeichnet sind.",
      "Sag, dass du bei den Abfragen zuverlässig bist.",
      "Sprich über deine zuverlässige Arbeit mit den Abfragen.",
      "Sprich über deine Zuverlässigkeit bei den Abfragen.",
      "Zeig deine Liebe zum Detail bei den Abfragen.",
      "Sag, dass du für die Abfragen motiviert bist.",
      "Sprich über deine Motivation für die Abfragen.",
      "Sag, dass du die Abfragen leidenschaftlich schreibst.",
      "Sag, dass du bei den Abfragen belastbar bist.",
    ]) expect(de(text), text).toBe("praise");
  });

  it("PR4: a word on the cited line passes; the same text under another line, or another word of the root, drops", () => {
    const request: PackRequest = { ...REQUEST, lines: [{ n: 3, text: "Reliable driver for the weekly route" }, { n: 4, text: L4 }] };
    const own = (text: string, line: number, quote: string) => verdict(point(text, line, quote), request);
    expect(own("Say that you are a reliable driver.", 3, "Reliable driver")).toBe("ok");
    expect(own("Say that you reliably did the weekly route.", 3, "Reliable driver")).toBe("ok");
    expect(own("Say that you are a reliable helper.", 4, "monthly charts")).toBe("praise");
    expect(own("Speak about your reliability as a driver.", 3, "Reliable driver")).toBe("praise");
    const german: PackRequest = { ...GERMAN, lines: [{ n: 2, text: "Zuverlässige Abfragen in SQL für den Wochenbericht" }] };
    expect(de("Sag, dass du bei den Abfragen zuverlässig bist.", german)).toBe("ok");
    expect(de("Sprich über deine Zuverlässigkeit bei den Abfragen.", german)).toBe("praise");
  });

  it("PR5: a word in the ad's words passes", () => {
    const request: PackRequest = { ...REQUEST, requirements: [{ id: 1, text: "You are motivated and write SQL queries.", importance: "must", result: "met", lines: [3] }, ...REQUEST.requirements.slice(1)] };
    expect(verdict(point("Say why you are motivated to write queries."), request)).toBe("ok");
    expect(verdict(point("Say that you are a passionate writer of queries."), request)).toBe("praise");
  });

  it("PR6: advice for what is missing and 'why me' are looked at; an advice's own cited line may hold the word", () => {
    const gap = (advice: string, line: number | null = null, quote: string | null = null, request: PackRequest = REQUEST) => run({ gaps: [{ requirement: 2, advice, line, quote }] }, request).dropped.map((d) => d.reason);
    expect(gap("Say that your CV does not show Power BI, but that you are motivated.")).toEqual(["praise"]);
    expect(gap("Say that your CV does not show Power BI.")).toEqual([]);
    const request: PackRequest = { ...REQUEST, lines: [{ n: 3, text: "Wrote SQL queries with strong care" }, { n: 4, text: L4 }] };
    expect(gap("Say that your CV does not show Power BI; speak about your strong care with queries.", 3, "strong care", request)).toEqual([]);
    expect(gap("Say that your CV does not show Power BI; speak about your strong care with queries.", null, null, request)).toEqual(["praise"]);
    expect(run({ whyMe: [point("You are a reliable writer of queries.")] }).dropped).toEqual([{ part: "whyMe", reason: "praise" }]);
    expect(run({ whyMe: [point("You wrote queries for the weekly report.")] }).dropped).toEqual([]);
  });

  it("PR7: a question is not an item P12 looks at, and a word that only contains a listed one is another word", () => {
    expect(run({ ask: ["Is the team strong and motivated?"] }).dropped).toEqual([]);
    expect(verdict(point("Say what you did with the queries."))).toBe("ok");
    expect(run({ questions: [question("What keeps you motivated with queries?")] }).dropped).toEqual([]);
    expect(en("Say what motivates the queries you wrote.")).toBe("ok");
    expect(de("Sag, welche Stärke die Abfragen haben.")).toBe("ok");
  });

  it("PR8: the reason, in the reviewer's words", () => {
    expect(PACK_REASON_WORDS.praise).toBe("praise the CV line does not show");
  });
});
