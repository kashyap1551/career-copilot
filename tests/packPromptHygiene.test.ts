import { describe, expect, it } from "vitest";
import { packEvalCases } from "@/fixtures/pack-eval";
import { skills } from "@/fixtures/skills";
import { cvFixtures } from "@/fixtures/synthetic-cvs";
import { INSTRUCTIONS_PACK } from "@/lib/ai/writePack";
import { DEMO_ADS, DEMO_CV_LINES } from "@/lib/demo/data";
import { checkPack } from "@/lib/engine/packCheck";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";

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
        { question: "How do you approach an accordion that needs repair?", requirement: 1, points: [{ text: "Describe the accordions you repaired beside the lighthouse.", line: 2, quote: "Repaired accordions" }] },
        { question: "How would you start regulating a harpsichord?", requirement: 2, points: [] },
      ],
      gaps: [{ requirement: 2, advice: "Say openly that your CV shows no harpsichords yet, and how you would begin learning them.", line: null, quote: null }],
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
});
