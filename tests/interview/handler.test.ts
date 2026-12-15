import { describe, expect, it } from "vitest";
import type { Generate } from "@/lib/v2/callModel";
import { handleInterview } from "@/lib/v2/interview/handler";
import type { MarketDeps } from "@/lib/v2/market/handler";
import { DailyCap } from "@/lib/v2/live/dailyCap";

// CR-90: the one request of interview prep, with a stand-in for the AI. No network. Invented words only.

const ON = { V2_ENABLED: "true", MARKET_ENABLED: "true", INTERVIEW_ENABLED: "true", OPENROUTER_API_KEY: "invented" };
const BODY = {
  title: "Reporting Analyst",
  lines: ["INVENTEDLINE wrote SQL queries"],
  targets: [{ id: "R1", group: "must", status: "met", quote: "Good SQL INVENTEDAD", summary: "SQL" }],
};
const ANSWER = { items: [{ slot: "Q1", question: "How do you check an SQL query?", outline: [{ line: "L1", quote: "SQL queries", say: "Describe what they were for" }] }] };

function world(env: Record<string, string> = ON, output: unknown = ANSWER) {
  const asked: Parameters<Generate>[0][] = [];
  const logs: string[] = [];
  const deps: MarketDeps = {
    env,
    generate: async (args) => {
      asked.push(args);
      return { output, usage: { inputTokens: 1000, outputTokens: 500 } };
    },
    cap: new DailyCap(),
    access: () => null,
    log: (l) => logs.push(l),
    clock: () => 0,
  };
  return { deps, asked, logs };
}
const post = (body: unknown) => new Request("http://test.example/api/v2/interview", { method: "POST", body: JSON.stringify(body) });

describe("CR-90: POST /api/v2/interview", () => {
  it("H1: without its switch there is no such request, and nothing is asked", async () => {
    const w = world({ ...ON, INTERVIEW_ENABLED: "false" });
    expect((await handleInterview(post(BODY), w.deps)).status).toBe(404);
    expect(w.asked).toEqual([]);
  });
  it.each([
    ["no targets", { ...BODY, targets: [] }],
    ["more than 8 targets", { ...BODY, targets: Array(9).fill(BODY.targets[0]) }],
    ["a status that is never asked about", { ...BODY, targets: [{ ...BODY.targets[0], status: "cant_tell" }] }],
    ["an extra field", { ...BODY, name: "x" }],
  ])("H2: %s is refused before anything is spent", async (_, body) => {
    const w = world();
    expect((await handleInterview(post(body), w.deps)).status).toBe(400);
    expect(w.asked).toEqual([]);
  });
  it("H3: one call, checked by code, and one log line with no word of the CV or the ad", async () => {
    const w = world();
    const res = await handleInterview(post(BODY), w.deps);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const out = await res.json();
    expect(out.items).toHaveLength(1);
    expect(out.items[0].outline).toEqual([{ id: "L1", text: "INVENTEDLINE wrote SQL queries", say: "Describe what they were for" }]);
    expect([out.asked, out.dropped, out.rejected]).toEqual([8, 7, 0]);
    expect(w.asked.map((a) => [a.step, a.model.id, a.maxOutputTokens])).toEqual([["interviewPrep", "anthropic/claude-sonnet-5.5", 6000]]);
    expect(w.logs).toHaveLength(1);
    expect(w.logs[0]).not.toContain("INVENTED");
    expect(JSON.parse(w.logs[0])).toMatchObject({ event: "ai-call", step: "interviewPrep", ok: true, inputTokens: 1000, outputTokens: 500, costUsd: 0.007 });
  });
  it("H4: the day's cap stops the next request", async () => {
    const w = world({ ...ON, INTERVIEW_DAILY_CAP: "1" });
    expect((await handleInterview(post(BODY), w.deps)).status).toBe(200);
    expect((await handleInterview(post(BODY), w.deps)).status).toBe(429);
    expect(w.asked).toHaveLength(1);
  });
});
