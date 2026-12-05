import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { capturePackRequestBody } from "@/lib/ai/packRequestBody";
import { formatPackInput, INSTRUCTIONS_PACK, PACK_SETTINGS, writePack } from "@/lib/ai/writePack";
import { GERMAN, REQUEST } from "./support/packWorld";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md sections 3 and 6): what the model is shown and with which settings. No AI call: fetch is a fake. The layout is
// written out by hand.

beforeEach(() => {
  vi.stubEnv("GROQ_MODEL", "openai/gpt-oss-120b");
  vi.stubEnv("GROQ_API_KEY", "fake-key-for-a-test");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("CR-32 what the model is shown", () => {
  it("PA1: the title and company, the requirements with the report's verdicts and lines, the CV lines with their numbers", () => {
    expect(formatPackInput(REQUEST)).toBe(
      [
        "Job: Report Analyst at Imaginary Harbour Ltd",
        "Language: English", // CR-33
        "",
        "Requirements:",
        'R1 | must | met | CV line 3 | "You write SQL queries."',
        'R2 | must | missing | no CV line | "You know Power BI."',
        'R3 | must | partly | CV line 4 | "You present figures."',
        'R4 | nice | missing | no CV line | "Tableau is a plus."',
        "",
        "CV lines:",
        '3 | "Wrote SQL queries for the weekly report"',
        '4 | "Helped prepare 12 monthly charts for the team"',
      ].join("\n"),
    );
  });

  it("PA1b: a German ad: the language and the form of address stand under the job (CR-33)", () => {
    expect(formatPackInput(GERMAN).split("\n").slice(0, 4)).toEqual(["Job: Berichtsanalyst at Erfundene Hafen GmbH", "Language: German", "Form of address: du", ""]);
  });

  it("PA2: no company; two cited lines; 'could not judge'; a double quote inside a text becomes a single one", () => {
    const t = formatPackInput({ ...REQUEST, company: "", requirements: [{ id: 1, text: 'You know "lean" work.', importance: "nice", result: "unjudged", lines: [] }, { id: 2, text: "Both.", importance: "must", result: "met", lines: [3, 4] }] });
    expect(t.split("\n")[0]).toBe("Job: Report Analyst");
    expect(t).toContain("R1 | nice | could not judge | no CV line | \"You know 'lean' work.\"");
    expect(t).toContain('R2 | must | met | CV lines 3, 4 | "Both."');
  });
});

describe("CR-32 the settings of the one call", () => {
  it("PA3: low reasoning effort, at most 3,500 output tokens, no automatic retry", () => {
    expect(PACK_SETTINGS).toEqual({ temperature: 0, seed: 20261205, providerOptions: { groq: { reasoningEffort: "low" } }, maxOutputTokens: 3500, maxRetries: 0 });
  });

  it("PA4: the request that would be sent says so", async () => {
    const body = (await capturePackRequestBody()) as { model: string; reasoning_effort: string; max_completion_tokens?: number; max_tokens?: number; temperature: number; response_format: { type: string; json_schema: { strict: boolean } } };
    expect([body.model, body.reasoning_effort, body.max_completion_tokens ?? body.max_tokens, body.temperature]).toEqual(["openai/gpt-oss-120b", "low", 3500, 0]);
    expect([body.response_format.type, body.response_format.json_schema.strict]).toEqual(["json_schema", true]);
    expect(JSON.stringify(body)).toContain(JSON.stringify(INSTRUCTIONS_PACK).slice(1, 120));
  });

  it("PA5: a busy service is asked ONCE: no retry, and the answer is the busy message with status 429", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const busy = vi.fn(async () => new Response(JSON.stringify({ error: { message: "slow down" } }), { status: 429, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", busy);
    await expect(writePack(REQUEST)).rejects.toMatchObject({ status: 429, message: "The AI service is busy right now. Please try again in a minute." });
    expect(busy).toHaveBeenCalledTimes(1);
  });

  it("PA6: an answer is checked by code before it comes back; an unreadable one is the shape message", async () => {
    const reply = (content: string) => new Response(JSON.stringify({ id: "x", object: "chat.completion", created: 1, model: "m", choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }], usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 } }), { status: 200, headers: { "content-type": "application/json" } });
    vi.stubGlobal("fetch", vi.fn(async () => reply(JSON.stringify({ questions: [], gaps: [], ask: ["What does a week look like?", "Do you use Python?"], whyMe: [] }))));
    const out = await writePack(REQUEST);
    expect(out.pack.ask).toEqual(["What does a week look like?"]);
    expect(out.dropped).toEqual([{ part: "ask", reason: "new-skill" }]);
    expect(out.usage).toEqual({ inputTokens: 10, outputTokens: 20 });
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => reply("not json")));
    await expect(writePack(REQUEST)).rejects.toMatchObject({ status: 502, message: "The AI answered, but not in the expected shape. Please try again." });
  });
});
