import { describe, expect, it } from "vitest";
import * as W from "@/lib/v2/market/wording";

// CR-100: the sentences of the grouping, typed here by hand, with a number never without its noun. DRAFT until the owner approves them (docs/market/WORDS-TO-APPROVE.md).

describe("CR-100 W: the grouping's sentences", () => {
  it("W1: fixed sentences", () => {
    expect(W.MARKET_GROUP_BUTTON).toBe("Group the skills");
    expect(W.MARKET_GROUP_BUSY).toBe("Grouping…");
    expect(W.MARKET_GROUP_SENDS).toBe("Grouping sends the AI the requirement lines of all your saved ads, not your CV. The AI says what each line is about and puts the same skill from different ads into one group. Code checks its answer and does the counting.");
    expect(W.MARKET_GROUP_TOO_LONG).toBe("The requirements of your saved ads are too long to group. Remove an ad and try again.");
  });
  it("W2: how many ads are waiting, and how many were grouped", () => {
    expect(W.MARKET_GROUP_WAITING(1)).toBe("1 ad is not grouped yet.");
    expect(W.MARKET_GROUP_WAITING(3)).toBe("3 ads are not grouped yet.");
    expect(W.MARKET_GROUP_DONE(1, 1)).toBe("1 ad grouped into 1 skill.");
    expect(W.MARKET_GROUP_DONE(8, 12)).toBe("8 ads grouped into 12 skills.");
  });
  it("W3: what failed the checks is said, and nothing is said when nothing failed", () => {
    expect(W.MARKET_GROUP_LEFT_OUT({ twice: 0, left: 0, unnamed: 0 })).toBeNull();
    expect(W.MARKET_GROUP_LEFT_OUT({ twice: 1, left: 2, unnamed: 0 })).toBe("The AI’s answer did not pass every check. Left out of the skill counts: 1 requirement in two groups or with two types, 2 requirements with no type or in no group.");
    expect(W.MARKET_GROUP_LEFT_OUT({ twice: 0, left: 0, unnamed: 1 })).toBe("The AI’s answer did not pass every check. Left out of the skill counts: 1 requirement with a skill name that cannot be shown.");
    expect(W.MARKET_GROUP_IGNORED(1)).toBe("The AI also listed 1 requirement that is not in your ads. It was ignored.");
    expect(W.MARKET_GROUP_IGNORED(2)).toBe("The AI also listed 2 requirements that are not in your ads. They were ignored.");
  });
});
