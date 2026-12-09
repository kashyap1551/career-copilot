import { describe, expect, it } from "vitest";
import { verdictOf, type Finding } from "../smoke/findings";

// CR-76: the verdict of `npm run smoke:live`, worked by hand before the code: a failed "block" check is DO NOT SHIP; only failed "fix" checks is SHIP WITH FIXES; all passed is SHIP; no check at all proves nothing, so DO NOT SHIP.
const f = (check: string, ok: boolean, severity: Finding["severity"], project = "desktop"): Finding => ({ project, check, severity, ok, evidence: "e" });

describe("CR-76: the live smoke verdict", () => {
  it("SV1: nothing ran: DO NOT SHIP", () => {
    expect(verdictOf([]).verdict).toBe("DO NOT SHIP");
  });
  it("SV2: all passed: SHIP, with the count", () => {
    expect(verdictOf([f("a", true, "block"), f("b", true, "fix")])).toEqual({ verdict: "SHIP", reason: "all 2 checks passed, at both sizes" });
  });
  it("SV3: only a fix check failed: SHIP WITH FIXES, and it is named", () => {
    const v = verdictOf([f("a", true, "block"), f("words", false, "fix", "phone")]);
    expect(v.verdict).toBe("SHIP WITH FIXES");
    expect(v.reason).toContain("words (phone)");
  });
  it("SV4: a block check failed (even with a fix check failed too): DO NOT SHIP, and it is named", () => {
    const v = verdictOf([f("status 200", false, "block"), f("words", false, "fix")]);
    expect(v.verdict).toBe("DO NOT SHIP");
    expect(v.reason).toContain("status 200 (desktop)");
  });
});
