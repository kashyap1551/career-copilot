import { describe, expect, it } from "vitest";
import { estimateInput } from "@/lib/v2/budget";
import { GROUP_INSTRUCTIONS, groupPrompt } from "@/lib/v2/market/group";
import { groupCost, QUOTE_CHARS, SUMMARY_CHARS } from "@/scripts/market/groupCostMain";

// CR-100: the cost of one grouping pass. The arithmetic is worked out by hand for one small case.

describe("CR-100 C: the cost of one pass", () => {
  it("C1: one ad of one requirement: the input is the instructions and the prompt as the code builds them, plus the allowance; the cost is tokens times Sonnet's price", () => {
    const c = groupCost(1, 1);
    const prompt = groupPrompt([{ id: "a1", requirements: [{ id: "R1", type: "tool", summary: "s".repeat(SUMMARY_CHARS), quote: "q".repeat(QUOTE_CHARS) }] }]);
    expect(c.inputTokens).toBe(estimateInput(GROUP_INSTRUCTIONS.length + prompt.length) + 1500);
    // 1 requirement: 1 group (0.6 rounded up); (14 + 1 * 48 + 1 * 6) / 3 = 22.67, so 23 tokens out
    expect(c.outputTokens).toBe(23);
    // $2 and $10 a million tokens, in millionths of a dollar
    expect(c.likelyMicro).toBe(c.inputTokens * 2 + 23 * 10);
    expect(c.worstMicro).toBe(c.inputTokens * 2 + 8000 * 10);
  });
  it("C2: more ads cost more, and the pass for 50 ads of 8 requirements stays under the limits of a request", () => {
    expect(groupCost(25, 5).likelyMicro).toBeGreaterThan(groupCost(10, 5).likelyMicro);
    expect(groupCost(50, 8).requirements).toBe(400);
    expect(groupCost(50, 8).requirements).toBeLessThanOrEqual(600);
    expect(groupCost(50, 8).outputTokens).toBeLessThan(8000);
  });
});
