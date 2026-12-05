import { APICallError } from "ai";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PackBody from "@/app/PackBody";
import { packAsText, type PackData } from "@/app/packText";
import { skills } from "@/fixtures/skills";
import { toReadError } from "@/lib/ai/errors";
import { writePackForEval } from "@/lib/ai/writePack";
import { checkPack, checkPackDetailed, type PackReason } from "@/lib/engine/packCheck";
import * as words from "@/lib/shell/packWording";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";
import { answer, GERMAN, point, question, REQUEST } from "./support/packWorld";

// CR-33: the fixes after the first eval of the interview pack. Every verdict worked out by hand before the code. Invented text only.

const run = (a: Partial<PackAnswer>, request: PackRequest = REQUEST) => checkPack(answer(a), request, skills);
const reasons = (a: Partial<PackAnswer>, request: PackRequest = REQUEST): PackReason[] => run(a, request).dropped.map((d) => d.reason);

describe("P9: an item that reads as the other language is dropped", () => {
  it("PF1: a German question in an English pack, an English one in a German pack", () => {
    expect(reasons({ ask: ["Wie sieht ein Tag in dem Team aus?"] })).toEqual(["wrong-language"]);
    expect(reasons({ ask: ["How would the team train a new person?"] }, GERMAN)).toEqual(["wrong-language"]);
    expect(reasons({ ask: ["Wie sieht ein Tag in dem Team aus?"] }, GERMAN)).toEqual([]);
  });
  it("PF2: every kind of item is looked at: question, point, advice, 'why me'", () => {
    expect(run({ questions: [question("Wie schreiben Sie die Abfragen?")] }).dropped).toEqual([{ part: "question", reason: "wrong-language" }]);
    expect(run({ questions: [question("How do you write SQL queries?", [point("Sprich über den Bericht und die Woche.")])] }).dropped.map((d) => [d.part, d.reason])).toEqual([["point", "wrong-language"], ["question", "no-point"]]);
    expect(reasons({ gaps: [{ requirement: 2, advice: "Sag offen, dass der Lebenslauf das nicht zeigt.", line: null, quote: null }] })).toEqual(["wrong-language"]);
    expect(reasons({ whyMe: [point("Sie haben die Abfragen für den Bericht geschrieben.")] })).toEqual(["wrong-language"]);
  });
  it("PF3: a text with no telling word passes in both", () => {
    expect(reasons({ ask: ["SQL?"] })).toEqual([]);
    expect(reasons({ ask: ["SQL?"] }, GERMAN)).toEqual([]);
  });
});

describe("P10: a question drawn from a requirement marked missing has no points", () => {
  const about = (requirement: number | null, points = [point("Speak about the weekly report.")]) => run({ questions: [question("How would you start with the figures?", points, requirement)] });
  it("PF4: without points it is kept (its topic stands under what is missing); with a point the question goes, as one item", () => {
    const bare = about(2, []);
    expect([bare.pack.questions.map((q) => [q.requirement, q.points.length]), bare.dropped]).toEqual([[[2, 0]], []]);
    expect(about(2).dropped).toEqual([{ part: "question", reason: "points-for-missing" }]);
    expect(about(2).pack.questions).toEqual([]);
    expect(about(4).dropped).toEqual([{ part: "question", reason: "points-for-missing" }]); // a missing nice-to-have is marked missing too
  });
  it("PF5: a met one, a partly met one and a general question keep their points, and still need one", () => {
    for (const requirement of [1, 3, null]) expect(about(requirement).pack.questions, String(requirement)).toHaveLength(1);
    expect(about(3, []).dropped).toEqual([{ part: "question", reason: "no-point" }]);
    expect(about(null, []).dropped).toEqual([{ part: "question", reason: "no-point" }]);
  });
  it("PF6: a number that was not sent drops the question; the text of a bare question is still checked", () => {
    expect(about(9).dropped).toEqual([{ part: "question", reason: "unknown-requirement" }]);
    expect(run({ questions: [question("How would you use Python?", [], 2)] }).dropped).toEqual([{ part: "question", reason: "new-skill" }]);
  });
  it("PF7: checking what passed once more changes nothing", () => {
    const first = about(2, []);
    expect(checkPack(first.pack, REQUEST, skills)).toEqual({ pack: first.pack, dropped: [] });
  });
});

describe("P2: 'line N' and 'Zeile N' are no new number when N is a sent line", () => {
  const advice = (text: string, request: PackRequest = REQUEST) => reasons({ gaps: [{ requirement: 2, advice: text, line: null, quote: null }] }, request);
  it("PF8: sent lines are 3 and 4", () => {
    expect(advice("Say that your CV does not show it (line 3).")).toEqual([]);
    expect(advice("Say that your CV does not show it, see CV line 4.")).toEqual([]);
    expect(advice("Say that your CV does not show it (line 7).")).toEqual(["new-number"]);
    expect(advice("Say that your CV shows it in line 3 and in 40 places.")).toEqual(["new-number"]);
  });
  it("PF9: German: the sent line is 2", () => {
    expect(advice("Sag offen, dass der Lebenslauf das nicht zeigt (Zeile 2).", GERMAN)).toEqual([]);
    expect(advice("Sag offen, dass der Lebenslauf das nicht zeigt (Zeile 9).", GERMAN)).toEqual(["new-number"]);
  });
});

describe("every dropped item can name what caused it", () => {
  const causes = (a: Partial<PackAnswer>) => checkPackDetailed(answer(a), REQUEST, skills).dropped.map((d) => [d.reason, d.cause]);
  it("PF10: the number, the skill, the name, the word of a claim, the citation, the requirement", () => {
    expect(causes({ ask: ["What happens in the first 90 days?"] })).toEqual([["new-number", "90"]]);
    expect(causes({ ask: ["Does the team work with Python?"] })).toEqual([["new-skill", "Python"]]);
    expect(causes({ ask: ["How does the team compare with Brightwater?"] })).toEqual([["new-name", "Brightwater"]]);
    expect(causes({ whyMe: [point("You led the review.")] })).toEqual([["new-claim", "led"]]);
    expect(causes({ whyMe: [point("You wrote SQL queries.", 9, "Wrote SQL queries")] })).toEqual([["bad-citation", 'line 9: "Wrote SQL queries"']]);
    expect(causes({ questions: [question("How would you start with the figures?", [point("x")], 2)] })).toEqual([["points-for-missing", "requirement 2"]]);
    expect(causes({ gaps: [{ requirement: 1, advice: "x", line: null, quote: null }] })).toEqual([["not-a-gap", "requirement 1"]]);
    const german = checkPackDetailed(answer({ ask: ["Wie sieht ein Tag in dem Team aus?"] }), REQUEST, skills).dropped[0];
    expect(german.reason).toBe("wrong-language");
    expect(german.cause).toContain("wie");
  });
  it("PF11: the detailed check drops exactly what the plain one drops, and the plain one carries no cause", () => {
    const a = answer({ ask: ["Does the team work with Python?", "What comes first?"] });
    const detailed = checkPackDetailed(a, REQUEST, skills);
    expect(checkPack(a, REQUEST, skills)).toEqual({ pack: detailed.pack, dropped: detailed.dropped.map(({ part, reason }) => ({ part, reason })) });
  });
});

describe("the words and the screen", () => {
  it("PF12: the reviewer's reasons, word for word", () => {
    expect(words.PACK_REASON_WORDS["wrong-language"]).toBe("wrong language");
    expect(words.PACK_REASON_WORDS["points-for-missing"]).toBe("answer points for a missing requirement");
    expect(words.PACK_REASON_WORDS["over-count"]).toBe("more than a full pack holds");
  });
  it("PF13: a question with no points says where to look, on screen and in the file", () => {
    const data: PackData = { request: REQUEST, leftOut: { requirements: 0, lines: 0 }, dropped: [], pack: answer({ questions: [question("How would you start with the figures?", [], 2)] }) };
    const html = renderToStaticMarkup(createElement(PackBody, { title: "T", data, label: words.PACK_LABEL, gapNone: words.PACK_GAP_NONE }));
    expect(html).toContain(words.PACK_NO_OUTLINE);
    expect(packAsText("T", data, words.PACK_LABEL, words.PACK_GAP_NONE)).toContain(`1. How would you start with the figures?\n   ${words.PACK_NO_OUTLINE}\n`);
  });
});

describe("the AI service's error: its type and code are recorded, never its words", () => {
  const reply = (body: unknown, status = 400) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })));
  beforeEach(() => {
    vi.stubEnv("GROQ_MODEL", "openai/gpt-oss-120b");
    vi.stubEnv("GROQ_API_KEY", "fake-key-for-a-test");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("PF14: type, code and the length of the rejected output; the server log has type and code; no word of the message or the output anywhere", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    reply({ error: { message: "MARKER-PACK could not be made", type: "invalid_request_error", code: "json_validate_failed", failed_generation: "MARKER-PACK {" } });
    const thrown = (await writePackForEval(REQUEST).catch((e: unknown) => e)) as { status: number; cut: boolean; service: unknown };
    expect([thrown.status, thrown.cut, thrown.service]).toEqual([502, false, { status: 400, type: "invalid_request_error", code: "json_validate_failed", rejected: 13 }]);
    expect(log.mock.calls).toEqual([["pack: AI service error, status 400, type invalid_request_error, code json_validate_failed"]]);
    expect(JSON.stringify(thrown.service) + JSON.stringify(log.mock.calls)).not.toContain("MARKER");
  });

  it("PF15: a message that names the limit on output tokens marks the answer as cut", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    reply({ error: { message: "max completion tokens reached before generating a valid document", type: "invalid_request_error", code: "json_validate_failed" } });
    await expect(writePackForEval(REQUEST)).rejects.toMatchObject({ cut: true });
  });

  it("PF16: a type or code that is not a short plain word is left out; with neither, the log line is the old one", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    reply({ error: { message: "x", type: "MARKER PACK words", code: { a: 1 } } });
    await expect(writePackForEval(REQUEST)).rejects.toMatchObject({ service: { status: 400 } });
    reply({});
    await expect(writePackForEval(REQUEST)).rejects.toMatchObject({ service: { status: 400 } });
    expect(log.mock.calls).toEqual([["pack: AI service error, status 400"], ["pack: AI service error, status 400"]]);
  });

  it("PF17: the other routes' log lines do not change", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    toReadError(new APICallError({ message: "x", url: "https://example.invalid", requestBodyValues: {}, statusCode: 400, responseBody: JSON.stringify({ error: { type: "invalid_request_error", code: "json_validate_failed" } }) }), "bullets");
    expect(log.mock.calls).toEqual([["bullets: AI service error, status 400"]]);
  });
});
