import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LiveRowView from "@/app/v2/LiveRowView";
import type { LiveRow } from "@/lib/v2/live/pipeline";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import * as L from "@/lib/v2/live/wording";
import { AD_TEXT, CV_LINES, MATCH_ANSWER, standIn } from "./standIns";

// CR-55 part C: a reason the model wrote is labelled "Written by AI"; a reason written by code is labelled "Checked by code" (CR-56 A: was "Rule"). Expectations worked BY HAND from tests/v2live/standIns.ts:
//   R1 tool, model says met, its reason is shown            -> "ai"
//   R2 language, code sets missing (language level)         -> "code"
//   R3 experience, model says partly, its reason is shown   -> "ai"
//   R4 quality, code sets can't tell                        -> "code"
//   R5 logistics, code decides                              -> "code"
// Variations: a cited line that does not show it (R1 unconfirmed) -> "code"; no result for R3 -> "code"; the model's cant_tell with a real cited line (R3, rule "cited-kept") keeps the
// model's own reason -> "ai"; a cant_tell with no line for a tool (R1, rule "not-found") -> "code"; an empty model reason -> no reason and no label (null).

const by = (rows: { id: string; reasonBy: string | null }[]) => Object.fromEntries(rows.map((r) => [r.id, r.reasonBy]));
const run = async (match?: unknown) => {
  const { generate } = standIn(match === undefined ? {} : { script: { match } });
  return (await runLiveCheck({ lines: CV_LINES, adText: AD_TEXT }, { generate, modelId: "m" })).report.rows;
};
const change = (id: string, patch: object) => ({ results: MATCH_ANSWER.results.map((r) => (r.requirement === id ? { ...r, ...patch } : r)) });

describe("CR-55 C: which reasons the model wrote and which code wrote", () => {
  it("RL1: the model's reasons are 'ai', every reason that code wrote is 'code'", async () => {
    expect(by(await run())).toEqual({ R1: "ai", R2: "code", R3: "ai", R4: "code", R5: "code" });
  });
  it("RL2: an unconfirmed row and a requirement with no result carry code's fixed reasons: 'code'", async () => {
    expect(by(await run(change("R1", { lines: ["L99"] }))).R1).toBe("code");
    expect(by(await run({ results: MATCH_ANSWER.results.filter((r) => r.requirement !== "R3") })).R3).toBe("code");
  });
  it("RL3: a can't tell that cites a real line keeps the model's reason ('ai'); with no line, a tool becomes missing by code ('code')", async () => {
    const kept = await run(change("R3", { status: "cant_tell", lines: ["L2"], reason: "The CV does not say." }));
    expect(kept.find((r) => r.id === "R3")).toMatchObject({ status: "cant_tell", rule: "cited-kept", reason: "The CV does not say.", reasonBy: "ai" });
    const notFound = await run(change("R1", { status: "cant_tell", lines: [], reason: "Not sure." }));
    expect(notFound.find((r) => r.id === "R1")).toMatchObject({ status: "missing", rule: "not-found", reasonBy: "code" });
    expect(notFound.find((r) => r.id === "R1")!.reason).not.toBe("Not sure.");
  });
  it("RL4: an empty model reason is no reason and no label", async () => {
    const rows = await run(change("R1", { reason: "   " }));
    expect(rows.find((r) => r.id === "R1")).toMatchObject({ reason: "", reasonBy: null });
  });
});

const ROW: LiveRow = { id: "R1", group: "must", type: "tool", quote: "Excel and SQL", summary: "Excel", status: "met", reason: "A reason.", reasonBy: "ai", rule: null, lines: [], hints: [] };
const html = (row: LiveRow) => renderToStaticMarkup(createElement("ul", null, createElement(LiveRowView, { row })));
const count = (s: string, part: string) => s.split(part).length - 1;

describe("CR-55 C: the label on the page", () => {
  it("RL5: the words are exactly these (DRAFT)", () => {
    expect(L.LIVE_BY_AI).toBe("Written by AI");
    expect(L.LIVE_BY_RULE).toBe("Checked by code");
  });
  it("RL6: an AI reason shows its reason and the label 'Written by AI', not 'Checked by code'", () => {
    const out = html(ROW);
    expect(out).toContain("A reason.");
    expect(count(out, ">Written by AI<")).toBe(1);
    expect(out).not.toContain(">Checked by code<");
  });
  it("RL7: a code reason shows 'Checked by code', not 'Written by AI'", () => {
    const out = html({ ...ROW, reason: "Your CV gives a lower level than the ad asks.", reasonBy: "code", rule: "language-level", status: "missing" });
    expect(out).toContain("Your CV gives a lower level than the ad asks.");
    expect(count(out, ">Checked by code<")).toBe(1);
    expect(out).not.toContain("Written by AI");
  });
  it("RL8: no reason, no label", () => {
    const out = html({ ...ROW, reason: "", reasonBy: null });
    expect(out).not.toContain("Written by AI");
    expect(out).not.toContain(">Checked by code<");
  });
});
