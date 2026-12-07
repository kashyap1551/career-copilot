import { describe, expect, it } from "vitest";
import { cvLogicalLines } from "@/lib/v2/cvLines";
import { parseAdKey, parsePairKey } from "@/lib/v2/keys";
import type { AdLogistics, CvLogistics } from "@/lib/v2/logisticsRule";
import { withFacts, type PosthocFacts } from "@/scripts/v2/posthocCr53";
import { score, type ModelRun, type Saved } from "@/scripts/v2/day0Main";
import type { Prepared } from "@/scripts/v2/day0Prepare";

// CR-53 part C: the POST HOC rescore of Day 0C's B answers. Those answers were read with the old prompts, so they hold no facts for the logistics rule. The reviewer's CR-52 check of the 13 old rows
// worked out the facts by hand (from the ad keys and the CVs); `withFacts` puts them into a COPY of the saved readings so that the same scoring code can apply the rule. Invented data; hand-worked.
//
// THE AD: "Work on site in Exampletown. Know Excel. Be a good listener." Key: r1 must logistics "Work on site in Exampletown"; r2 must tool "Excel"; r3 must quality "Be a good listener".
// THE CV: L1 "Sam Example, Exampletown", L2 "Used Excel every day", L3 "Chaired a small club". Pair key: r1 met L1, r2 met L2, r3 cant_tell.
// THE MODEL (old prompts): reads R1 (type logistics), R2 (tool), R3 (quality); answers R1 cant_tell (it could not tell), R2 met L2, R3 met L3.
// THE FACTS (the reviewer's, by hand): the CV's place is Exampletown, DE (line L1); the ad's row r1: on site in Exampletown, DE.
// EXPECTED, by hand: without the facts and the rule, R1 is can't tell (key met) and R3 is met (key can't tell): status agrees on 1 of 3. With the logistics rule only: R1 is met (same city): 2 of 3.
// With the quality rule only: R3 is can't tell: 2 of 3. With both: 3 of 3.

const AD = "Work on site in Exampletown. Know Excel. Be a good listener.";
const adKey = parseAdKey("ad: t-1\nlang: en\nkind: junior-product\nread: x\nm|logistics|Work on site in Exampletown\nm|tool|Excel\nm|quality|Be a good listener\n");
const pairKey = parsePairKey("pair: P1\ncv: c\nad: t-1\nr1 met L1\nr2 met L2\nr3 cant_tell\n", adKey);
const lines = cvLogicalLines("Sam Example, Exampletown\nUsed Excel every day\nChaired a small club", { byWidth: false });
const make = (): { p: Prepared; run: ModelRun } => {
  const p = { ads: [{ id: "t-1", text: AD, key: adKey }], cvs: [{ id: "c", lines }] } as unknown as Prepared;
  p.pairs = [{ pair: { id: "P1", cv: "c", ad: "t-1" } as never, key: pairKey, ad: p.ads[0], cv: p.cvs[0] }];
  const saved = (data: unknown): Saved => ({ usage: { inputTokens: 1, outputTokens: 1 }, seconds: 1, repaired: false, limits: {}, data });
  const run: ModelRun = {
    cvs: { c: saved({ location: null, languages: [], education: [], experience: [], projects: [], skills: [] }) },
    ads: { "t-1": saved({ title: null, company: null, requirements: [{ group: "must", type: "logistics", quote: "Work on site in Exampletown", summary: "s" }, { group: "must", type: "tool", quote: "Excel", summary: "s" }, { group: "must", type: "quality", quote: "Be a good listener", summary: "s" }] }) },
    matches: { P1: saved({ results: [{ requirement: "R1", status: "cant_tell", lines: [], quote: null, reason: "r" }, { requirement: "R2", status: "met", lines: ["L2"], quote: "Used Excel", reason: "r" }, { requirement: "R3", status: "met", lines: ["L3"], quote: "Chaired a small club", reason: "r" }] }) },
    costs: [],
  };
  return { p, run };
};
const none: AdLogistics = { kinds: [], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null };
const CV_FACTS: CvLogistics = { place: { city: "Exampletown", region: null, country: "DE", lines: ["L1"] }, availability: [], permits: [] };
const FACTS: PosthocFacts = {
  cvs: { c: CV_FACTS },
  rows: [{ pair: "P1", req: "r1", ad: { ...none, kinds: ["place"], mode: "on_site", places: [{ city: "Exampletown", region: null, country: "DE", nearby: false }] } }],
};
const agree = (p: Prepared, run: ModelRun, rule: Parameters<typeof score>[4]) => score("B", p, run, 0, rule).bars.find((b) => b.name === "Matching: status agrees with the key")!.shown;
const BASE = { cantTell: true, readIds: true } as const;

describe("CR-53 C: the post hoc facts", () => {
  it("PH1: without the facts and the new rules the old answers agree on 1 of 3 rows", () => {
    const { p, run } = make();
    expect(agree(p, run, BASE)).toContain("(1 of 3)");
  });
  it("PH2: with the facts, the logistics rule alone gives 2 of 3, the quality rule alone 2 of 3, and both 3 of 3", () => {
    const { p, run } = make();
    const { run: filled } = withFacts(run, p, FACTS);
    expect(agree(p, filled, { ...BASE, logisticsRule: true })).toContain("(2 of 3)");
    expect(agree(p, filled, { ...BASE, qualityRule: true })).toContain("(2 of 3)");
    expect(agree(p, filled, { ...BASE, logisticsRule: true, qualityRule: true })).toContain("(3 of 3)");
  });
  it("PH3: the saved answers are not changed: the facts go into a copy", () => {
    const { p, run } = make();
    const before = JSON.stringify(run);
    withFacts(run, p, FACTS);
    expect(JSON.stringify(run)).toBe(before);
  });
  it("PH4: the report says, for each row, which requirement of the model's reading it landed on and whether the rule applies (the model typed it logistics)", () => {
    const { p, run } = make();
    expect(withFacts(run, p, FACTS).rows).toEqual([{ pair: "P1", req: "r1", modelRequirement: "R1", modelType: "logistics", ruleApplies: true }]);
  });
  it("PH5: a row the model typed as something else is reported and the rule does not apply to it; a row the model did not find is reported and nothing is filled", () => {
    const { p, run } = make();
    (run.ads["t-1"]!.data as { requirements: { type: string }[] }).requirements[0].type = "experience";
    const typed = withFacts(run, p, FACTS);
    expect(typed.rows[0]).toMatchObject({ modelRequirement: "R1", modelType: "experience", ruleApplies: false });
    expect(agree(p, typed.run, { ...BASE, logisticsRule: true })).toContain("(1 of 3)");
    const gone = make();
    (gone.run.ads["t-1"]!.data as { requirements: { quote: string }[] }).requirements[0].quote = "Something else entirely";
    const out = withFacts(gone.run, gone.p, FACTS);
    expect(out.rows[0]).toEqual({ pair: "P1", req: "r1", modelRequirement: null, modelType: null, ruleApplies: false });
  });
  it("PH6: a row that names a pair or a requirement the set does not have is an error, not a silent skip", () => {
    const { p, run } = make();
    expect(() => withFacts(run, p, { ...FACTS, rows: [{ ...FACTS.rows[0], pair: "P9" }] })).toThrow(/P9/);
    expect(() => withFacts(run, p, { ...FACTS, rows: [{ ...FACTS.rows[0], req: "r9" }] })).toThrow(/r9/);
    expect(() => withFacts(run, p, { ...FACTS, rows: [{ ...FACTS.rows[0], req: "r2" }] })).toThrow(/not a logistics requirement/);
  });
});
