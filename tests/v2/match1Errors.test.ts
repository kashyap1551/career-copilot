import { describe, expect, it } from "vitest";
import { CAUSES49, causeOf49, countsByCause, renderMatch1Section, withSection49, SECTION49_HEADING, type Detail } from "@/lib/v2/match1Errors";

// CR-49 part C: the disagreements of the fresh MATCH-1 run of Qwen, each with one cause. Pure code over rows (pair, requirement id, type, statuses, line ids): no AI, no words from an ad or a CV.
//
// HAND-WORKED. The causes, first that fits:
//  1. bad-citation: the check refused the model's citation (status "unconfirmed"): "the cited line does not hold the evidence".
//  2. cant-tell-cited: the model's "can't tell" that cites a line that exists, kept by the rule (rule "cited-kept").
//  3. key?: the model says met or partly, the key says missing or can't tell (the key names no line), so every line the model cites is one the key did not name. May be the key's mistake.
//  4. met-vs-partly: key met and model partly, or key partly and model met.
//  5. partly-vs-missing: key partly and model missing (key missing and model partly is rule 3).
//  6. other: anything left (key met and model missing; the key's can't tell against missing; the model's can't tell with no line, for logistics or a quality ...), with its own key -> model label.
// Rows that agree have no cause; a row the AI's reading did not line up with the key (ai "none") has none either (it is not compared).
//
//  Table of 9 rows, by hand (pair, requirement, type, key, model, rule, refused):
//   P01 r1 tool        met      partly    -        -   -> met-vs-partly
//   P01 r2 tool        partly   met       -        -   -> met-vs-partly
//   P01 r3 experience  partly   missing   -        -   -> partly-vs-missing
//   P02 r1 experience  missing  partly    -        -   -> key?
//   P02 r2 tool        cant_tell met      -        -   -> key?
//   P02 r3 logistics   met      cant_tell cited-kept   -> cant-tell-cited
//   P03 r1 tool        missing  unconfirmed -      no-line -> bad-citation
//   P03 r2 experience  met      missing   -        -   -> other (met -> missing)
//   P03 r3 tool        met      met       -        -   -> agrees: no cause
//  By cause: met-vs-partly 2, partly-vs-missing 1, key? 2, cant-tell-cited 1, bad-citation 1, other 1; 8 disagreements. By type: tool 4 (P01 r1, P01 r2, P02 r2, P03 r1), experience 3 (P01 r3, P02 r1, P03 r2), logistics 1.

const d = (pair: string, requirement: string, type: Detail["type"], key: Detail["key"], ai: Detail["ai"], extra: Partial<Detail> = {}): Detail => ({
  pair,
  requirement,
  group: "must",
  type,
  key,
  ai,
  asked: ai === "unconfirmed" ? "met" : ai,
  refused: null,
  similarity: 1,
  gap: 0,
  cause: null,
  rule: null,
  keyLines: [],
  modelLines: [],
  ...extra,
});
const ROWS: Detail[] = [
  d("P01", "r1", "tool", "met", "partly", { keyLines: ["L1"], modelLines: ["L1"] }),
  d("P01", "r2", "tool", "partly", "met", { keyLines: ["L2"], modelLines: ["L2"] }),
  d("P01", "r3", "experience", "partly", "missing", { keyLines: ["L3"] }),
  d("P02", "r1", "experience", "missing", "partly", { modelLines: ["L9"] }),
  d("P02", "r2", "tool", "cant_tell", "met", { modelLines: ["L8"] }),
  d("P02", "r3", "logistics", "met", "cant_tell", { rule: "cited-kept", keyLines: ["L4"], modelLines: ["L5"] }),
  d("P03", "r1", "tool", "missing", "unconfirmed", { refused: "no-line" }),
  d("P03", "r2", "experience", "met", "missing", { keyLines: ["L6"] }),
  d("P03", "r3", "tool", "met", "met", { keyLines: ["L7"], modelLines: ["L7"] }),
];

describe("CR-49 C: the cause of a disagreement", () => {
  it("C1: each of the 9 rows by hand", () => {
    expect(ROWS.map((r) => causeOf49(r))).toEqual(["met-vs-partly", "met-vs-partly", "partly-vs-missing", "key?", "key?", "cant-tell-cited", "bad-citation", "other", null]);
  });

  it("C2: a row the AI's reading did not line up (none) is not compared and has no cause", () => {
    expect(causeOf49(d("P04", "r1", "tool", "met", "none"))).toBeNull();
  });

  it("C3: a refused citation wins over every other cause, even where the key says missing", () => {
    expect(causeOf49(d("P04", "r2", "tool", "missing", "unconfirmed", { refused: "unknown-line", modelLines: ["L99"] }))).toBe("bad-citation");
  });

  it("C4: a model's can't tell with no cited line is 'other' (no cited line, not kept by the rule), whatever the key says", () => {
    expect(causeOf49(d("P04", "r3", "logistics", "met", "cant_tell"))).toBe("other");
    expect(causeOf49(d("P04", "r4", "quality", "cant_tell", "missing"))).toBe("other");
  });

  it("C5: counts by cause and by type", () => {
    const c = countsByCause(ROWS);
    expect(c.total).toBe(8);
    expect(c.byCause).toEqual({ "met-vs-partly": 2, "partly-vs-missing": 1, "key?": 2, "cant-tell-cited": 1, "bad-citation": 1, other: 1 });
    expect(c.byType.tool).toEqual({ "met-vs-partly": 2, "key?": 1, "bad-citation": 1 });
    expect(c.byType.experience).toEqual({ "partly-vs-missing": 1, "key?": 1, other: 1 });
    expect(c.byType.logistics).toEqual({ "cant-tell-cited": 1 });
    expect(Object.keys(CAUSES49)).toEqual(["met-vs-partly", "partly-vs-missing", "cant-tell-cited", "bad-citation", "key?", "other"]);
  });
});

describe("CR-49 C: the section", () => {
  const section = renderMatch1Section({ model: "qwen/qwen3.8-27b", source: "MATCH-1, fresh", rows: ROWS });

  it("C6: the heading, the confusion table, one row for each disagreement with its line ids, the counts", () => {
    expect(section.startsWith(`${SECTION49_HEADING}\n`)).toBe(true);
    expect(section).toContain("### Key status against model status, all types");
    expect(section).toContain("### The same for each type");
    expect(section).toContain("| 1 | P01 | r1 | tool | met | partly | L1 | L1 | met against partly |");
    expect(section).toContain("| 4 | P02 | r1 | experience | missing | partly | - | L9 | key? the model found evidence on a line the key did not name |");
    expect(section).toContain("| 7 | P03 | r1 | tool | missing | refused by the check | - | - | the cited line does not hold the evidence |");
    expect(section.match(/^\| \d+ \| P\d\d \|/gm)).toHaveLength(8);
    expect(section).toContain("| key? the model found evidence on a line the key did not name | 1 | 1 | 0 | 2 | 25.0% |"); // tool 1, experience 1, logistics 0; 2 of 8
    expect(section).toMatch(/8 disagreements/);
  });

  it("C7: no requirement text is ever in it (rows hold ids and statuses only)", () => {
    expect(section).not.toMatch(/«|»|"/);
  });
});

describe("CR-49 C: what the model's can't tell rows hold", () => {
  // HAND-WORKED: 4 rows where the model said can't tell with no cited line, none of them kept by the rule:
  //  P01 r1 key type quality, model typed it quality   (the rule leaves can't tell for a quality)
  //  P01 r2 key type logistics, model typed logistics  (left, logistics)
  //  P01 r3 key type experience, model typed it quality (left, because the MODEL typed it quality; the key says experience)
  //  P01 r4 key type quality, model typed it quality    (left)
  // -> 4 rows, all with the model's type quality or logistics (the rule leaves those): 4; of them the model's type differs from the key's: 1 (r3).
  const rows = [
    d("P01", "r1", "quality", "partly", "cant_tell", { modelType: "quality" }),
    d("P01", "r2", "logistics", "met", "cant_tell", { modelType: "logistics" }),
    d("P01", "r3", "experience", "partly", "cant_tell", { modelType: "quality" }),
    d("P01", "r4", "quality", "partly", "cant_tell", { modelType: "quality" }),
  ];
  it("C10: the section says how many of them the rule leaves because of the model's own type, and how many of those differ from the key's type", () => {
    const text = renderMatch1Section({ model: "m", source: "s", rows });
    expect(text).toContain("Of the 4 rows where the model said can't tell with no cited line, 4 are of a type the rule leaves (the model's own type is quality or logistics); in 1 of them the model's type differs from the key's.");
  });
});

describe("CR-49 C: writing the section into MATCH-ERRORS.md", () => {
  const section = renderMatch1Section({ model: "qwen/qwen3.8-27b", source: "MATCH-1, fresh", rows: ROWS });
  const original = "# Why matching fails\n\nsome older text\n\n## qwen/qwen3.8-27b, Day 0B\n\nolder rows\n";

  it("C8: the older text is untouched, the section is added after it", () => {
    const out = withSection49(original, section);
    expect(out.startsWith(original.replace(/\n*$/, ""))).toBe(true);
    expect(out).toContain(SECTION49_HEADING);
  });

  it("C9: written twice, the section is replaced, not doubled, and the older text is still untouched", () => {
    const once = withSection49(original, section);
    const twice = withSection49(once, section.replace("8 disagreements", "9 disagreements"));
    expect(twice.split(SECTION49_HEADING)).toHaveLength(2);
    expect(twice).toContain("9 disagreements");
    expect(twice.startsWith(original.replace(/\n*$/, ""))).toBe(true);
  });
});
