import { describe, expect, it } from "vitest";
import { ADS, PAIRS } from "@/lib/v2/day0Set";
import { prepare } from "@/scripts/v2/day0Prepare";

// CR-44: the set and the keys are checked against each other before any call. Invented files for every ad, CV and pair of the set.
//
// HAND-WORKED: the set is 12 ads (3 kept, 9 new), 12 pairs. Each invented ad is "Alpha beta gamma delta." and its key quotes "beta gamma". The invented CV has
// two lines; a pair key may cite L1 or L2.

const adKey = (id: string, lang: string, kind: string) => `ad: ${id}\nlang: ${lang}\nkind: ${kind}\nread: x\nm|tool|beta gamma\n`;
const KINDS: Record<string, [string, string]> = {};
ADS.forEach((a, i) => (KINDS[a.id] = [i < 4 ? "de" : "en", i < 9 ? "junior-product" : "senior"])); // 4 German, 9 junior
const world = (override: Record<string, string | null> = {}) => {
  const files: Record<string, string | null> = {};
  for (const a of ADS) {
    files[a.file] = "Alpha beta gamma delta.";
    files[`fixtures/answer-keys/v2/ads/${a.id}.key.txt`] = adKey(a.id, ...KINDS[a.id]);
  }
  files["fixtures/private-cvs/owner-test.txt"] = "Sam\nSkills: beta gamma";
  files["fixtures/known-cases/sam-example-cv.txt"] = "Dev\nSkills: beta";
  for (const p of PAIRS) files[`fixtures/answer-keys/v2/pairs/${p.id}.key.txt`] = `pair: ${p.id}\ncv: ${p.cv}\nad: ${p.ad}\nr1 met L2\n`;
  Object.assign(files, override);
  return (path: string) => files[path] ?? null;
};

describe("CR-44 day0 prepare", () => {
  it("DP1: a complete set is prepared with no problem", () => {
    const out = prepare(world());
    expect(out.problems).toEqual([]);
    expect(out.prepared!.ads).toHaveLength(12);
    expect(out.prepared!.pairs).toHaveLength(12);
    expect(out.prepared!.cvs.map((c) => c.id)).toEqual(["owner", "analyst", "dev"]);
  });

  it("DP2: a missing ad file, a missing key, a key quote that is not in the ad, and a cited line the CV does not have are each named", () => {
    const out = prepare(
      world({
        "fixtures/real-ads/v2-03.txt": null,
        "fixtures/answer-keys/v2/ads/v2-05.key.txt": null,
        "fixtures/answer-keys/v2/ads/v2-06.key.txt": adKey("v2-06", "de", "junior-product").replace("beta gamma", "zeta omega"),
        "fixtures/answer-keys/v2/pairs/P01.key.txt": "pair: P01\ncv: owner\nad: ad-01\nr1 met L9\n",
      }),
    );
    expect(out.prepared).toBeNull();
    expect(out.problems).toEqual(expect.arrayContaining(["v2-03: the ad file fixtures/real-ads/v2-03.txt is missing", "v2-05: the ad key is missing", "v2-06 r1: the key's quote is not in the ad", "P01 r1: the CV has no line L9"]));
  });

  it("DP3: the set's rules: fewer than 10 ads, fewer than 3 German, fewer than 7 junior product-type ads are refused", () => {
    const key = (id: string) => `fixtures/answer-keys/v2/ads/${id}.key.txt`;
    const few = prepare(world({ [key("v2-01")]: adKey("v2-01", "en", "senior"), [key("v2-02")]: adKey("v2-02", "en", "senior"), [key("v2-03")]: adKey("v2-03", "en", "senior"), [key("ad-01")]: adKey("ad-01", "en", "senior") }));
    expect(few.problems).toEqual(expect.arrayContaining(["fewer than 3 ads in German"]));
    expect(few.problems.some((p) => p.startsWith("only ") && p.includes("junior product-type"))).toBe(true);
  });

  it("DP4: a pair key for another pair than the set's is refused", () => {
    const out = prepare(world({ "fixtures/answer-keys/v2/pairs/P02.key.txt": "pair: P02\ncv: dev\nad: ad-05\nr1 met L2\n" }));
    expect(out.problems).toContain("P02: the key is for dev x ad-05, not owner x ad-05");
  });

  it("DP5: CR-45: the Day 0 set keeps the line numbers of CR-44 (no joining of full-width lines), because its answer keys cite them", () => {
    // hand-worked: a full-width line that stops without a full stop, then a capitalised line. With the CR-45 rule they are ONE line (L1), without it TWO (L1, L2).
    const full = "Wrote the order dashboard for the support team and kept it running smoothly with Cypress"; // 88 characters
    const out = prepare(world({ "fixtures/private-cvs/owner-test.txt": `${full}\nCode reviews were done by two other developers.` }));
    expect(out.prepared!.cvs.find((c) => c.id === "owner")!.lines.lines.map((l) => l.id)).toEqual(["L1", "L2"]);
    expect(out.problems).toEqual([]); // the pair keys cite L2, which exists
  });
});
