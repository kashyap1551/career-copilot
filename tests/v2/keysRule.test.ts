import { describe, expect, it } from "vitest";
import { parseAdKey, parsePairKey } from "@/lib/v2/keys";
import { keyRuleFindings } from "@/lib/v2/keysRule";

// CR-45c part B: the rule the answer keys must follow, the same as the B prompts: "can't tell" is only for what a CV cannot show (a quality, an interest, availability that is
// not stated). For a skill, tool, degree, language or experience, "not on the CV" is "missing" (or "partly" when something related is there).
// A made-up ad and pair key; no fixture text.
//
// HAND-WORKED: 7 requirements.
//   r1 must tool         cant_tell  -> a BREAK (a tool is on a CV or it is not)
//   r2 must quality      cant_tell  -> allowed (a quality)
//   r3 must logistics    cant_tell  -> TO READ (allowed only if the CV does not state the fact: hours, start, place, permit)
//   r4 task experience   cant_tell  -> a BREAK
//   r5 must language     cant_tell  -> a BREAK
//   r6 must education    met L2     -> nothing
//   r7 nice tool         missing    -> nothing
const AD = parseAdKey(["ad: x-1", "lang: en", "kind: dev", "read: made up", "m|tool|alpha", "m|quality|beta", "m|logistics|gamma", "t|experience|delta", "m|language|epsilon", "m|education|zeta", "n|tool|eta"].join("\n"));
const PAIR = (rows: string[]) => parsePairKey(["pair: Z1", "cv: dev", "ad: x-1", ...rows].join("\n"), AD);

describe("CR-45c the key rule", () => {
  it("R1: a can't tell on a tool, experience, education or language is a break; on a quality it is allowed; on logistics it is to be read", () => {
    const key = PAIR(["r1 cant_tell", "r2 cant_tell", "r3 cant_tell", "r4 cant_tell", "r5 cant_tell", "r6 met L2", "r7 missing"]);
    expect(keyRuleFindings(AD, key).map((f) => [f.requirement, f.kind])).toEqual([["r1", "break"], ["r3", "read"], ["r4", "break"], ["r5", "break"]]);
  });

  it("R2: a key that follows the rule gives nothing", () => {
    expect(keyRuleFindings(AD, PAIR(["r1 missing", "r2 cant_tell", "r3 met L1", "r4 partly L2", "r5 met L3", "r6 met L2", "r7 missing"]))).toEqual([]);
  });

  it("R3: a finding names the pair, the requirement, its group and type, and never its words", () => {
    const f = keyRuleFindings(AD, PAIR(["r1 cant_tell", "r2 met L1", "r3 met L1", "r4 met L1", "r5 met L1", "r6 met L1", "r7 met L1"]));
    expect(f).toEqual([{ pair: "Z1", requirement: "r1", group: "must", type: "tool", kind: "break" }]);
  });
});
