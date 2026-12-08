import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { maxDuration } from "@/app/api/v2/check/route";
import { checkAccess } from "@/lib/ai/accessCode";
import { ACCESS_HEADER } from "@/lib/ai/accessMessages";
import { MAX_CV_CHARS } from "@/lib/cv/limits";
import { MAX_AD_CHARS } from "@/lib/schemas/job";
import { V2_MAX_AD_CHARS, V2_MAX_CV_CHARS } from "@/lib/v2/live/config";
import { DailyCap } from "@/lib/v2/live/dailyCap";
import { handleCheck } from "@/lib/v2/live/handler";
import { LIVE_AD_TOO_LONG, LIVE_CV_TOO_LONG } from "@/lib/v2/live/wording";
import { AD_TEXT, CV_LINES, standIn } from "./standIns";

// CR-61b B: version 2 takes a CV of at most 8,000 characters and an ad of at most 8,000. Written before the code.
// HAND-WORKED: a CV is counted as the page counts it, the sum of its lines: 80 lines of 100 are 8,000, one character more is 8,001. An ad is counted without the spaces and empty lines around it, as
// the server has always read it. A longer one is turned away with status 413 and the page's own words, before any request to the AI, and it uses nothing of the day's cap. Version 1's limits stay.

const CODE = "invented-access-code-123";
const cvOf = (chars: number) => {
  const lines = Array.from({ length: Math.floor(chars / 100) }, () => "kept made-up records ".repeat(6).slice(0, 99) + ".");
  if (chars % 100) lines.push("x".repeat(chars % 100));
  return lines;
};
const adOf = (chars: number) => "made-up advertisement ".repeat(2000).slice(0, chars - 1) + ".";

async function send(body: unknown) {
  const s = standIn();
  const cap = new DailyCap(() => 0);
  const logged: string[] = [];
  const request = new Request("http://localhost/api/v2/check", { method: "POST", headers: { "content-type": "application/json", [ACCESS_HEADER]: CODE }, body: JSON.stringify(body) });
  const res = await handleCheck(request, { env: { V2_ENABLED: "true", OPENROUTER_API_KEY: "test-key-not-real" }, generate: s.generate, cap, access: checkAccess, log: (l) => logged.push(l), now: () => new Date(0) });
  return { status: res.status, error: ((await res.json()) as { error?: string }).error, calls: s.calls.length, used: cap.take(5).used - 1, logged };
}

beforeEach(() => {
  vi.stubEnv("ACCESS_CODE", CODE);
  vi.stubEnv("AI_ENABLED", "");
  vi.stubEnv("NODE_ENV", "production");
});
afterEach(() => vi.unstubAllEnvs());

describe("CR-61b B: the two limits", () => {
  it("SL1: 8,000 and 8,000 for version 2; version 1 keeps 12,000 and 20,000", () => {
    expect([V2_MAX_CV_CHARS, V2_MAX_AD_CHARS]).toEqual([8_000, 8_000]);
    expect([MAX_CV_CHARS, MAX_AD_CHARS]).toEqual([12_000, 20_000]);
  });
  it("SL2: the words are the page's own, with version 2's limits", () => {
    expect(LIVE_CV_TOO_LONG(8_001)).toBe("Too long: 8,001 of 8,000 characters.");
    expect(LIVE_AD_TOO_LONG).toBe("This ad is too long. The limit is 8,000 characters.");
  });
});

describe("CR-61b B: the server", () => {
  it("SL3: a CV of 8,000 characters is checked (four calls)", async () => {
    expect(cvOf(8000).join("")).toHaveLength(8000);
    expect(await send({ lines: cvOf(8000), adText: AD_TEXT })).toMatchObject({ status: 200, calls: 4, used: 1 });
  });
  it("SL4: 8,001 is refused with 413, with no call, nothing of the day's cap and nothing in the log", async () => {
    expect(await send({ lines: cvOf(8001), adText: AD_TEXT })).toEqual({ status: 413, error: "Too long: 8,001 of 8,000 characters.", calls: 0, used: 0, logged: [] });
  });
  it("SL5: an ad of 8,000 characters is checked, also with empty lines around it", async () => {
    expect(await send({ lines: CV_LINES, adText: adOf(8000) })).toMatchObject({ status: 200, calls: 4 });
    expect(await send({ lines: CV_LINES, adText: `\n\n${adOf(8000)}\n\n` })).toMatchObject({ status: 200, calls: 4 });
  });
  it("SL6: an ad of 8,001 is refused with 413, with no call", async () => {
    expect(await send({ lines: CV_LINES, adText: adOf(8001) })).toEqual({ status: 413, error: "This ad is too long. The limit is 8,000 characters.", calls: 0, used: 0, logged: [] });
  });
  it("SL7: over version 1's limits too, the answer names version 2's limit, not 12,000 or 20,000", async () => {
    expect(await send({ lines: cvOf(13_000), adText: AD_TEXT })).toMatchObject({ status: 413, error: "Too long: 13,000 of 8,000 characters.", calls: 0 });
    expect(await send({ lines: CV_LINES, adText: adOf(21_000) })).toMatchObject({ status: 413, error: "This ad is too long. The limit is 8,000 characters.", calls: 0 });
  });
});

// the browser test of the page is V2L-6 (e2e/v2live.e2e.ts)
describe("CR-61b B: the page", () => {
  const src = readFileSync(join(process.cwd(), "app/v2/V2Live.tsx"), "utf8");
  it("SL8: the page counts against version 2's limits and shows the same two sentences, and imports neither of version 1's", () => {
    expect(src).toContain("sentChars > V2_MAX_CV_CHARS");
    expect(src).toContain("L.LIVE_CV_TOO_LONG(sentChars)");
    expect(src).toContain("adText.trim().length > V2_MAX_AD_CHARS");
    expect(src).toContain("L.LIVE_AD_TOO_LONG");
    expect(src).not.toMatch(/\bMAX_CV_CHARS\b|\bMAX_AD_CHARS\b/);
  });
});

// CR-61b C: by hand, with SET-2's slowest time per answer token (cv 6.7, ad 7.1, match 7.2 milliseconds) and one repair on the largest step, the ad: its first answer cut at 6,500 (46.2 s), the repair
// 4,871 (34.6 s), cv 5,083 (34.1 s), cvfacts 1,880 (12.6 s), match 3,588 (25.8 s): 153.3 s; x 1.5 = 230; up to 30: 240. At most 300 (Vercel Hobby).
describe("CR-61b C: the time", () => {
  it("SL9: the check route may run 240 seconds", () => {
    expect(maxDuration).toBe(240);
  });
});
