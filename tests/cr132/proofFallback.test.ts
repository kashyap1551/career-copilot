// CR-132 (part 5), written before lib/v2/live/proofFallback.ts. Findings F6 and F7: advice and interview prep said "No line of your CV is shown for this one" where the result above showed
// the line the check used. THE RULE: where the advice has no closest line, or a question has no point, the check's own CV lines for that requirement are shown. Nothing else is added: the
// line is the CV's own, with no hint. By hand, below.
import { describe, expect, it } from "vitest";
import { withCheckLines, withCheckPoints } from "@/lib/v2/live/proofFallback";

const L2 = { id: "L2", text: "invented line two" };
const L3 = { id: "L3", text: "invented line three" };
const rows = [{ id: "R1", lines: [L3] }, { id: "R2", lines: [] }, { id: "R3", lines: [L2, L3] }];

describe("CR-132: the check's own lines", () => {
  it("PF1: advice without a closest line takes the first line of the check; one that has a line keeps it; a missing requirement stays without", () => {
    const items = [{ id: "R3", closest: null }, { id: "R1", closest: L2 }, { id: "R2", closest: null }, { id: "R9", closest: null }];
    expect(withCheckLines(items, rows).map((i) => i.closest)).toEqual([L2, L2, null, null]);
  });
  it("PF2: a question without a point gets the check's lines as points with no hint, at most four; one with a point keeps its own", () => {
    const own = [{ id: "L2", text: "invented line two", say: "Describe two" }];
    const items = [{ requirement: "R3", outline: [] }, { requirement: "R1", outline: own }, { requirement: "R2", outline: [] }];
    expect(withCheckPoints(items, rows).map((i) => i.outline)).toEqual([[{ ...L2, say: null }, { ...L3, say: null }], own, []]);
    const many = [{ id: "R4", lines: [1, 2, 3, 4, 5].map((n) => ({ id: `L${n}`, text: `invented ${n}` })) }];
    expect(withCheckPoints([{ requirement: "R4", outline: [] }], many)[0].outline).toHaveLength(4);
  });
});
