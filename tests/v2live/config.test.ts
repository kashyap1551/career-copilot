import { describe, expect, it } from "vitest";
import {
  CREDITS_USED_UP,
  DAILY_CAP_DEFAULT,
  dailyCheckCap,
  ENDPOINTS_READ_ON,
  LIVE_DEFAULT_MODEL,
  liveEnabled,
  liveModelId,
  LIVE_OUT,
  PINNED_ENDPOINTS,
  PROVIDER_OPTIONS,
  SAFE_PARAMETERS,
} from "@/lib/v2/live/config";

// CR-54 part C: the switch, the model, the daily cap and the pinned facts about the model's OpenRouter endpoints. Expectations are worked by hand.

describe("CR-54 C: the switch and the settings", () => {
  it("LC1: V2_ENABLED is on only for the word true (any case, spaces allowed); unset or anything else is off", () => {
    expect(liveEnabled({})).toBe(false);
    expect(liveEnabled({ V2_ENABLED: "" })).toBe(false);
    expect(liveEnabled({ V2_ENABLED: "false" })).toBe(false);
    expect(liveEnabled({ V2_ENABLED: "1" })).toBe(false);
    expect(liveEnabled({ V2_ENABLED: "yes" })).toBe(false);
    expect(liveEnabled({ V2_ENABLED: "true" })).toBe(true);
    expect(liveEnabled({ V2_ENABLED: " TRUE " })).toBe(true);
  });
  it("LC2: the model is V2_MODEL, else claude-sonnet-5.5 through OpenRouter", () => {
    expect(LIVE_DEFAULT_MODEL).toBe("anthropic/claude-sonnet-5.5");
    expect(liveModelId({})).toBe("anthropic/claude-sonnet-5.5");
    expect(liveModelId({ V2_MODEL: "  " })).toBe("anthropic/claude-sonnet-5.5");
    expect(liveModelId({ V2_MODEL: " anthropic/claude-haiku-5.5 " })).toBe("anthropic/claude-haiku-5.5");
  });
  it("LC3: the daily cap of checks is V2_DAILY_CHECK_CAP, default 20; a value that is not a whole number of 0 or more gives the default", () => {
    expect(DAILY_CAP_DEFAULT).toBe(20);
    expect(dailyCheckCap({})).toBe(20);
    expect(dailyCheckCap({ V2_DAILY_CHECK_CAP: "5" })).toBe(5);
    expect(dailyCheckCap({ V2_DAILY_CHECK_CAP: " 7 " })).toBe(7);
    expect(dailyCheckCap({ V2_DAILY_CHECK_CAP: "0" })).toBe(0);
    for (const bad of ["", "abc", "-3", "2.5", "1e3", "NaN"]) expect(dailyCheckCap({ V2_DAILY_CHECK_CAP: bad }), bad).toBe(20);
  });
  it("LC4: every request carries data_collection deny, zdr true and require_parameters true, and nothing else is chosen here", () => {
    expect(PROVIDER_OPTIONS).toEqual({ data_collection: "deny", zdr: true, require_parameters: true });
  });
  it("LC5: the words of the credits stop are the owner's, exactly", () => {
    expect(CREDITS_USED_UP).toBe("The AI credits for this site are used up for now. Try again later.");
  });
});

// The endpoints of anthropic/claude-sonnet-5.5, as OpenRouter's public list showed them on 2026-12-07 (read by Claude Code, no key, no text of anyone's). Worked by hand from that list:
//  Google (google-vertex/global), Amazon Bedrock, Azure, Claude Platform on AWS and Anthropic list these in common: max_tokens, response_format, stop, tool_choice, tools, reasoning, include_reasoning,
//  reasoning_effort, verbosity. NOT in common: structured_outputs (Bedrock and Claude Platform on AWS lack it), max_completion_tokens (only Azure), temperature, seed, top_p (none lists them).
//  The Zero Data Retention list of the same day holds two endpoints of this model: Google and Amazon Bedrock.
describe("CR-54 C: the pinned endpoints list of the default model", () => {
  it("LC6: read on 2026-12-07, five endpoints, two of them with Zero Data Retention", () => {
    expect(ENDPOINTS_READ_ON).toBe("2026-12-07");
    expect(PINNED_ENDPOINTS.map((e) => e.provider)).toEqual(["Google", "Amazon Bedrock", "Azure", "Claude Platform on AWS", "Anthropic"]);
    expect(PINNED_ENDPOINTS.filter((e) => e.zdr).map((e) => e.provider)).toEqual(["Google", "Amazon Bedrock"]);
  });
  it("LC7: the safe parameters are exactly those every ZDR endpoint lists, and they are max_tokens and response_format among them", () => {
    const zdr = PINNED_ENDPOINTS.filter((e) => e.zdr);
    const common = zdr[0].parameters.filter((p) => zdr.every((e) => e.parameters.includes(p)));
    expect(common).toContain("max_tokens");
    expect(common).toContain("response_format");
    expect(common).not.toContain("structured_outputs"); // Bedrock does not list it
    for (const p of SAFE_PARAMETERS) expect(common, p).toContain(p);
    expect([...SAFE_PARAMETERS].sort()).toEqual(["max_tokens", "response_format"]);
  });
  it("LC8: no endpoint lists temperature, seed or top_p, so a request must not carry them", () => {
    for (const e of PINNED_ENDPOINTS) for (const p of ["temperature", "seed", "top_p"]) expect(e.parameters, `${e.provider} ${p}`).not.toContain(p);
  });
});

// CR-61 B.2: the room of the two CV calls fits a CV of 8,000 characters with 25% to spare, rounded up to 500. Characters are counted as the page counts them: the sum of the CV's lines.
// By hand, from SET-2's saved answers (numbers only):
//   "cv": the owner's CV, 3,554 characters, wrote 2,258 tokens. 2,258 x 8,000 / 3,554 = 5,083; x 1.25 = 6,354; up to 500: 6,500.
//   "cvfacts": the most per character is cv-x's, 860 characters, 202 tokens. 202 x 8,000 / 860 = 1,880; x 1.25 = 2,350; up to 500: 2,500.
// CR-61b B.2: the same rule for the ad step. SET-2's longest ad, 6,664 characters, wrote 4,057 tokens. 4,057 x 8,000 / 6,664 = 4,871; x 1.25 = 6,088; up to 500: 6,500.
// The matching: CR-61b keeps 3,500 "unless SET-2's answers show it is short". They do: the same longest ad's matching wrote 2,988; 2,988 x 8,000 / 6,664 = 3,588 (rounded up), over 3,500; x 1.25 = 4,485; up to 500: 4,500.
describe("CR-61 B: the room for the answers", () => {
  it("LC9: cv 6,500, cvfacts 2,500, ad 6,500 and match 4,500", () => {
    expect(LIVE_OUT).toEqual({ cv: 6500, cvfacts: 2500, ad: 6500, match: 4500 });
  });
});
