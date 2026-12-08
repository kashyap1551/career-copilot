import { describe, expect, it } from "vitest";
import { liveFailure } from "@/lib/v2/live/errors";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { AD_INSTRUCTIONS_F, CV_INSTRUCTIONS_F, MATCH_INSTRUCTIONS_F } from "@/lib/v2/promptsF";
import { cvReadSchema } from "@/lib/v2/schemas";
import { cvFactsSchemaE } from "@/lib/v2/schemasE";
import { AD_READ, AD_TEXT, apiError, CV_FACTS, CV_LINES, MATCH_ANSWER, standIn, USAGE } from "./standIns";

// CR-54 part C: the whole pipeline on invented data with stand-ins for the AI. Expected values worked BY HAND (the model's answers are in standIns.ts):
//   R1 tool "Excel and SQL": the model says met, cites L3, quote is in L3 -> met.
//   R2 language "Fluent German (C1)": the model says met, but the CV gives German at B1, below C1 -> code: missing (language rule), no lines.
//   R3 experience "led a team of ten": the model says partly, cites L2, quote in L2 -> partly.
//   R4 nice quality "A team player": the model says met -> code: can't tell, no lines, hints [L3] (the line it cited, which exists).
//   R5 logistics "20 hours a week": the CV states 10 to 40 hours, which covers 20 -> code: met, cites L5. The model's answer for R5 (met on L1) is not used.
//   R6 "SAP certification": its quote is not in the ad -> dropped, counted.
// Verdict: items are R1 must met, R2 must missing (language: a blocker), R3 must partly, R5 must met; R4 is a quality (not counted).
//   judged 4, mustTotal 4, mustJudged 4, mustMet 2, mustPartly 1, points 2*2+1 = 5, blocker true -> "Long shot"; qualities 1.
// CR-60 B (hand-worked before the pipeline changed): the CV is read in TWO calls, "cv" (cvReadSchema) then "cvfacts" (cvFactsSchemaE), same instructions, same text, 2,500 output tokens each; code merges
// the two and checks them with cvReadSchemaE. So 4 calls; tokens in 900+800+1100+1500 = 4,300, out 400+100+700+600 = 1,800; cost 4,300*2 + 1,800*10 = 26,600 microdollars.
//   LP13: if the second call states no availability, R5 (20 hours a week) cannot be judged: "Your CV does not say." So the second answer is what the rule reads.
//   LP14: a second answer that is not of the shape makes a merge that does not check: the check fails with no status (the existing "not in the expected shape"), and the ad is never asked.

describe("CR-54 C: the pipeline, end to end, with stand-ins", () => {
  it("LP1: four calls in order (CV, CV facts, ad, match), each with the prompts of promptsF", async () => {
    const { generate, calls } = standIn();
    await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-08T10:00:00Z") });
    expect(calls.map((c) => c.kind)).toEqual(["cv", "cvfacts", "ad", "match"]);
    expect(calls[0].system).toBe(CV_INSTRUCTIONS_F);
    expect(calls[1].system).toBe(CV_INSTRUCTIONS_F);
    expect(calls[2].system).toBe(AD_INSTRUCTIONS_F);
    expect(calls[3].system).toBe(MATCH_INSTRUCTIONS_F);
    expect(calls[0].prompt).toContain("L3: Built weekly sales reports in Excel and SQL");
    expect(calls[1].prompt).toBe(calls[0].prompt);
    expect(calls[2].prompt).toContain(AD_TEXT);
    expect(calls[0].schema).toBe(cvReadSchema);
    expect(calls[1].schema).toBe(cvFactsSchemaE);
    expect(calls.map((c) => c.maxOutputTokens)).toEqual([6500, 2500, 5000, 3500]);
  });
  it("LP2: the matching prompt shows the quality row and never the logistics row, and never the row that is not in the ad", async () => {
    const { generate, calls } = standIn();
    await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" });
    const match = calls[3].prompt;
    expect(match).toContain("R1: [must, tool] Excel and SQL");
    expect(match).toContain("R4: [nice, quality] A team player");
    expect(match).not.toContain("R5");
    expect(match).not.toContain("20 hours a week");
    expect(match).not.toContain("R6");
    expect(match).not.toContain("SAP certification");
  });
  it("LP3: each code rule wins over the model: language, quality, logistics", async () => {
    const { generate } = standIn();
    const { report } = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" });
    const row = (id: string) => report.rows.find((r) => r.id === id)!;
    expect(row("R1")).toMatchObject({ status: "met", rule: null, lines: [{ id: "L3", text: "Built weekly sales reports in Excel and SQL" }], reason: "Excel and SQL are used for the weekly reports." });
    expect(row("R2")).toMatchObject({ status: "missing", rule: "language-level", lines: [], reason: "Your CV gives a lower level than the ad asks." });
    expect(row("R3")).toMatchObject({ status: "partly", rule: null, lines: [{ id: "L2", text: "2021-2024 Data analyst, Sample Foods GmbH" }], reason: "An analyst job, but no team is led." });
    expect(row("R4")).toMatchObject({ status: "cant_tell", rule: "quality", lines: [], hints: [{ id: "L3", text: "Built weekly sales reports in Excel and SQL" }], reason: "A CV cannot show a quality." });
    expect(row("R5")).toMatchObject({ status: "met", rule: "logistics", lines: [{ id: "L5", text: "Based in Berlin, available 10 to 40 hours a week" }] });
  });
  it("LP4: the verdict is the code's count: Long shot, 2 met, 1 partly, a blocker", async () => {
    const { generate } = standIn();
    const { report } = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" });
    expect(report.verdict).toMatchObject({ level: "Long shot", judged: 4, mustTotal: 4, mustJudged: 4, mustMet: 2, mustPartly: 1, points: 5, blocker: true, qualities: 1 });
  });
  it("LP5: a requirement whose words are not in the ad is left out and counted; title and company come from the ad reading", async () => {
    const { generate } = standIn();
    const { report } = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" });
    expect(report.rows.map((r) => r.id)).toEqual(["R1", "R2", "R3", "R4", "R5"]);
    expect(report.dropped).toBe(1);
    expect(report.title).toBe("Junior Analyst");
    expect(report.company).toBe("Exampleworks GmbH");
  });
  it("LP6: a met that cites a line the CV does not have is 'unconfirmed' and counts as not judged", async () => {
    const wrong = { results: MATCH_ANSWER.results.map((r) => (r.requirement === "R1" ? { ...r, lines: ["L99"] } : r)) };
    const { generate } = standIn({ script: { match: wrong } });
    const { report } = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" });
    const r1 = report.rows.find((r) => r.id === "R1")!;
    expect(r1).toMatchObject({ status: "unconfirmed", lines: [] });
    expect(r1.reason).toBe("The AI named a CV line that does not show this, so it is not counted.");
    expect(report.verdict).toMatchObject({ judged: 3, mustMet: 1, mustPartly: 1, points: 3 }); // R5 met, R3 partly, R2 missing; R1 not judged
  });
  it("LP7: a requirement the model gave no result for is can't tell, with the fixed reason", async () => {
    const some = { results: MATCH_ANSWER.results.filter((r) => r.requirement !== "R3") };
    const { generate } = standIn({ script: { match: some } });
    const { report } = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" });
    expect(report.rows.find((r) => r.id === "R3")).toMatchObject({ status: "cant_tell", lines: [], reason: "The AI gave no answer for this." });
  });
  it("LP8: the tokens are summed, and the cost estimate is by hand: (900+800+1100+1500) in, (400+100+700+600) out at $2 and $10 a million", async () => {
    const { generate } = standIn();
    const out = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "anthropic/claude-sonnet-5.5" });
    expect(USAGE.cv.inputTokens + USAGE.cvfacts.inputTokens + USAGE.ad.inputTokens + USAGE.match.inputTokens).toBe(4300);
    expect(out.usage).toEqual({ inputTokens: 4300, outputTokens: 1800 });
    expect(out.costMicro).toBe(4300 * 2 + 1800 * 10); // 8,600 + 18,000 = 26,600 microdollars = $0.027
    expect(out.calls).toBe(4);
  });
  it("LP9: a model that is not the default has no known price: the cost is null, never a guess", async () => {
    const { generate } = standIn();
    const out = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "some/other-model" });
    expect(out.costMicro).toBeNull();
  });
  it("LP10: a failed call stops the pipeline: the next call is never asked, and the error keeps the status", async () => {
    const { generate, calls } = standIn({ fail: { ad: apiError(402) } });
    await expect(runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" })).rejects.toMatchObject({ status: 402 });
    expect(calls.map((c) => c.kind)).toEqual(["cv", "cvfacts", "ad"]);
  });
  it("LP11: nothing of the ad's own words is invented: an ad reading with no requirement gives an empty list and 'Not enough to judge'", async () => {
    const { generate } = standIn({ script: { ad: { ...AD_READ, requirements: [] }, match: { results: [] } } });
    const { report } = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" });
    expect(report.rows).toEqual([]);
    expect(report.verdict.level).toBe("Not enough to judge");
  });
  it("LP13: the facts of the second CV call are what the logistics rule reads", async () => {
    const { generate } = standIn({ script: { cvfacts: { ...CV_FACTS, availability: [] } } });
    const { report } = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" });
    expect(report.rows.find((r) => r.id === "R5")).toMatchObject({ status: "cant_tell", rule: "logistics", reason: "Your CV does not say." });
  });
  it("LP14: a merge that does not check is a failed check, and the ad is never asked", async () => {
    const { generate, calls } = standIn({ script: { cvfacts: { ...CV_FACTS, place: "Berlin" } } });
    const failed = await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" }).then(() => null, (e: unknown) => e);
    expect(failed).toBeInstanceOf(Error);
    expect((failed as { status?: unknown }).status).toBeUndefined();
    expect(liveFailure(failed)).toMatchObject({ status: 502, message: "The AI answered, but not in the expected shape. Please try again." });
    expect(calls.map((c) => c.kind)).toEqual(["cv", "cvfacts"]);
  });
});
