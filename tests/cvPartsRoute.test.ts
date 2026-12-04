import { beforeEach, describe, expect, it, vi } from "vitest";

// EC-7: a later part of a long CV is sent with the page's own line numbers. /api/cv takes an optional first line number; the reader numbers the
// lines from it and checks the answer against it. generateText is fake: no AI call. Invented lines.
//
// HAND-WORKED: no first line: the reader is called with the lines only, as today. firstLine 41: called with (lines, 41); the prompt reads
// "41: first line", "42: second line"; an answer citing line 42 is kept as line 42. A bad first line: 400 "Invalid request.", no call.

const generateText = vi.fn();
vi.mock("ai", async (importActual) => {
  const actual = await importActual<typeof import("ai")>();
  return { ...actual, generateText: (...args: unknown[]) => generateText(...args) };
});
vi.mock("@/lib/ai/model", () => ({
  getModel: () => "fake-model",
  MissingSettingError: class extends Error {},
}));

import { POST } from "@/app/api/cv/route";

const post = (body: unknown) => POST(new Request("http://localhost/api/cv", { method: "POST", body: JSON.stringify(body) }));
const prompt = () => (generateText.mock.calls[0][0] as { prompt: string }).prompt;
const LINES = ["first line", "Wrote SQL queries"];

beforeEach(() => {
  generateText.mockReset();
  generateText.mockResolvedValue({ output: { skills: [{ name: "SQL", line: 42, quote: "Wrote SQL queries" }] }, usage: { inputTokens: 1, outputTokens: 1 }, response: { headers: {} } });
});

describe("EC-7: /api/cv with a first line number", () => {
  it("PR1: without it the prompt is numbered from 1, as today", async () => {
    await post({ lines: LINES });
    expect(prompt()).toBe("Read this CV.\n\n<cv>\n1: first line\n2: Wrote SQL queries\n</cv>");
  });

  it("PR2: with 41 the prompt is numbered from 41 and a cited line 42 is kept as 42", async () => {
    const res = await post({ lines: LINES, firstLine: 41 });
    expect(res.status).toBe(200);
    expect(prompt()).toBe("Read this CV.\n\n<cv>\n41: first line\n42: Wrote SQL queries\n</cv>");
    expect((await res.json()).skills.map((s: { line: number }) => s.line)).toEqual([42]);
  });

  it("PR3: a bad first line is refused with no call", async () => {
    for (const firstLine of [0, 2.5, "41", 400]) {
      const res = await post({ lines: LINES, firstLine });
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe("Invalid request.");
    }
    expect(generateText).not.toHaveBeenCalled();
  });
});
