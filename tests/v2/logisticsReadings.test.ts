import { describe, expect, it } from "vitest";
import { checkAdRead, checkMatch } from "@/lib/v2/check";
import { checkMatchWithRule } from "@/lib/v2/cantTellRule";
import { LOGISTICS_REASONS, type AdLogistics, type CvLogistics } from "@/lib/v2/logisticsRule";
import { instructionsHash } from "@/lib/v2/prompts";
import { instructionsHashB } from "@/lib/v2/promptsB";
import { AD_INSTRUCTIONS_E, CV_INSTRUCTIONS_E, instructionsHashE, MATCH_INSTRUCTIONS_E, matchPromptE } from "@/lib/v2/promptsE";
import { adReadSchemaE, cvLogisticsOf, cvReadSchemaE } from "@/lib/v2/schemasE";

// CR-52 part B: the new fields of the two readings, the prompts that ask for them, and the place where the rule meets the matching answer (lib/v2/cantTellRule.ts, option `logistics`).
// No AI call, no network. Every text here is invented.
//
// HAND-WORKED:
//  The ad reading gets a field `logistics` on every requirement: null unless the type is logistics. The CV reading gets `place`, `availability` and `permits`. Groq's strict mode: every field
//  required, `.nullable()` and never `.optional()`.
//  The matching: the model is not shown the logistics requirements and gives no result for them; the code gives each its status. Lines of a met or partly are the CV lines that state the fact; a
//  missing or can't-tell row has none (the convention of lib/v2/check.ts).

const emptyLogistics: AdLogistics = { kinds: [], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null };
const reading = (extra: Record<string, unknown> = {}) => ({
  title: null,
  company: null,
  requirements: [
    { group: "must", type: "tool", quote: "strong Excel", summary: "Excel", logistics: null },
    { group: "must", type: "logistics", quote: "Berlin, 20 hours a week", summary: "Berlin, 20 hours", logistics: { ...emptyLogistics, kinds: ["place", "hours"], mode: "on_site", places: [{ city: "Berlin", region: null, country: "DE", nearby: false }], hoursMin: 20, hoursMax: 20 } },
  ],
  ...extra,
});
const cvRead = () => ({
  location: null,
  languages: [],
  education: [],
  experience: [],
  projects: [],
  skills: [],
  place: { city: "Worms", region: null, country: "DE", lines: ["L1"] },
  availability: [{ hoursMin: 20, hoursMax: 20, start: null, durationWeeks: null, contract: null, otherKind: null, holds: true, lines: ["L2"] }],
  permits: [{ country: "DE", holds: true, lines: ["L3"] }],
});

describe("R1 the two readings carry the new fields (strict: every field required)", () => {
  it("R1a the ad reading: a requirement has `logistics`, null or filled; a missing field or an unknown kind is refused", () => {
    expect(adReadSchemaE.safeParse(reading()).success).toBe(true);
    const noField = reading();
    delete (noField.requirements[0] as Record<string, unknown>).logistics;
    expect(adReadSchemaE.safeParse(noField).success).toBe(false);
    const badKind = reading();
    (badKind.requirements[1].logistics as { kinds: string[] }).kinds = ["salary"];
    expect(adReadSchemaE.safeParse(badKind).success).toBe(false);
    const extra = reading();
    (extra.requirements[1].logistics as Record<string, unknown>).nationality = "x";
    expect(adReadSchemaE.safeParse(extra).success).toBe(false); // no field beyond the rule's
  });
  it("R1b the CV reading: place, availability and permits are required; a field of a nationality or a birthplace does not exist", () => {
    expect(cvReadSchemaE.safeParse(cvRead()).success).toBe(true);
    const noPermits: Record<string, unknown> = cvRead();
    delete noPermits.permits;
    expect(cvReadSchemaE.safeParse(noPermits).success).toBe(false);
    expect(cvReadSchemaE.safeParse({ ...cvRead(), nationality: "x" }).success).toBe(false);
    expect(cvReadSchemaE.safeParse({ ...cvRead(), place: null }).success).toBe(true);
    expect(Object.keys(cvReadSchemaE.shape).sort()).toEqual(["availability", "education", "experience", "languages", "location", "permits", "place", "projects", "skills"]);
  });
  it("R1c cvLogisticsOf takes exactly place, availability and permits from a CV reading", () => {
    const cv = cvLogisticsOf(cvReadSchemaE.parse(cvRead()));
    expect(Object.keys(cv).sort()).toEqual(["availability", "permits", "place"]);
    expect(cv.place?.country).toBe("DE");
    expect(cv.availability[0].lines).toEqual(["L2"]);
  });
  it("R1d checkAdRead keeps the new field on each requirement and still marks a quote that is not in the ad", () => {
    const checked = checkAdRead(adReadSchemaE.parse(reading()), "We want strong Excel. Berlin, 20 hours a week.");
    expect(checked.map((c) => [c.id, c.inAd])).toEqual([["R1", true], ["R2", true]]);
    expect(checked[1].logistics?.kinds).toEqual(["place", "hours"]);
    expect(checked[0].logistics).toBeNull();
  });
});

describe("R2 the prompts: new texts, the first ones untouched", () => {
  it("R2a the earlier hashes do not move: Day 0's (fddb66ae19) and Day 0B's and Day 0C's (005a88c15d)", () => {
    expect(instructionsHash()).toBe("fddb66ae19");
    expect(instructionsHashB()).toBe("005a88c15d");
  });
  it("R2b the new hash is ten hex digits and is not an earlier one", () => {
    expect(instructionsHashE()).toMatch(/^[0-9a-f]{10}$/);
    expect([instructionsHash(), instructionsHashB()]).not.toContain(instructionsHashE());
  });
  it("R2b2 the new hash is pinned (printed by `npm run v2:set2 -- --dry`, written in docs/v2/SET-2-PLAN.md); it moves only when the owner approves a new text", () => {
    expect(instructionsHashE()).toBe("6d8412d24b");
  });
  it("R2c the CV prompt asks for place, availability and permits, and says a nationality, a name, a birthplace, a language or a place of study is not a permit", () => {
    for (const word of ["place:", "availability:", "permits:"]) expect(CV_INSTRUCTIONS_E).toContain(word);
    expect(CV_INSTRUCTIONS_E).toMatch(/nationality, a name, a birthplace, a language or a place of study is not a permit/);
    expect(CV_INSTRUCTIONS_E).toMatch(/Never work out availability from dates of past jobs/);
  });
  it("R2d the ad prompt keeps the Day 0B text and adds the logistics field", () => {
    expect(AD_INSTRUCTIONS_E).toContain("Write every summary in at most 12 words.");
    expect(AD_INSTRUCTIONS_E).toMatch(/Every item has a field logistics/);
    for (const kind of ["place", "hours", "duration", "start", "contract", "permit", "other"]) expect(AD_INSTRUCTIONS_E).toContain(kind);
    expect(AD_INSTRUCTIONS_E).toMatch(/ISO 3166/);
  });
  it("R2e the matching prompt says logistics rows are decided by code and gives the model no such row", () => {
    expect(MATCH_INSTRUCTIONS_E).toMatch(/decided by plain code/);
    expect(MATCH_INSTRUCTIONS_E).not.toMatch(/is met only if a CV line says so; otherwise it is cant_tell/);
    const p = matchPromptE(
      [
        { id: "R1", group: "must", type: "tool", quote: "strong Excel" },
        { id: "R2", group: "must", type: "logistics", quote: "Berlin, 20 hours a week" },
        { id: "R3", group: "nice", type: "tool", quote: "SAP" },
      ],
      [{ id: "L1", text: "Kept sheets in Excel" }] as never,
    );
    expect(p).toContain("R1: [must, tool] strong Excel");
    expect(p).toContain("R3: [nice, tool] SAP");
    expect(p).not.toContain("R2");
    expect(p).not.toContain("Berlin, 20 hours a week");
  });
});

describe("R3 the rule meets the matching answer", () => {
  const lines = [
    { id: "L1", text: "Worked with strong Excel sheets", ...({} as object) },
    { id: "L2", text: "Based in Worms", ...({} as object) },
  ] as never;
  const cv: CvLogistics = { place: { city: "Worms", region: null, country: "DE", lines: ["L2"] }, availability: [], permits: [] };
  const berlin: AdLogistics = { ...emptyLogistics, kinds: ["place"], mode: "on_site", places: [{ city: "Berlin", region: null, country: "DE", nearby: false }] };
  const reqs = [
    { id: "R1", type: "tool" as const, quote: "strong Excel" },
    { id: "R2", type: "logistics" as const, quote: "Berlin", logistics: berlin },
  ];
  const answer = { results: [{ requirement: "R1", status: "met" as const, lines: ["L1"], quote: "strong Excel", reason: "r" }] };
  it("R3a the logistics row has no model result and gets the rule's status, the lines that state the fact and the DRAFT reason", () => {
    const out = checkMatchWithRule(answer, reqs, lines, { logistics: cv });
    expect(out[0]).toMatchObject({ requirement: "R1", status: "met", rule: null });
    expect(out[1]).toMatchObject({ requirement: "R2", status: "partly", lines: ["L2"], rule: "logistics", reason: LOGISTICS_REASONS.partly, refused: null });
  });
  it("R3b a status the model gives for a logistics row is not used", () => {
    const given = { results: [...answer.results, { requirement: "R2", status: "met" as const, lines: ["L2"], quote: "Based in Worms", reason: "r" }] };
    expect(checkMatchWithRule(given, reqs, lines, { logistics: cv })[1].status).toBe("partly");
  });
  it("R3c a missing or can't-tell logistics row carries no lines", () => {
    const abroad: CvLogistics = { ...cv, place: { city: "Paris", region: null, country: "FR", lines: ["L2"] } };
    expect(checkMatchWithRule(answer, reqs, lines, { logistics: abroad })[1]).toMatchObject({ status: "missing", lines: [], rule: "logistics" });
    const silent: CvLogistics = { place: null, availability: [], permits: [] };
    expect(checkMatchWithRule(answer, reqs, lines, { logistics: silent })[1]).toMatchObject({ status: "cant_tell", lines: [], rule: "logistics", reason: LOGISTICS_REASONS.cant_tell });
  });
  it("R3d a logistics requirement the ad reading gave no logistics for is can't tell", () => {
    const bare = [reqs[0], { id: "R2", type: "logistics" as const, quote: "Berlin" }];
    expect(checkMatchWithRule(answer, bare, lines, { logistics: cv })[1]).toMatchObject({ status: "cant_tell", rule: "logistics" });
  });
  it("R3e a requirement that is not logistics is never touched by the rule, whatever it carries", () => {
    const odd = [{ id: "R1", type: "tool" as const, quote: "strong Excel", logistics: berlin }, reqs[1]];
    expect(checkMatchWithRule(answer, odd, lines, { logistics: cv })[0]).toMatchObject({ status: "met", rule: null });
  });
  it("R3f without the option nothing changes: the model's own answer and the check stand, as in Day 0C", () => {
    const off = checkMatchWithRule(answer, reqs, lines);
    expect(off[1]).toMatchObject({ requirement: "R2", status: "cant_tell", rule: null });
    expect(off.map((r) => ({ requirement: r.requirement, asked: r.asked, status: r.status, refused: r.refused, lines: r.lines }))).toEqual(checkMatch(answer, ["R1", "R2"], lines));
  });
});
