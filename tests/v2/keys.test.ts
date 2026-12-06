import { describe, expect, it } from "vitest";
import { parseAdKey, parsePairKey } from "@/lib/v2/keys";

// CR-44 part C: the key formats are read and checked. Invented keys.

const AD = `# a comment
ad: t-1
lang: de
kind: junior-product
read: A student role; the tasks are the real content.
m|tool|strong Excel
m|language|fluent German
n|tool|SAP
t|experience|place orders with suppliers
`;

describe("CR-44 key files", () => {
  it("KY1: an ad key is read: numbered r1.., groups, types, the ad's words, language, kind", () => {
    const key = parseAdKey(AD);
    expect(key).toMatchObject({ id: "t-1", lang: "de", kind: "junior-product" });
    expect(key.requirements).toEqual([
      { id: "r1", group: "must", type: "tool", quote: "strong Excel" },
      { id: "r2", group: "must", type: "language", quote: "fluent German" },
      { id: "r3", group: "nice", type: "tool", quote: "SAP" },
      { id: "r4", group: "task", type: "experience", quote: "place orders with suppliers" },
    ]);
  });

  it("KY2: a bad type, an empty quote, a bad language or no requirement is refused", () => {
    expect(() => parseAdKey(AD.replace("m|tool|strong Excel", "m|skill|strong Excel"))).toThrow(/unknown type/);
    expect(() => parseAdKey(AD.replace("m|tool|strong Excel", "m|tool|"))).toThrow(/empty quote/);
    expect(() => parseAdKey(AD.replace("lang: de", "lang: fr"))).toThrow(/lang/);
    expect(() => parseAdKey("ad: x\nlang: en\nkind: k\nread: r")).toThrow(/no requirements/);
  });

  it("KY3: a pair key gives one status for each requirement, in order; met and partly name lines, the others none", () => {
    const ad = parseAdKey(AD);
    const key = parsePairKey("pair: P1\ncv: dev\nad: t-1\nr1 met L2,L3\nr2 partly L9\nr3 missing\nr4 cant_tell\n", ad);
    expect(key.rows).toEqual([
      { requirement: "r1", status: "met", lines: ["L2", "L3"] },
      { requirement: "r2", status: "partly", lines: ["L9"] },
      { requirement: "r3", status: "missing", lines: [] },
      { requirement: "r4", status: "cant_tell", lines: [] },
    ]);
    expect(key).toMatchObject({ id: "P1", cv: "dev", ad: "t-1" });
  });

  it("KY4: a pair key that skips a requirement, is out of order, or has a met without a line is refused", () => {
    const ad = parseAdKey(AD);
    expect(() => parsePairKey("pair: P\ncv: c\nad: t-1\nr1 met L1\nr2 met L1\nr3 missing\n", ad)).toThrow(/one status for each/);
    expect(() => parsePairKey("pair: P\ncv: c\nad: t-1\nr2 met L1\nr1 met L1\nr3 missing\nr4 missing\n", ad)).toThrow(/in order/);
    expect(() => parsePairKey("pair: P\ncv: c\nad: t-1\nr1 met\nr2 met L1\nr3 missing\nr4 missing\n", ad)).toThrow(/names no CV line/);
    expect(() => parsePairKey("pair: P\ncv: c\nad: t-1\nr1 missing L2\nr2 met L1\nr3 missing\nr4 missing\n", ad)).toThrow(/names a CV line/);
    expect(() => parsePairKey("pair: P\ncv: c\nad: t-1\nr1 great L2\nr2 met L1\nr3 missing\nr4 missing\n", ad)).toThrow(/unknown status/);
  });
});
