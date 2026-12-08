import { describe, expect, it } from "vitest";
import { checkMatchWithRule, NOT_FOUND_ON_CV } from "@/lib/v2/cantTellRule";
import { namesSomethingConcrete, VAGUE_REASON } from "@/lib/v2/concreteRule";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import type { ReqType } from "@/lib/v2/verdict";
import { AD_READ, AD_TEXT, CV_LINES, MATCH_ANSWER, standIn } from "../v2live/standIns";

// CR-68 B5: a requirement that names no concrete skill, tool, language or document must not become "missing" just because the AI could not tell. It stays "can't tell". Every line and requirement here is
// invented. Expected values are by hand, from the round's rule, before the code was written.

const lines = [{ id: "L1", text: "Office assistant, Sample Foods GmbH, 2022-2024", from: [1] }];
const cannotTell = (id: string) => ({ requirement: id, status: "cant_tell" as const, lines: [], quote: "", reason: "Not sure." });
const check = (quote: string, type: ReqType = "tool", options: { vague?: boolean } = { vague: true }) =>
  checkMatchWithRule({ results: [cannotTell("R1")] }, [{ id: "R1", type, quote }], lines, options)[0];

const VAGUE = ["Excellent digital literacy", "Strong organisational skills", "Good IT skills", "Excellent communication skills", "A confident manner with people", "Ausgeprägte Zahlenaffinität"];
const CONCRETE = [
  "Excel",
  "Excellent Excel skills",
  "Experience with SAP",
  "SQL and reporting",
  "PowerPoint",
  "C++ in daily work",
  "A degree in business",
  "A full driving licence",
  "Abgeschlossene Ausbildung",
  "Fluent German",
  "Sehr gute Englischkenntnisse",
  "3 years in an office",
  "Experience leading a team of ten",
];

describe("CR-68 B5: what counts as something concrete", () => {
  it("CR1: general words name nothing concrete", () => {
    expect(VAGUE.filter(namesSomethingConcrete)).toEqual([]);
  });
  it("CR2: a skill, a tool, a language, a document or a number is concrete", () => {
    expect(CONCRETE.filter((q) => !namesSomethingConcrete(q))).toEqual([]);
  });
});

describe("CR-68 B5: the can't-tell rule", () => {
  it("CR3: the vague case stays 'can't tell', with the code's reason", () => {
    expect(check("Excellent digital literacy")).toMatchObject({ status: "cant_tell", rule: "vague", reason: VAGUE_REASON, lines: [] });
  });
  it("CR4: the concrete case works as before: missing, 'Not found on your CV.'", () => {
    expect(check("Excel")).toMatchObject({ status: "missing", rule: "not-found", reason: NOT_FOUND_ON_CV });
  });
  it("CR5: without the option (every saved measurement), nothing changes", () => {
    expect(check("Excellent digital literacy", "tool", {})).toMatchObject({ status: "missing", rule: "not-found" });
  });
  it("CR6: a requirement with no words given is left as before", () => {
    expect(checkMatchWithRule({ results: [cannotTell("R1")] }, [{ id: "R1", type: "tool" }], lines, { vague: true })[0]).toMatchObject({ status: "missing", rule: "not-found" });
  });
});

describe("CR-68 B5: in the app", () => {
  const run = async (quote: string) => {
    const adText = `${AD_TEXT} ${quote}.`;
    const ad = { ...AD_READ, requirements: [{ group: "must", type: "tool", quote, summary: quote, logistics: null }] };
    const match = { results: [{ ...MATCH_ANSWER.results[0], status: "cant_tell", lines: [], quote: "", reason: "Not sure." }] };
    const { generate } = standIn({ script: { ad, match } });
    return (await runLiveCheck({ lines: CV_LINES, adText }, { generate, modelId: "m" })).report;
  };
  it("CR7: the live check keeps the vague one 'can't tell', labelled as code's, and counts it as not judged", async () => {
    const report = await run("Excellent digital literacy");
    expect(report.rows[0]).toMatchObject({ status: "cant_tell", rule: "vague", reason: VAGUE_REASON, reasonBy: "code" });
    expect(report.verdict).toMatchObject({ mustTotal: 1, mustJudged: 0 });
  });
  it("CR8: and still marks the concrete one missing", async () => {
    const report = await run("Advanced Excel");
    expect(report.rows[0]).toMatchObject({ status: "missing", rule: "not-found", reasonBy: "code" });
  });
});
