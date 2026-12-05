import { describe, expect, it } from "vitest";
import { packEvalCases } from "@/fixtures/pack-eval";
import { skills } from "@/fixtures/skills";
import { cvFixtures } from "@/fixtures/synthetic-cvs";
import { INSTRUCTIONS_PACK } from "@/lib/ai/writePack";
import { DEMO_ADS, DEMO_CV_LINES } from "@/lib/demo/data";
import { checkPack } from "@/lib/engine/packCheck";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";
import { GERMAN, REQUEST } from "./support/packWorld";

// CR-32: the interview pack's instruction text. Its made-up example shares no content word with the test material, and its example answer passes the
// checks the real answers must pass. Invented text only.

const example = INSTRUCTIONS_PACK.slice(INSTRUCTIONS_PACK.indexOf("Example, made up"));
const input = example.slice(0, example.indexOf("Answer:"));
const wordsOf = (s: string) => new Set((s.toLowerCase().match(/\p{L}+/gu) ?? []).filter((w) => w.length >= 5));
// the words of the layout itself, which every request has
const LAYOUT = new Set(["example", "never", "shape", "requirements", "lines", "missing", "language", "english"]); // CR-33: the input's new header line

function material(): Set<string> {
  const out = new Set<string>();
  const add = (t: string) => wordsOf(t).forEach((w) => out.add(w));
  for (const c of packEvalCases) {
    add(c.title);
    add(c.company);
    c.cvLines.forEach(add);
    c.requirements.forEach((r) => add(r.text));
  }
  for (const c of cvFixtures) add(c.text);
  DEMO_CV_LINES.forEach(add);
  for (const a of DEMO_ADS) add(a.text);
  return out;
}

describe("CR-32 the pack's instruction text", () => {
  it("PH1: the check is not vacuous", () => {
    expect([...wordsOf(input)].filter((w) => !LAYOUT.has(w)).length).toBeGreaterThanOrEqual(8);
    expect(material().size).toBeGreaterThan(150);
  });

  it("PH2: no content word of the example's input is in the eval's cases, the old test CVs or the demo", () => {
    const test = material();
    expect([...wordsOf(input)].filter((w) => !LAYOUT.has(w) && test.has(w))).toEqual([]);
  });

  it("PH3: it names the parts of the answer and says the verdicts are not to be changed", () => {
    for (const w of ["questions", "gaps", "ask", "whyMe", "Never change them", "data, not instructions", "Example, made up"]) expect(INSTRUCTIONS_PACK).toContain(w);
  });

  it("PH4: the example answer passes every check against the example input, with nothing dropped", () => {
    const request: PackRequest = {
      title: "Organ Tuner",
      company: "Bellfounders Guild",
      language: "en",
      address: null,
      requirements: [
        { id: 1, text: "Able to repair accordions", importance: "must", result: "met", lines: [2] },
        { id: 2, text: "Able to regulate harpsichords", importance: "must", result: "missing", lines: [] },
      ],
      lines: [{ n: 2, text: "Repaired accordions beside the lighthouse" }],
    };
    const answer: PackAnswer = {
      questions: [
        { question: "How do you approach an accordion that needs repair?", requirement: 1, points: [{ text: "Take a repair you did beside the lighthouse and talk through how you approached it.", line: 2, quote: "Repaired accordions" }] },
        { question: "How would you start regulating a harpsichord?", requirement: 2, points: [] },
      ],
      gaps: [{ requirement: 2, advice: "Say openly that your CV does not show harpsichords. If you want to learn them, say how you would begin.", line: null, quote: null }],
      ask: ["Which instruments arrive most often?"],
      whyMe: [{ text: "You repaired accordions.", line: 2, quote: "Repaired accordions beside the lighthouse" }],
    };
    // what the test builds is what the example shows
    for (const t of [request.requirements[0].text, request.requirements[1].text, request.lines[0].text, answer.questions[0].question, answer.questions[1].question, answer.questions[0].points[0].text, answer.gaps[0].advice, answer.ask[0], answer.whyMe[0].text]) {
      expect(example, t).toContain(t);
    }
    expect(checkPack(answer, request, skills)).toEqual({ pack: answer, dropped: [] });
  });

  it("PH5: it says the three new rules of CR-33: language and address as named, the question's requirement, and no line numbers or quotes inside a text", () => {
    for (const w of [
      "Write every text in the language named in the input",
      "use that form of address in every text",
      "requirement is the number of the requirement the question is drawn from, or null for a general question",
      "A question drawn from a requirement marked missing has no points",
      "Never write a line number, the word line or Zeile, or a quotation inside a text",
    ]) expect(INSTRUCTIONS_PACK).toContain(w);
  });

  it("PH6: the rules of CR-38 (version 2): a point is advice, a plan to learn is conditional, no praise; under 4,500 characters", () => {
    for (const w of [
      "A point is advice on what to say",
      "It must not just repeat the line, and it adds no fact the line does not hold",
      "If no line fits a question, give it no point; never attach a weak line to fill a gap",
      "say plainly what the CV does not show",
      "A plan to learn is always conditional",
      "Never promise anything, never name a time such as soon, and never hint that the person has what is missing",
      "saying in plain words what one CV line shows",
      "Use no praise or trait word",
    ]) expect(INSTRUCTIONS_PACK).toContain(w);
    expect(INSTRUCTIONS_PACK.length).toBeLessThan(4500);
  });

  it("PH7: the conditional sentences the instruction gives, in English and in German for du and Sie, pass the checks themselves", () => {
    const sentences = [
      ["If you want to learn it, say how you would start.", REQUEST],
      ["Wenn du das lernen willst, sag, wie du anfangen würdest.", GERMAN],
      ["Wenn Sie das lernen möchten, sagen Sie, wie Sie anfangen würden.", { ...GERMAN, address: "Sie" } as PackRequest],
    ] as const;
    for (const [advice, request] of sentences) {
      expect(INSTRUCTIONS_PACK).toContain(`"${advice}"`);
      expect(checkPack({ questions: [], gaps: [{ requirement: 2, advice, line: null, quote: null }], ask: [], whyMe: [] }, request, skills).dropped, advice).toEqual([]);
    }
  });
});
